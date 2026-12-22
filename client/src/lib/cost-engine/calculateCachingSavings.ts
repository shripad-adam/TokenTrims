import type { ModelPricingEntry, WorkloadEntry } from "@/types/workload";
import { roundCurrency, sanitizeNonNegative, sanitizePercentage } from "./calculateCurrentCost";
import type { CachingResult } from "./types";

const ONE_MILLION = 1_000_000;
export const DEFAULT_CACHE_HIT_RATE = 0.85;

/**
 * Calculates prompt caching savings on repeated input prefixes using actual
 * provider-specific cache read and cache write rates.
 *
 * Rules:
 * - Does not assume every provider supports caching.
 * - Never counts cached tokens twice:
 *     totalInputTokens = uniqueInputTokens + cacheHitTokens + cacheWriteTokens
 * - Uses official cacheWritePricePerM when published; otherwise bills cache
 *   writes at $0 extra (implicit/free write) only when the provider uses implicit
 *   caching, explicitly disclosed in `assumptions`.
 */
export function calculateCachingSavings(
  workload: WorkloadEntry,
  activeModel: ModelPricingEntry | null,
  inputCostBefore: number,
  outputCostBefore: number,
  cacheHitRate = DEFAULT_CACHE_HIT_RATE
): CachingResult {
  const costBefore = roundCurrency(inputCostBefore + outputCostBefore);
  const clampedHitRate = Math.min(1, Math.max(0, Number.isFinite(cacheHitRate) ? cacheHitRate : DEFAULT_CACHE_HIT_RATE));

  if (!activeModel || activeModel.inputPricePerM === null || activeModel.outputPricePerM === null) {
    return {
      applied: false,
      eligible: false,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      repeatedInputTokens: 0,
      cacheHitTokens: 0,
      cacheWriteTokens: 0,
      cacheHitRateUsed: clampedHitRate,
      effectiveInputCostAfter: inputCostBefore,
      effectiveOutputCostAfter: outputCostBefore,
      reason: "Prompt caching unavailable because active model pricing is missing.",
      assumptions: [],
      unavailableReason: "Active model pricing is unavailable.",
    };
  }

  const repeatedPrefixPct = sanitizePercentage(workload.repeatedPrefixPct);
  if (repeatedPrefixPct <= 0) {
    return {
      applied: false,
      eligible: false,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      repeatedInputTokens: 0,
      cacheHitTokens: 0,
      cacheWriteTokens: 0,
      cacheHitRateUsed: clampedHitRate,
      effectiveInputCostAfter: inputCostBefore,
      effectiveOutputCostAfter: outputCostBefore,
      reason: "No repeated input prefix specified (0%).",
      assumptions: [],
      unavailableReason: null,
    };
  }

  if (!activeModel.supportsPromptCaching || activeModel.cacheReadPricePerM === null) {
    return {
      applied: false,
      eligible: false,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      repeatedInputTokens: 0,
      cacheHitTokens: 0,
      cacheWriteTokens: 0,
      cacheHitRateUsed: clampedHitRate,
      effectiveInputCostAfter: inputCostBefore,
      effectiveOutputCostAfter: outputCostBefore,
      reason: `Prompt caching is not available or has no published cache-read rate for ${activeModel.displayName}.`,
      assumptions: [],
      unavailableReason: `${activeModel.displayName} does not have a verified prompt cache read rate.`,
    };
  }

  const requestsPerMonth = sanitizeNonNegative(workload.requestsPerMonth);
  const avgInputTokens = sanitizeNonNegative(workload.avgInputTokens);
  const totalInputTokens = requestsPerMonth * avgInputTokens;

  if (totalInputTokens <= 0) {
    return {
      applied: false,
      eligible: false,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      repeatedInputTokens: 0,
      cacheHitTokens: 0,
      cacheWriteTokens: 0,
      cacheHitRateUsed: clampedHitRate,
      effectiveInputCostAfter: inputCostBefore,
      effectiveOutputCostAfter: outputCostBefore,
      reason: "Zero input tokens — no prompt caching savings possible.",
      assumptions: [],
      unavailableReason: null,
    };
  }

  const repeatedInputTokens = totalInputTokens * (repeatedPrefixPct / 100);
  const uniqueInputTokens = totalInputTokens - repeatedInputTokens;
  const cacheHitTokens = repeatedInputTokens * clampedHitRate;
  const cacheWriteTokens = repeatedInputTokens - cacheHitTokens;

  const baseInputRate = activeModel.inputPricePerM;
  const cacheReadRate = activeModel.cacheReadPricePerM;
  const hasExplicitWritePrice = activeModel.cacheWritePricePerM !== null;
  const cacheWriteRate = hasExplicitWritePrice
    ? activeModel.cacheWritePricePerM!
    : baseInputRate;

  const newInputCost =
    (uniqueInputTokens * baseInputRate +
      cacheHitTokens * cacheReadRate +
      cacheWriteTokens * cacheWriteRate) /
    ONE_MILLION;

  const roundedInputAfter = roundCurrency(newInputCost);
  const costAfter = roundCurrency(roundedInputAfter + outputCostBefore);

  const assumptions = [
    `Assumed ${(clampedHitRate * 100).toFixed(0)}% cache hit rate on the ${repeatedPrefixPct}% repeated prefix (${((1 - clampedHitRate) * 100).toFixed(0)}% cache misses/refreshes billed as cache writes).`,
    hasExplicitWritePrice
      ? `Cache writes billed at official $${cacheWriteRate.toFixed(3)}/M and cache reads at $${cacheReadRate.toFixed(3)}/M.`
      : `Provider uses automatic/implicit caching with no separate write surcharge; misses billed at standard $${baseInputRate.toFixed(3)}/M and cache hits at $${cacheReadRate.toFixed(3)}/M.`,
  ];

  // If caching actually costs more (e.g. very low hit rate with high write premium), do not apply it
  if (costAfter >= costBefore) {
    return {
      applied: false,
      eligible: true,
      costBefore,
      costAfter: costBefore,
      incrementalSavings: 0,
      repeatedInputTokens,
      cacheHitTokens,
      cacheWriteTokens,
      cacheHitRateUsed: clampedHitRate,
      effectiveInputCostAfter: inputCostBefore,
      effectiveOutputCostAfter: outputCostBefore,
      reason: `Prompt caching at ${(clampedHitRate * 100).toFixed(0)}% hit rate did not reduce cost after accounting for cache write overhead.`,
      assumptions,
      unavailableReason: null,
    };
  }

  return {
    applied: true,
    eligible: true,
    costBefore,
    costAfter,
    incrementalSavings: roundCurrency(costBefore - costAfter),
    repeatedInputTokens,
    cacheHitTokens,
    cacheWriteTokens,
    cacheHitRateUsed: clampedHitRate,
    effectiveInputCostAfter: roundedInputAfter,
    effectiveOutputCostAfter: outputCostBefore,
    reason: `Applied ${activeModel.displayName} prompt caching to ${repeatedPrefixPct}% repeated input prefix (${(clampedHitRate * 100).toFixed(0)}% hit rate).`,
    assumptions,
    unavailableReason: null,
  };
}
