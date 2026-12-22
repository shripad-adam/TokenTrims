import { MODEL_PRICING, hasCompleteStandardPricing } from "@/data/modelPricing";
import type { ModelPricingEntry, QualityTier, WorkloadEntry } from "@/types/workload";
import { roundCurrency, sanitizeNonNegative } from "./calculateCurrentCost";
import type { RoutingResult } from "./types";

const ONE_MILLION = 1_000_000;
export const DEFAULT_ROUTING_SIMPLE_PCT = 0.7;

const TIER_RANK: Record<QualityTier, number> = {
  frontier: 3,
  "mid-tier": 2,
  budget: 1,
};

/**
 * Calculates configurable smart model routing on remaining IMMEDIATE (non-batch)
 * requests to strictly prevent double-counting already-batched traffic.
 *
 * Eligibility rule:
 * - Only recommends routing when the active model is higher-tier (`frontier` or
 *   `mid-tier`) AND a cheaper verified model exists in a lower compatible tier
 *   for simple requests (default split: 70% simple / 30% complex).
 * - Complex traffic stays on the active model at its current effective cost
 *   (preserving any prior caching savings).
 * - Simple traffic moves to the cheapest verified smaller model.
 */
export function calculateRoutingSavings(
  workload: WorkloadEntry,
  activeModel: ModelPricingEntry | null,
  immediateCostBefore: number,
  batchCostBefore: number,
  immediateRequests: number,
  routingSimplePct = DEFAULT_ROUTING_SIMPLE_PCT,
  catalog: readonly ModelPricingEntry[] = MODEL_PRICING
): RoutingResult {
  const costBefore = roundCurrency(immediateCostBefore + batchCostBefore);
  const clampedSimple = Math.min(
    1,
    Math.max(0, Number.isFinite(routingSimplePct) ? routingSimplePct : DEFAULT_ROUTING_SIMPLE_PCT)
  );
  const complexShare = 1 - clampedSimple;

  if (!activeModel || activeModel.inputPricePerM === null || activeModel.outputPricePerM === null) {
    return {
      applied: false,
      eligible: false,
      simpleModel: null,
      complexModel: activeModel,
      simpleSharePct: Math.round(clampedSimple * 100),
      complexSharePct: Math.round(complexShare * 100),
      routedRequests: 0,
      complexRequests: immediateRequests,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      reason: "Smart routing unavailable because active model pricing is missing.",
      assumptions: [],
      unavailableReason: "Active model pricing is unavailable.",
    };
  }

  if (immediateRequests <= 0 || immediateCostBefore <= 0 || clampedSimple <= 0) {
    return {
      applied: false,
      eligible: false,
      simpleModel: null,
      complexModel: activeModel,
      simpleSharePct: Math.round(clampedSimple * 100),
      complexSharePct: Math.round(complexShare * 100),
      routedRequests: 0,
      complexRequests: immediateRequests,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      reason:
        immediateRequests <= 0
          ? "All traffic is already assigned to batch processing or zero volume — no remaining immediate requests to route."
          : "No traffic configured for simple-request routing (0%).",
      assumptions: [],
      unavailableReason: null,
    };
  }

  // Only allow routing when user does NOT forbid stepping below frontier
  if (workload.qualityRequirement === "must-stay-frontier") {
    return {
      applied: false,
      eligible: false,
      simpleModel: null,
      complexModel: activeModel,
      simpleSharePct: Math.round(clampedSimple * 100),
      complexSharePct: Math.round(complexShare * 100),
      routedRequests: 0,
      complexRequests: immediateRequests,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      reason: "Routing disabled because workload requires staying on frontier-tier models for every request.",
      assumptions: [],
      unavailableReason: null,
    };
  }

  const activeTier = activeModel.taskTiers[workload.taskType];
  if (TIER_RANK[activeTier] <= TIER_RANK.budget) {
    return {
      applied: false,
      eligible: false,
      simpleModel: null,
      complexModel: activeModel,
      simpleSharePct: Math.round(clampedSimple * 100),
      complexSharePct: Math.round(complexShare * 100),
      routedRequests: 0,
      complexRequests: immediateRequests,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      reason: `${activeModel.displayName} is already in the budget tier for ${workload.taskType.replace(/-/g, " ")}; no smaller routing target applies.`,
      assumptions: [],
      unavailableReason: null,
    };
  }

  const avgInputTokens = sanitizeNonNegative(workload.avgInputTokens);
  const avgOutputTokens = sanitizeNonNegative(workload.avgOutputTokens);
  const routedRequests = Math.round(immediateRequests * clampedSimple);
  const complexRequests = Math.max(0, immediateRequests - routedRequests);

  const simpleModelCostForSlice = (candidate: ModelPricingEntry): number => {
    const inputTokens = routedRequests * avgInputTokens;
    const outputTokens = routedRequests * avgOutputTokens;
    return (
      (inputTokens * candidate.inputPricePerM! +
        outputTokens * candidate.outputPricePerM!) /
      ONE_MILLION
    );
  };

  // Pick the cheapest verified lower-tier model for simple requests
  const cheaperCandidates = catalog
    .filter((m) => m.modelId !== activeModel.modelId)
    .filter(hasCompleteStandardPricing)
    .filter((m) => TIER_RANK[m.taskTiers[workload.taskType]] < TIER_RANK[activeTier])
    .map((model) => ({
      model,
      sliceCost: simpleModelCostForSlice(model),
    }))
    .sort((a, b) => a.sliceCost - b.sliceCost);

  const bestSimple = cheaperCandidates[0];
  if (!bestSimple) {
    return {
      applied: false,
      eligible: false,
      simpleModel: null,
      complexModel: activeModel,
      simpleSharePct: Math.round(clampedSimple * 100),
      complexSharePct: Math.round(complexShare * 100),
      routedRequests: 0,
      complexRequests: immediateRequests,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      reason: "No cheaper lower-tier verified model found for simple-request routing.",
      assumptions: [],
      unavailableReason: null,
    };
  }

  const currentSimpleSliceCost = immediateCostBefore * clampedSimple;
  const complexSliceCost = immediateCostBefore * complexShare;

  const assumptions = [
    `Configurable routing split: ${Math.round(clampedSimple * 100)}% simple immediate requests (${routedRequests.toLocaleString()}/mo) routed to ${bestSimple.model.displayName}; ${Math.round(complexShare * 100)}% complex immediate requests (${complexRequests.toLocaleString()}/mo) kept on ${activeModel.displayName}.`,
    `Applied strictly to remaining immediate (non-batch) traffic so batched requests are never double-counted.`,
    `Classifier/router overhead is assumed negligible compared to target token savings; evaluate routing confidence threshold in staging.`,
  ];

  // Ensure routing never increases cost over already-optimized active slice
  if (bestSimple.sliceCost >= currentSimpleSliceCost) {
    return {
      applied: false,
      eligible: true,
      simpleModel: bestSimple.model,
      complexModel: activeModel,
      simpleSharePct: Math.round(clampedSimple * 100),
      complexSharePct: Math.round(complexShare * 100),
      routedRequests: 0,
      complexRequests: immediateRequests,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      reason: `Routing to ${bestSimple.model.displayName} did not lower spend below current post-caching cost.`,
      assumptions,
      unavailableReason: null,
    };
  }

  const newImmediateCost = roundCurrency(bestSimple.sliceCost + complexSliceCost);
  const costAfter = roundCurrency(newImmediateCost + batchCostBefore);

  return {
    applied: true,
    eligible: true,
    simpleModel: bestSimple.model,
    complexModel: activeModel,
    simpleSharePct: Math.round(clampedSimple * 100),
    complexSharePct: Math.round(complexShare * 100),
    routedRequests,
    complexRequests,
    costBefore,
    costAfter,
    incrementalSavings: roundCurrency(costBefore - costAfter),
    reason: `Routed ${Math.round(clampedSimple * 100)}% of remaining immediate requests to ${bestSimple.model.displayName} while keeping ${Math.round(complexShare * 100)}% on ${activeModel.displayName}.`,
    assumptions,
    unavailableReason: null,
  };
}
