import { MODEL_PRICING, hasCompleteStandardPricing } from "@/data/modelPricing";
import type {
  ModelPricingEntry,
  QualityRequirement,
  QualityTier,
  TaskType,
  WorkloadEntry,
} from "@/types/workload";
import { calculateCurrentCost } from "./calculateCurrentCost";
import type { DowngradeResult, ModelAlternative } from "./types";

const TIER_RANK: Record<QualityTier, number> = {
  frontier: 3,
  "mid-tier": 2,
  budget: 1,
};

export function getAllowedTiersForRequirement(
  requirement: QualityRequirement
): QualityTier[] {
  switch (requirement) {
    case "must-stay-frontier":
      return ["frontier"];
    case "good-enough-is-fine":
      return ["frontier", "mid-tier"];
    case "cheapest-that-works":
      return ["frontier", "mid-tier", "budget"];
  }
}

export function buildTradeOffExplanation(
  currentModel: ModelPricingEntry,
  candidate: ModelPricingEntry,
  taskType: TaskType,
  requirement: QualityRequirement
): string {
  const currentTier = currentModel.taskTiers[taskType];
  const candidateTier = candidate.taskTiers[taskType];

  if (candidateTier === currentTier) {
    return `Matches ${currentTier} quality tier for ${taskType.replace(/-/g, " ")} at lower token pricing. Source: ${candidate.tierSource}.`;
  }

  if (TIER_RANK[candidateTier] < TIER_RANK[currentTier]) {
    if (requirement === "cheapest-that-works") {
      return `Trades ${currentTier} headroom for ${candidateTier} efficiency to minimize token cost on ${taskType.replace(/-/g, " ")}. Evaluate output accuracy on a sample set before full rollout.`;
    }
    return `Steps down from ${currentTier} to ${candidateTier} tier for ${taskType.replace(/-/g, " ")}. Lower cost with strong practical quality; validate edge cases during migration.`;
  }

  return `Higher ${candidateTier} tier for ${taskType.replace(/-/g, " ")} while still lowering monthly spend compared to ${currentModel.displayName}.`;
}

/**
 * Recommends up to 3 cheaper verified models meeting the workload's
 * task-specific quality tier requirement.
 */
export function calculateModelDowngrade(
  workload: WorkloadEntry,
  catalog: readonly ModelPricingEntry[] = MODEL_PRICING
): DowngradeResult {
  const currentModel = catalog.find((m) => m.modelId === workload.modelId) ?? null;
  const baseline = calculateCurrentCost(workload, currentModel);

  if (!currentModel || !baseline.pricingAvailable) {
    return {
      applied: false,
      currentModel,
      recommendedModel: currentModel,
      alternatives: [],
      costBefore: baseline.monthlyCost,
      costAfter: baseline.monthlyCost,
      incrementalSavings: 0,
      reason:
        baseline.unavailableReason ??
        "Model downgrade unavailable because current model pricing is missing.",
    };
  }

  const allowedTiers = getAllowedTiersForRequirement(workload.qualityRequirement);

  const candidates = catalog
    .filter((model) => model.modelId !== currentModel.modelId)
    .filter(hasCompleteStandardPricing)
    .filter((model) => allowedTiers.includes(model.taskTiers[workload.taskType]))
    .map((model) => {
      const candidateCost = calculateCurrentCost(workload, model);
      return {
        model,
        cost: candidateCost.monthlyCost,
        savings: baseline.monthlyCost - candidateCost.monthlyCost,
      };
    })
    .filter((item) => item.cost < baseline.monthlyCost)
    .sort((a, b) => a.cost - b.cost);

  const topThree = candidates.slice(0, 3);
  const alternatives: ModelAlternative[] = topThree.map(({ model, cost, savings }) => ({
    modelId: model.modelId,
    displayName: model.displayName,
    providerId: model.providerId,
    inputPricePerM: model.inputPricePerM!,
    outputPricePerM: model.outputPricePerM!,
    qualityTier: model.taskTiers[workload.taskType],
    estimatedMonthlyCost: cost,
    estimatedSavings: savings,
    tradeOffExplanation: buildTradeOffExplanation(
      currentModel,
      model,
      workload.taskType,
      workload.qualityRequirement
    ),
    officialPricingUrl: model.officialPricingUrl,
  }));

  if (topThree.length === 0 || baseline.monthlyCost === 0) {
    return {
      applied: false,
      currentModel,
      recommendedModel: currentModel,
      alternatives: [],
      costBefore: baseline.monthlyCost,
      costAfter: baseline.monthlyCost,
      incrementalSavings: 0,
      reason:
        baseline.monthlyCost === 0
          ? "Zero spend workload — no model downgrade savings available."
          : `${currentModel.displayName} is already the lowest-cost verified model meeting your ${workload.qualityRequirement.replace(/-/g, " ")} requirement for ${workload.taskType.replace(/-/g, " ")}.`,
    };
  }

  const best = topThree[0]!;
  return {
    applied: true,
    currentModel,
    recommendedModel: best.model,
    alternatives,
    costBefore: baseline.monthlyCost,
    costAfter: best.cost,
    incrementalSavings: Math.max(0, baseline.monthlyCost - best.cost),
    reason: `Switched from ${currentModel.displayName} to ${best.model.displayName} (${best.model.taskTiers[workload.taskType]} tier for ${workload.taskType.replace(/-/g, " ")}).`,
  };
}
