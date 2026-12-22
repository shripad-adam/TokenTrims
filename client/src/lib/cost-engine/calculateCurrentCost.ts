import { getModelPricing } from "@/data/modelPricing";
import type { ModelPricingEntry, WorkloadEntry } from "@/types/workload";
import type { CurrentCostResult } from "./types";

const ONE_MILLION = 1_000_000;

export function sanitizeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

export function sanitizePercentage(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 1_000_000) / 1_000_000;
}

/**
 * Pure deterministic calculation for baseline monthly expenditure:
 *   Input cost  = (requests/mo * avgInputTokens  * inputPricePerM)  / 1,000,000
 *   Output cost = (requests/mo * avgOutputTokens * outputPricePerM) / 1,000,000
 *   Monthly cost = Input cost + Output cost
 */
export function calculateCurrentCost(
  workload: WorkloadEntry,
  modelOverride?: ModelPricingEntry | null
): CurrentCostResult {
  const requestsPerMonth = sanitizeNonNegative(workload.requestsPerMonth);
  const avgInputTokens = sanitizeNonNegative(workload.avgInputTokens);
  const avgOutputTokens = sanitizeNonNegative(workload.avgOutputTokens);

  const totalInputTokens = requestsPerMonth * avgInputTokens;
  const totalOutputTokens = requestsPerMonth * avgOutputTokens;

  const model = modelOverride !== undefined ? modelOverride : getModelPricing(workload.modelId) ?? null;

  if (!model) {
    return {
      workloadId: workload.id,
      modelId: workload.modelId,
      providerId: workload.providerId,
      requestsPerMonth,
      totalInputTokens,
      totalOutputTokens,
      inputCost: 0,
      outputCost: 0,
      monthlyCost: 0,
      pricingAvailable: false,
      unavailableReason: `Model "${workload.modelId}" was not found in the verified pricing database.`,
    };
  }

  if (model.inputPricePerM === null || model.outputPricePerM === null) {
    const missing: string[] = [];
    if (model.inputPricePerM === null) missing.push("input price");
    if (model.outputPricePerM === null) missing.push("output price");
    return {
      workloadId: workload.id,
      modelId: model.modelId,
      providerId: model.providerId,
      requestsPerMonth,
      totalInputTokens,
      totalOutputTokens,
      inputCost: 0,
      outputCost: 0,
      monthlyCost: 0,
      pricingAvailable: false,
      unavailableReason: `Verified ${missing.join(" and ")} unavailable for ${model.displayName}.`,
    };
  }

  const inputCost = (totalInputTokens * model.inputPricePerM) / ONE_MILLION;
  const outputCost = (totalOutputTokens * model.outputPricePerM) / ONE_MILLION;

  return {
    workloadId: workload.id,
    modelId: model.modelId,
    providerId: model.providerId,
    requestsPerMonth,
    totalInputTokens,
    totalOutputTokens,
    inputCost: roundCurrency(inputCost),
    outputCost: roundCurrency(outputCost),
    monthlyCost: roundCurrency(inputCost + outputCost),
    pricingAvailable: true,
    unavailableReason: null,
  };
}
