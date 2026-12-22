import { roundCurrency } from "./calculateCurrentCost";
import type { CommittedCapacityResult } from "./types";

export const COMMITTED_CAPACITY_DISCOUNT_PCT = 20;
export const COMMITTED_CAPACITY_MULTIPLIER = 0.8;

/**
 * Applies the assignment's assumed flat 20% committed capacity discount to the
 * eligible remaining list-price expenditure after all usage-level optimizations.
 *
 * IMPORTANT: Explicitly labeled as a hypothetical assignment assumption,
 * NOT an independently verified public provider offer.
 */
export function calculateCommittedCapacity(
  eligibleOptimizedCost: number,
  enabled = true
): CommittedCapacityResult {
  const safeCost = Math.max(0, Number.isFinite(eligibleOptimizedCost) ? eligibleOptimizedCost : 0);

  if (!enabled || safeCost <= 0) {
    return {
      applied: false,
      discountPct: COMMITTED_CAPACITY_DISCOUNT_PCT,
      costBefore: roundCurrency(safeCost),
      costAfter: roundCurrency(safeCost),
      incrementalSavings: 0,
      isHypotheticalAssumption: true,
      reason: !enabled
        ? "Committed capacity discount excluded by user preference."
        : "Zero remaining expenditure — committed capacity discount not applicable.",
    };
  }

  const costAfter = roundCurrency(safeCost * COMMITTED_CAPACITY_MULTIPLIER);
  const savings = roundCurrency(safeCost - costAfter);

  return {
    applied: true,
    discountPct: COMMITTED_CAPACITY_DISCOUNT_PCT,
    costBefore: roundCurrency(safeCost),
    costAfter,
    incrementalSavings: savings,
    isHypotheticalAssumption: true,
    reason:
      "Hypothetical assignment assumption: flat 20% committed capacity discount applied to remaining eligible spend (not a verified public provider offer).",
  };
}
