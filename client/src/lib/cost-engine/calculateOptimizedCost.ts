import { MODEL_PRICING } from "@/data/modelPricing";
import type { WorkloadEntry } from "@/types/workload";
import { calculateBatchSavings } from "./calculateBatchSavings";
import { calculateCachingSavings, DEFAULT_CACHE_HIT_RATE } from "./calculateCachingSavings";
import { calculateCommittedCapacity } from "./calculateCommittedCapacity";
import { calculateCurrentCost, roundCurrency } from "./calculateCurrentCost";
import { calculateModelDowngrade } from "./calculateModelDowngrade";
import { calculateRoutingSavings, DEFAULT_ROUTING_SIMPLE_PCT } from "./calculateRoutingSavings";
import type {
  OptimizationOptions,
  OptimizationResult,
  PipelineStageSummary,
  WorkloadOptimizationBreakdown,
} from "./types";

export const OPTIMIZATION_ORDER: readonly string[] = [
  "1. Baseline expenditure (standard list prices)",
  "2. Model downgrade (cheaper verified model meeting task quality tier)",
  "3. Prompt caching (remaining repeated input prefix tokens)",
  "4. Batch processing (eligible 24-hour async traffic slice)",
  "5. Smart model routing (remaining immediate traffic split)",
  "6. Committed capacity (hypothetical flat 20% discount on remaining spend)",
] as const;

export function calculateWorkloadOptimization(
  workload: WorkloadEntry,
  options: OptimizationOptions = {}
): WorkloadOptimizationBreakdown {
  const catalog = options.catalog ?? MODEL_PRICING;
  const cacheHitRate = options.cacheHitRate ?? DEFAULT_CACHE_HIT_RATE;
  const routingSimplePct = options.routingSimplePct ?? DEFAULT_ROUTING_SIMPLE_PCT;
  const includeCommittedCapacity = options.includeCommittedCapacity ?? true;

  // Stage 1: Baseline expenditure
  const currentModel = catalog.find((m) => m.modelId === workload.modelId) ?? null;
  const baseline = calculateCurrentCost(workload, currentModel);

  // Stage 2: Model downgrade
  const downgrade = calculateModelDowngrade(workload, catalog);
  const activeModel = downgrade.recommendedModel ?? currentModel;
  const postDowngradeCost = calculateCurrentCost(workload, activeModel);

  // Stage 3: Prompt caching (on remaining repeated input prefix tokens of active model)
  const caching = calculateCachingSavings(
    workload,
    activeModel,
    postDowngradeCost.inputCost,
    postDowngradeCost.outputCost,
    cacheHitRate
  );

  // Stage 4: Batch processing (on batchable % of active model traffic)
  const batch = calculateBatchSavings(
    workload,
    activeModel,
    caching.effectiveInputCostAfter,
    caching.effectiveOutputCostAfter,
    caching.applied
  );

  // Stage 5: Smart model routing (strictly on remaining immediate non-batch requests)
  const routing = calculateRoutingSavings(
    workload,
    activeModel,
    batch.immediateCostAfter,
    batch.batchCostAfter,
    batch.immediateRequests,
    routingSimplePct,
    catalog
  );

  // Stage 6: Committed capacity (hypothetical 20% discount on remaining spend)
  const committedCapacity = calculateCommittedCapacity(
    routing.costAfter,
    includeCommittedCapacity
  );

  const stages: PipelineStageSummary[] = [
    {
      step: 1,
      key: "baseline",
      label: "Baseline Cost",
      costBefore: baseline.monthlyCost,
      costAfter: baseline.monthlyCost,
      incrementalSavings: 0,
      applied: baseline.pricingAvailable,
      reason: baseline.unavailableReason ?? "Standard list-price baseline calculated.",
    },
    {
      step: 2,
      key: "model-downgrade",
      label: "Model Downgrade",
      costBefore: downgrade.costBefore,
      costAfter: downgrade.costAfter,
      incrementalSavings: downgrade.incrementalSavings,
      applied: downgrade.applied,
      reason: downgrade.reason,
    },
    {
      step: 3,
      key: "prompt-caching",
      label: "Prompt Caching",
      costBefore: caching.costBefore,
      costAfter: caching.costAfter,
      incrementalSavings: caching.incrementalSavings,
      applied: caching.applied,
      reason: caching.reason,
    },
    {
      step: 4,
      key: "batch-processing",
      label: "Batch Processing",
      costBefore: batch.costBefore,
      costAfter: batch.costAfter,
      incrementalSavings: batch.incrementalSavings,
      applied: batch.applied,
      reason: batch.reason,
    },
    {
      step: 5,
      key: "smart-routing",
      label: "Smart Routing",
      costBefore: routing.costBefore,
      costAfter: routing.costAfter,
      incrementalSavings: routing.incrementalSavings,
      applied: routing.applied,
      reason: routing.reason,
    },
    {
      step: 6,
      key: "committed-capacity",
      label: "Committed Capacity (20%)",
      costBefore: committedCapacity.costBefore,
      costAfter: committedCapacity.costAfter,
      incrementalSavings: committedCapacity.incrementalSavings,
      applied: committedCapacity.applied,
      reason: committedCapacity.reason,
    },
  ];

  const currentMonthlyCost = roundCurrency(baseline.monthlyCost);
  const optimizedMonthlyCost = roundCurrency(committedCapacity.costAfter);
  const monthlySavings = roundCurrency(
    Math.max(0, currentMonthlyCost - optimizedMonthlyCost)
  );
  const annualSavings = roundCurrency(monthlySavings * 12);
  const savingsPct =
    currentMonthlyCost > 0
      ? roundCurrency((monthlySavings / currentMonthlyCost) * 100)
      : 0;

  const unavailableExplanations: string[] = [];
  if (baseline.unavailableReason) unavailableExplanations.push(baseline.unavailableReason);
  if (caching.unavailableReason) unavailableExplanations.push(caching.unavailableReason);
  if (batch.unavailableReason) unavailableExplanations.push(batch.unavailableReason);
  if (routing.unavailableReason) unavailableExplanations.push(routing.unavailableReason);

  const assumptions: string[] = [
    ...caching.assumptions,
    ...batch.assumptions,
    ...routing.assumptions,
  ];
  if (committedCapacity.applied) {
    assumptions.push(
      "Committed capacity 20% discount is a hypothetical assignment assumption, not a verified public offer."
    );
  }

  return {
    workloadId: workload.id,
    label: workload.label || "Untitled Workload",
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    currentProviderId: workload.providerId,
    currentModel,
    recommendedModel: activeModel,
    topAlternatives: downgrade.alternatives,
    currentMonthlyCost,
    optimizedMonthlyCost,
    monthlySavings,
    annualSavings,
    savingsPct,
    baseline,
    downgrade,
    caching,
    batch,
    routing,
    committedCapacity,
    stages,
    unavailableExplanations,
    assumptions,
  };
}

/**
 * Unified deterministic cost optimization entry point across all workloads.
 * Final savings are strictly derived from:
 *   monthlySavings = currentMonthlyCost - optimizedMonthlyCost
 *   annualSavings  = monthlySavings * 12
 * Never sums overlapping independent lever calculations.
 */
export function calculateOptimizedCost(
  workloads: readonly WorkloadEntry[],
  options: OptimizationOptions = {}
): OptimizationResult {
  const cacheHitRate = options.cacheHitRate ?? DEFAULT_CACHE_HIT_RATE;
  const routingSimplePct = options.routingSimplePct ?? DEFAULT_ROUTING_SIMPLE_PCT;
  const includeCommittedCapacity = options.includeCommittedCapacity ?? true;

  const breakdowns = workloads.map((w) =>
    calculateWorkloadOptimization(w, {
      ...options,
      cacheHitRate,
      routingSimplePct,
      includeCommittedCapacity,
    })
  );

  const currentMonthlyCost = roundCurrency(
    breakdowns.reduce((sum, b) => sum + b.currentMonthlyCost, 0)
  );
  const optimizedMonthlyCost = roundCurrency(
    breakdowns.reduce((sum, b) => sum + b.optimizedMonthlyCost, 0)
  );
  const monthlySavings = roundCurrency(
    Math.max(0, currentMonthlyCost - optimizedMonthlyCost)
  );
  const annualSavings = roundCurrency(monthlySavings * 12);
  const savingsPct =
    currentMonthlyCost > 0
      ? roundCurrency((monthlySavings / currentMonthlyCost) * 100)
      : 0;

  const modelDowngradeSavings = roundCurrency(
    breakdowns.reduce((sum, b) => sum + b.downgrade.incrementalSavings, 0)
  );
  const cachingSavings = roundCurrency(
    breakdowns.reduce((sum, b) => sum + b.caching.incrementalSavings, 0)
  );
  const batchSavings = roundCurrency(
    breakdowns.reduce((sum, b) => sum + b.batch.incrementalSavings, 0)
  );
  const routingSavings = roundCurrency(
    breakdowns.reduce((sum, b) => sum + b.routing.incrementalSavings, 0)
  );
  const committedCapacitySavings = roundCurrency(
    breakdowns.reduce((sum, b) => sum + b.committedCapacity.incrementalSavings, 0)
  );

  const stageKeys: PipelineStageSummary["key"][] = [
    "baseline",
    "model-downgrade",
    "prompt-caching",
    "batch-processing",
    "smart-routing",
    "committed-capacity",
  ];
  const stageLabels: Record<PipelineStageSummary["key"], string> = {
    baseline: "Baseline Cost",
    "model-downgrade": "Model Downgrade",
    "prompt-caching": "Prompt Caching",
    "batch-processing": "Batch Processing",
    "smart-routing": "Smart Routing",
    "committed-capacity": "Committed Capacity (20%)",
  };

  const aggregateStages: PipelineStageSummary[] = stageKeys.map((key, idx) => {
    const costBefore = roundCurrency(
      breakdowns.reduce((sum, b) => sum + (b.stages[idx]?.costBefore ?? 0), 0)
    );
    const costAfter = roundCurrency(
      breakdowns.reduce((sum, b) => sum + (b.stages[idx]?.costAfter ?? 0), 0)
    );
    const incrementalSavings = roundCurrency(
      breakdowns.reduce((sum, b) => sum + (b.stages[idx]?.incrementalSavings ?? 0), 0)
    );
    const applied = breakdowns.some((b) => b.stages[idx]?.applied);
    return {
      step: idx + 1,
      key,
      label: stageLabels[key],
      costBefore,
      costAfter,
      incrementalSavings,
      applied,
      reason: applied
        ? `Applied across ${breakdowns.filter((b) => b.stages[idx]?.applied).length} of ${breakdowns.length} workload(s).`
        : "Not applied to any workload.",
    };
  });

  const assumptions = Array.from(
    new Set([
      `All calculations are 100% deterministic TypeScript using verified provider pricing as of 2026-12-22.`,
      `Annual savings = monthly savings × 12, assuming unchanged usage and pricing.`,
      `Sequential pipeline prevents double-counting: each lever operates only on remaining eligible expenditure/traffic from the previous stage.`,
      `Prompt caching assumes ${(cacheHitRate * 100).toFixed(0)}% hit rate on repeated prefixes.`,
      `Smart routing split is configured to ${Math.round(routingSimplePct * 100)}% simple / ${Math.round((1 - routingSimplePct) * 100)}% complex on remaining immediate (non-batch) requests.`,
      ...(includeCommittedCapacity
        ? [
            `Committed capacity (20% off remaining spend) is a hypothetical assignment assumption, not an independently verified public offer.`,
          ]
        : []),
      ...breakdowns.flatMap((b) => b.assumptions),
    ])
  );

  const unavailableExplanations = Array.from(
    new Set(breakdowns.flatMap((b) => b.unavailableExplanations))
  );

  return {
    currentMonthlyCost,
    optimizedMonthlyCost,
    monthlySavings,
    annualSavings,
    savingsPct,
    totalsByLever: {
      modelDowngradeSavings,
      cachingSavings,
      batchSavings,
      routingSavings,
      committedCapacitySavings,
    },
    optimizationOrder: [...OPTIMIZATION_ORDER],
    assumptions,
    unavailableExplanations,
    workloads: breakdowns,
    aggregateStages,
    optionsUsed: {
      cacheHitRate,
      routingSimplePct,
      includeCommittedCapacity,
    },
  };
}
