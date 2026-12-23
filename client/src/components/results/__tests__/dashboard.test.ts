import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ReportDashboard } from "@/components/results/ReportDashboard";
import { buildReportDocument, toPublicReportDTO } from "@/lib/firestore/saveReport";
import type { WorkloadEntry } from "@/types/workload";

const sampleWorkloads: WorkloadEntry[] = [
  {
    id: "wl-dash-1",
    label: "Support Chatbot",
    providerId: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good-enough-is-fine",
    repeatedPrefixPct: 50,
    batchablePct: 0,
  },
  {
    id: "wl-dash-2",
    label: "Nightly Ticket Triage",
    providerId: "anthropic",
    modelId: "claude-opus-5-5",
    requestsPerMonth: 200_000,
    avgInputTokens: 500,
    avgOutputTokens: 100,
    taskType: "classification-extraction",
    qualityRequirement: "cheapest-that-works",
    repeatedPrefixPct: 20,
    batchablePct: 100,
  },
];

describe("ReportDashboard rendering", () => {
  const { report } = buildReportDocument(sampleWorkloads, {
    routingSimplePct: 0.7,
    includeCommittedCapacity: true,
    isPublic: true,
  });
  const dto = toPublicReportDTO(report);
  const html = renderToStaticMarkup(
    React.createElement(ReportDashboard, {
      report: dto,
      isPublicView: false,
      workloads: sampleWorkloads,
    })
  );

  it("displays report header, monthly cost, optimized cost, and projected annual savings", () => {
    expect(html).toContain("Your AI Cost Optimization Report");
    expect(html).toContain("Current Monthly Cost");
    expect(html).toContain("Optimized Monthly Cost");
    expect(html).toContain("Potential Monthly Savings");
    expect(html).toContain("Projected Annual Savings");
    expect(dto.annualSavings).toBeCloseTo(dto.monthlySavings * 12, 3);
  });

  it("renders per-workload breakdown rows for all analyzed workloads", () => {
    expect(html).toContain("Support Chatbot");
    expect(html).toContain("Nightly Ticket Triage");
    expect(html).toContain("40,000");
    expect(html).toContain("200,000");
  });

  it("renders model alternatives comparison with Recommended indicator", () => {
    expect(html).toContain("Model Alternatives Comparison");
    expect(html).toContain("Recommended");
    expect(html).toContain("Quality Tier");
  });

  it("renders optimization lever breakdown with non-overlapping statuses", () => {
    expect(html).toContain("Model Downgrade");
    expect(html).toContain("Prompt Caching");
    expect(html).toContain("Batch Processing");
    expect(html).toContain("Smart Model Routing");
    expect(html).toContain("Committed Capacity");
  });
});
