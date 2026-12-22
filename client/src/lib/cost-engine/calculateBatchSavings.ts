import type { ModelPricingEntry, WorkloadEntry } from "@/types/workload";
import { roundCurrency, sanitizeNonNegative, sanitizePercentage } from "./calculateCurrentCost";
import type { BatchResult } from "./types";

const ONE_MILLION = 1_000_000;

/**
 * Calculates asynchronous 24-hour Batch API savings using official batch prices.
 *
 * Double-counting & compatibility rules:
 * - Immediate fraction (`1 - batchPct`) keeps its post-caching cost.
 * - Batch fraction (`batchPct`):
 *   - If provider explicitly allows stacking (`batchStacksWithCaching === true`),
 *     batch multiplier (ratio of official batch price to standard price) is
 *     applied to the post-caching effective cost of the batch slice.
 *   - If provider does NOT document stacking, mutual exclusivity is enforced:
 *     for the batch slice, we compare official uncached batch cost vs. cached
 *     standard cost and pick the cheaper option, disclosing the rule clearly.
 */
export function calculateBatchSavings(
  workload: WorkloadEntry,
  activeModel: ModelPricingEntry | null,
  effectiveInputCostAfterCaching: number,
  effectiveOutputCostAfterCaching: number,
  cachingWasApplied: boolean
): BatchResult {
  const costBefore = roundCurrency(
    effectiveInputCostAfterCaching + effectiveOutputCostAfterCaching
  );
  const batchablePct = sanitizePercentage(workload.batchablePct);
  const requestsPerMonth = sanitizeNonNegative(workload.requestsPerMonth);
  const batchRequests = Math.round(requestsPerMonth * (batchablePct / 100));
  const immediateRequests = Math.max(0, requestsPerMonth - batchRequests);

  if (!activeModel || activeModel.inputPricePerM === null || activeModel.outputPricePerM === null) {
    return {
      applied: false,
      eligible: false,
      batchablePct,
      immediateRequests,
      batchRequests,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      immediateCostAfter: costBefore,
      batchCostAfter: 0,
      stackedWithCaching: false,
      reason: "Batch processing unavailable because active model pricing is missing.",
      assumptions: [],
      unavailableReason: "Active model pricing is unavailable.",
    };
  }

  if (batchablePct <= 0 || requestsPerMonth <= 0) {
    return {
      applied: false,
      eligible: false,
      batchablePct,
      immediateRequests,
      batchRequests,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      immediateCostAfter: costBefore,
      batchCostAfter: 0,
      stackedWithCaching: false,
      reason:
        requestsPerMonth <= 0
          ? "Zero requests — no batch processing savings possible."
          : "No batch-eligible traffic specified (0%).",
      assumptions: [],
      unavailableReason: null,
    };
  }

  if (
    !activeModel.supportsBatch ||
    activeModel.batchInputPricePerM === null ||
    activeModel.batchOutputPricePerM === null
  ) {
    return {
      applied: false,
      eligible: false,
      batchablePct,
      immediateRequests,
      batchRequests,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      immediateCostAfter: costBefore,
      batchCostAfter: 0,
      stackedWithCaching: false,
      reason: `Batch API pricing is not available for ${activeModel.displayName}.`,
      assumptions: [],
      unavailableReason: `${activeModel.displayName} does not publish a 24-hour Batch API rate.`,
    };
  }

  const batchShare = batchablePct / 100;
  const immediateShare = 1 - batchShare;

  const immediateCost = costBefore * immediateShare;

  // Ratio of official batch rates to standard rates (guards against divide-by-zero)
  const inputBatchRatio =
    activeModel.inputPricePerM > 0
      ? activeModel.batchInputPricePerM / activeModel.inputPricePerM
      : 1;
  const outputBatchRatio =
    activeModel.outputPricePerM > 0
      ? activeModel.batchOutputPricePerM / activeModel.outputPricePerM
      : 1;

  const assumptions: string[] = [
    `${batchablePct}% of traffic (${batchRequests.toLocaleString()} requests/mo) is processed asynchronously within 24 hours at official batch rates ($${activeModel.batchInputPricePerM.toFixed(4)}/M in, $${activeModel.batchOutputPricePerM.toFixed(4)}/M out).`,
  ];

  let batchSliceCost: number;
  let stackedWithCaching = false;

  if (cachingWasApplied && activeModel.batchStacksWithCaching) {
    stackedWithCaching = true;
    batchSliceCost =
      effectiveInputCostAfterCaching * batchShare * inputBatchRatio +
      effectiveOutputCostAfterCaching * batchShare * outputBatchRatio;
    assumptions.push(
      `Provider allows stacking Batch API discounts with prompt caching; batch ratio applied to post-caching effective rates.`
    );
  } else {
    // Mutual exclusivity: compare uncached official batch cost vs. cached standard cost on this slice
    const totalInputTokens = requestsPerMonth * sanitizeNonNegative(workload.avgInputTokens);
    const totalOutputTokens = requestsPerMonth * sanitizeNonNegative(workload.avgOutputTokens);
    const uncachedBatchSliceCost =
      ((totalInputTokens * batchShare * activeModel.batchInputPricePerM) +
        (totalOutputTokens * batchShare * activeModel.batchOutputPricePerM)) /
      ONE_MILLION;
    const cachedStandardSliceCost = costBefore * batchShare;

    if (cachingWasApplied) {
      if (uncachedBatchSliceCost < cachedStandardSliceCost) {
        batchSliceCost = uncachedBatchSliceCost;
        assumptions.push(
          `Batch + caching stacking is not documented for ${activeModel.displayName}. Enforced mutual exclusivity: chose uncached Batch API on the ${batchablePct}% slice because it is cheaper than cached standard rates.`
        );
      } else {
        batchSliceCost = cachedStandardSliceCost;
        assumptions.push(
          `Batch + caching stacking is not documented for ${activeModel.displayName}. Enforced mutual exclusivity: kept prompt caching on the ${batchablePct}% slice because it is cheaper than uncached Batch API rates.`
        );
      }
    } else {
      batchSliceCost = uncachedBatchSliceCost;
    }
  }

  const roundedImmediate = roundCurrency(immediateCost);
  const roundedBatch = roundCurrency(batchSliceCost);
  const costAfter = roundCurrency(roundedImmediate + roundedBatch);

  if (costAfter >= costBefore) {
    return {
      applied: false,
      eligible: true,
      batchablePct,
      immediateRequests,
      batchRequests,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      immediateCostAfter: costBefore,
      batchCostAfter: 0,
      stackedWithCaching,
      reason: `Batch pricing did not produce additional savings beyond prior optimizations for ${activeModel.displayName}.`,
      assumptions,
      unavailableReason: null,
    };
  }

  return {
    applied: true,
    eligible: true,
    batchablePct,
    immediateRequests,
    batchRequests,
    costBefore,
    costAfter,
    incrementalSavings: roundCurrency(costBefore - costAfter),
    immediateCostAfter: roundedImmediate,
    batchCostAfter: roundedBatch,
    stackedWithCaching,
    reason: `Moved ${batchablePct}% of requests (${batchRequests.toLocaleString()}/mo) to ${activeModel.displayName} Batch API.`,
    assumptions,
    unavailableReason: null,
  };
}
