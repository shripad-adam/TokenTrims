import { describe, expect, it } from "vitest";
import { getModelPricing } from "@/data/modelPricing";
import {
  calculateBatchSavings,
  calculateCachingSavings,
  calculateCommittedCapacity,
  calculateCurrentCost,
  calculateModelDowngrade,
  calculateOptimizedCost,
  calculateRoutingSavings,
} from "@/lib/cost-engine";
import type { WorkloadEntry } from "@/types/workload";

function makeWorkload(overrides: Partial<WorkloadEntry> = {}): WorkloadEntry {
  return {
    id: "wl-test-1",
    label: "Customer Support Chatbot",
    providerId: "openai",
    modelId: "gpt-6.3-astra", // $8/M input, $40/M output
    requestsPerMonth: 40_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good-enough-is-fine",
    repeatedPrefixPct: 50,
    batchablePct: 0,
    ...overrides,
  };
}

describe("Cost Calculation Engine", () => {
  it("calculates current monthly input, output, and total cost accurately", () => {
    const workload = makeWorkload({
      modelId: "gpt-6.3-astra", // $8.00/M in, $40.00/M out
      requestsPerMonth: 40_000,
      avgInputTokens: 1_000, // 40M input tokens -> 40 * $8 = $320
      avgOutputTokens: 500, // 20M output tokens -> 20 * $40 = $800
    });

    const result = calculateCurrentCost(workload);

    expect(result.pricingAvailable).toBe(true);
    expect(result.totalInputTokens).toBe(40_000_000);
    expect(result.totalOutputTokens).toBe(20_000_000);
    expect(result.inputCost).toBeCloseTo(320, 4);
    expect(result.outputCost).toBeCloseTo(800, 4);
    expect(result.monthlyCost).toBeCloseTo(1120, 4);
  });

  it("handles zero requests and zero token counts safely", () => {
    const zeroReq = calculateCurrentCost(makeWorkload({ requestsPerMonth: 0 }));
    expect(zeroReq.monthlyCost).toBe(0);
    expect(zeroReq.inputCost).toBe(0);
    expect(zeroReq.outputCost).toBe(0);

    const zeroTokens = calculateCurrentCost(
      makeWorkload({ avgInputTokens: 0, avgOutputTokens: 0 })
    );
    expect(zeroTokens.monthlyCost).toBe(0);

    const fullZero = calculateOptimizedCost([makeWorkload({ requestsPerMonth: 0 })]);
    expect(fullZero.currentMonthlyCost).toBe(0);
    expect(fullZero.optimizedMonthlyCost).toBe(0);
    expect(fullZero.monthlySavings).toBe(0);
    expect(fullZero.annualSavings).toBe(0);
    expect(fullZero.savingsPct).toBe(0);
  });

  it("handles missing or incomplete pricing without inventing numbers", () => {
    const unknown = calculateCurrentCost(makeWorkload({ modelId: "non-existent-model" }));
    expect(unknown.pricingAvailable).toBe(false);
    expect(unknown.monthlyCost).toBe(0);
    expect(unknown.unavailableReason).toContain("not found");

    // Explicitly test an entry with null output price (unverified SKU handling)
    const unverifiedOutputModel = {
      ...getModelPricing("gemini-4-hydrogen")!,
      outputPricePerM: null,
    };
    const incomplete = calculateCurrentCost(
      makeWorkload({ providerId: "google-gemini", modelId: "gemini-4-hydrogen" }),
      unverifiedOutputModel
    );
    expect(incomplete.pricingAvailable).toBe(false);
    expect(incomplete.unavailableReason).toContain("output price");
  });

  it("recommends up to 3 cheaper model alternatives respecting quality tiers", () => {
    const frontierOnly = calculateModelDowngrade(
      makeWorkload({
        modelId: "gpt-6.3-astra",
        taskType: "chat",
        qualityRequirement: "must-stay-frontier",
      })
    );
    expect(frontierOnly.applied).toBe(true);
    expect(frontierOnly.alternatives.length).toBeGreaterThan(0);
    expect(frontierOnly.alternatives.length).toBeLessThanOrEqual(3);
    for (const alt of frontierOnly.alternatives) {
      expect(alt.qualityTier).toBe("frontier");
      expect(alt.estimatedMonthlyCost).toBeLessThan(frontierOnly.costBefore);
    }

    const cheapest = calculateModelDowngrade(
      makeWorkload({
        modelId: "gpt-6.3-astra",
        taskType: "classification-extraction",
        qualityRequirement: "cheapest-that-works",
      })
    );
    expect(cheapest.applied).toBe(true);
    expect(cheapest.recommendedModel).not.toBeNull();
    expect(cheapest.costAfter).toBeLessThan(frontierOnly.costAfter);
  });

  it("calculates prompt caching savings with actual cache write & read rates", () => {
    const model = getModelPricing("claude-sonnet-5-5")!; // $2/M in, $2.50/M write, $0.10/M read, $10/M out
    const workload = makeWorkload({
      providerId: "anthropic",
      modelId: "claude-sonnet-5-5",
      requestsPerMonth: 10_000,
      avgInputTokens: 2_000, // 20M input tokens -> $40 base
      avgOutputTokens: 500, // 5M output tokens -> $50 base
      repeatedPrefixPct: 50, // 10M repeated tokens
    });

    const base = calculateCurrentCost(workload, model);
    const caching = calculateCachingSavings(
      workload,
      model,
      base.inputCost,
      base.outputCost,
      0.85
    );

    expect(caching.applied).toBe(true);
    // Expected input:
    // unique: 10M * $2 = $20
    // cache hits: 8.5M * $0.10 = $0.85
    // cache writes: 1.5M * $2.50 = $3.75
    // total input = $24.60 (saves $15.40 vs $40)
    expect(caching.effectiveInputCostAfter).toBeCloseTo(24.6, 4);
    expect(caching.incrementalSavings).toBeCloseTo(15.4, 4);
    expect(caching.costAfter).toBeCloseTo(74.6, 4);
  });

  it("marks prompt caching unavailable for models without published cache pricing", () => {
    const model = getModelPricing("meta-llama/Llama-3.3-70B-Instruct")!;
    const workload = makeWorkload({
      providerId: "together-ai",
      modelId: model.modelId,
      repeatedPrefixPct: 60,
    });
    const base = calculateCurrentCost(workload, model);
    const caching = calculateCachingSavings(workload, model, base.inputCost, base.outputCost);

    expect(caching.applied).toBe(false);
    expect(caching.incrementalSavings).toBe(0);
    expect(caching.unavailableReason).toContain("does not have a verified prompt cache read rate");
  });

  it("calculates batch processing savings using official batch rates and marks unsupported batch unavailable", () => {
    const openaiModel = getModelPricing("gpt-6.3-astra")!; // batch is 50% off
    const workload = makeWorkload({
      modelId: openaiModel.modelId,
      requestsPerMonth: 20_000,
      avgInputTokens: 1_000, // 20M -> $160
      avgOutputTokens: 500, // 10M -> $400 (total $560)
      batchablePct: 50,
    });
    const base = calculateCurrentCost(workload, openaiModel);
    const batch = calculateBatchSavings(workload, openaiModel, base.inputCost, base.outputCost, false);

    expect(batch.applied).toBe(true);
    // 50% immediate ($280) + 50% batch at 50% off ($140) = $420 (saves $140)
    expect(batch.costAfter).toBeCloseTo(420, 4);
    expect(batch.incrementalSavings).toBeCloseTo(140, 4);

    // DeepSeek has no formal 24h Batch API
    const deepseek = getModelPricing("deepseek-v4-pro")!;
    const dsWorkload = makeWorkload({
      providerId: "deepseek",
      modelId: deepseek.modelId,
      batchablePct: 80,
    });
    const dsBase = calculateCurrentCost(dsWorkload, deepseek);
    const dsBatch = calculateBatchSavings(dsWorkload, deepseek, dsBase.inputCost, dsBase.outputCost, false);

    expect(dsBatch.applied).toBe(false);
    expect(dsBatch.incrementalSavings).toBe(0);
    expect(dsBatch.unavailableReason).toContain("does not publish a 24-hour Batch API rate");
  });

  it("clamps invalid out-of-range percentages safely", () => {
    const model = getModelPricing("gpt-6.3-astra")!;
    const negative = makeWorkload({ repeatedPrefixPct: -25, batchablePct: -10 });
    const base = calculateCurrentCost(negative, model);
    expect(calculateCachingSavings(negative, model, base.inputCost, base.outputCost).applied).toBe(false);
    expect(calculateBatchSavings(negative, model, base.inputCost, base.outputCost, false).applied).toBe(false);

    const overHundred = makeWorkload({ batchablePct: 150 });
    const baseOver = calculateCurrentCost(overHundred, model);
    const batchOver = calculateBatchSavings(overHundred, model, baseOver.inputCost, baseOver.outputCost, false);
    expect(batchOver.batchablePct).toBe(100);
    expect(batchOver.immediateRequests).toBe(0);
  });

  it("prevents double-counting across sequential optimization levers and matches annual savings = monthly × 12", () => {
    const workload = makeWorkload({
      providerId: "anthropic",
      modelId: "claude-fable-5-2",
      requestsPerMonth: 40_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "good-enough-is-fine",
      repeatedPrefixPct: 60,
      batchablePct: 40,
    });

    const result = calculateOptimizedCost([workload], {
      cacheHitRate: 0.85,
      routingSimplePct: 0.7,
      includeCommittedCapacity: true,
    });

    const sumOfStageSavings =
      result.totalsByLever.modelDowngradeSavings +
      result.totalsByLever.cachingSavings +
      result.totalsByLever.batchSavings +
      result.totalsByLever.routingSavings +
      result.totalsByLever.committedCapacitySavings;

    expect(result.optimizedMonthlyCost).toBeGreaterThanOrEqual(0);
    expect(result.optimizedMonthlyCost).toBeLessThan(result.currentMonthlyCost);
    expect(result.monthlySavings).toBeCloseTo(
      result.currentMonthlyCost - result.optimizedMonthlyCost,
      4
    );
    expect(result.monthlySavings).toBeCloseTo(sumOfStageSavings, 3);
    expect(result.annualSavings).toBeCloseTo(result.monthlySavings * 12, 3);
  });

  it("does not route already-batched traffic or violate must-stay-frontier", () => {
    const model = getModelPricing("gpt-6.3-astra")!;
    const allBatch = makeWorkload({ batchablePct: 100 });
    const base = calculateCurrentCost(allBatch, model);
    const routingAllBatch = calculateRoutingSavings(
      allBatch,
      model,
      0,
      base.monthlyCost * 0.5,
      0,
      0.7
    );
    expect(routingAllBatch.applied).toBe(false);
    expect(routingAllBatch.incrementalSavings).toBe(0);

    const frontierOnly = makeWorkload({ qualityRequirement: "must-stay-frontier" });
    const routingFrontier = calculateRoutingSavings(
      frontierOnly,
      model,
      base.monthlyCost,
      0,
      frontierOnly.requestsPerMonth,
      0.7
    );
    expect(routingFrontier.applied).toBe(false);

    const committed = calculateCommittedCapacity(1000, true);
    expect(committed.costAfter).toBeCloseTo(800, 4);
    expect(committed.incrementalSavings).toBeCloseTo(200, 4);
    expect(committed.isHypotheticalAssumption).toBe(true);
  });
});
