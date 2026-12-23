import { describe, expect, it } from "vitest";
import { calculateOptimizedCost } from "@/lib/cost-engine";
import {
  buildReportDocument,
  toPublicReportDTO,
} from "@/lib/firestore/saveReport";
import {
  buildReportEmailHtml,
  buildReportEmailText,
} from "@/lib/email/templates";
import type { WorkloadEntry } from "@/types/workload";

describe("End-to-End Report Generation & Sharing Integration", () => {
  const workloads: WorkloadEntry[] = [
    {
      id: "int-1",
      label: "Customer Support Chat",
      providerId: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 40_000,
      avgInputTokens: 1_500,
      avgOutputTokens: 350,
      taskType: "chat",
      qualityRequirement: "good-enough-is-fine",
      repeatedPrefixPct: 60,
      batchablePct: 0,
    },
    {
      id: "int-2",
      label: "Nightly Ticket Categorization",
      providerId: "openai",
      modelId: "gpt-6.2-sol",
      requestsPerMonth: 200_000,
      avgInputTokens: 600,
      avgOutputTokens: 80,
      taskType: "classification-extraction",
      qualityRequirement: "cheapest-that-works",
      repeatedPrefixPct: 30,
      batchablePct: 100,
    },
  ];

  it("produces consistent numbers across cost engine, saved report DTO, and email templates", () => {
    const engineResult = calculateOptimizedCost(workloads, {
      routingSimplePct: 0.7,
      includeCommittedCapacity: true,
    });

    const { report } = buildReportDocument(workloads, {
      routingSimplePct: 0.7,
      includeCommittedCapacity: true,
      isPublic: true,
    });

    const dto = toPublicReportDTO(report);

    expect(dto.currentMonthlyCost).toBeCloseTo(engineResult.currentMonthlyCost, 4);
    expect(dto.optimizedMonthlyCost).toBeCloseTo(engineResult.optimizedMonthlyCost, 4);
    expect(dto.monthlySavings).toBeCloseTo(engineResult.monthlySavings, 4);
    expect(dto.annualSavings).toBeCloseTo(engineResult.monthlySavings * 12, 4);

    // Sum of lever breakdown matches total savings (no double-counting)
    const leverSum = dto.optimizationBreakdown.reduce(
      (sum, lever) => sum + lever.savingsAmount,
      0
    );
    expect(leverSum).toBeCloseTo(dto.monthlySavings, 3);

    const emailData = {
      recipientName: "Shripad",
      reportTitle: dto.reportTitle,
      workloadCount: dto.workloadCount,
      currentMonthlyCost: dto.currentMonthlyCost,
      optimizedMonthlyCost: dto.optimizedMonthlyCost,
      monthlySavings: dto.monthlySavings,
      annualSavings: dto.annualSavings,
      savingsPercentage: dto.savingsPercentage,
      reportUrl: `https://tokentrims.app/report/${dto.publicId}`,
      appOrigin: "https://tokentrims.app",
    };

    const html = buildReportEmailHtml(emailData);
    const text = buildReportEmailText(emailData);
    expect(html).toContain(dto.publicId);
    expect(text).toContain(dto.publicId);
  });
});
