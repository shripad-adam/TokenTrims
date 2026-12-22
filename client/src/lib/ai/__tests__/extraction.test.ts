import { beforeEach, describe, expect, it } from "vitest";
import {
  convertExtractedToWorkloads,
  extractRequestSchema,
  extractionOutputSchema,
} from "@/lib/ai/extractionSchema";
import {
  DAILY_SPEND_CAP_USD,
  __resetSecurityStateForTests,
  checkRateLimit,
  extractJsonString,
  reserveDailyBudget,
  settleBudgetReservation,
} from "@/lib/ai/security";

describe("AI Extraction Schema & Security Controls", () => {
  beforeEach(() => {
    __resetSecurityStateForTests();
  });

  it("accepts valid structured AI JSON with null unknown fields and inferred field tracking", () => {
    const validPayload = {
      workloads: [
        {
          label: "Customer Support Chatbot",
          provider: "openai",
          model: null,
          requestsPerMonth: 40000,
          avgInputTokens: null,
          avgOutputTokens: null,
          taskType: "chat",
          qualityRequirement: null,
          repeatedPrefixPct: null,
          batchablePct: 0,
          inferredFields: ["taskType", "batchablePct"],
          confidenceNotes: "Model tier and token counts not specified.",
        },
        {
          label: "Nightly Ticket Categorization",
          provider: "openai",
          model: null,
          requestsPerMonth: 200000,
          avgInputTokens: null,
          avgOutputTokens: null,
          taskType: "classification-extraction",
          qualityRequirement: "cheapest-that-works",
          repeatedPrefixPct: null,
          batchablePct: 100,
          inferredFields: ["taskType", "qualityRequirement", "batchablePct"],
        },
      ],
      warnings: ["Token counts left null; editable defaults applied for review."],
    };

    const parsed = extractionOutputSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const { workloads } = convertExtractedToWorkloads(parsed.data);
    expect(workloads).toHaveLength(2);
    expect(workloads[0]!.inferredFields?.avgInputTokens).toBe(true);
    expect(workloads[0]!.inferredFields?.modelId).toBe(true);
    expect(workloads[0]!.inferredFields?.requestsPerMonth).toBeUndefined();
    expect(workloads[1]!.batchablePct).toBe(100);
  });

  it("rejects invalid AI output (bad enums, negative counts, out-of-range %, empty workloads)", () => {
    expect(extractionOutputSchema.safeParse({ workloads: [] }).success).toBe(false);

    const invalid = {
      workloads: [
        {
          label: "Bad Workload",
          provider: "fake-provider",
          model: "gpt-99",
          requestsPerMonth: -500,
          avgInputTokens: 100,
          avgOutputTokens: 100,
          taskType: "chat",
          qualityRequirement: "must-stay-frontier",
          repeatedPrefixPct: 150,
          batchablePct: 0,
          inferredFields: [],
        },
      ],
    };
    expect(extractionOutputSchema.safeParse(invalid).success).toBe(false);
    expect(extractRequestSchema.safeParse({ description: "short" }).success).toBe(false);
  });

  it("strips markdown fences around JSON safely", () => {
    const fenced = "```json\n{\"workloads\": []}\n```";
    expect(extractJsonString(fenced)).toBe('{"workloads": []}');
  });

  it("enforces daily $5 spending cap atomically across concurrent reservations", () => {
    const first = reserveDailyBudget(3.0);
    const second = reserveDailyBudget(2.0);
    const third = reserveDailyBudget(0.01);

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);
    if (!third.allowed) {
      expect(third.remainingUsd).toBeCloseTo(0, 4);
    }

    if (first.allowed) {
      // Actual usage was lower than reservation, releasing remaining budget
      settleBudgetReservation(first.reservation, 0.02);
    }
    const afterSettle = reserveDailyBudget(2.5);
    expect(afterSettle.allowed).toBe(true);
    expect(DAILY_SPEND_CAP_USD).toBe(5.0);
  });

  it("enforces per-client rate limiting", () => {
    for (let i = 0; i < 10; i++) {
      expect(checkRateLimit("ip-1", 1000).allowed).toBe(true);
    }
    const blocked = checkRateLimit("ip-1", 1000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});
