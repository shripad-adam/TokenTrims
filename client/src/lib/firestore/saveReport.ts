import crypto from "node:crypto";
import {
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Firestore,
} from "firebase/firestore";
import { PRICING_VERIFIED_DATE } from "@/data/modelPricing";
import { calculateOptimizedCost, roundCurrency } from "@/lib/cost-engine";
import { getCollectionRef } from "@/lib/firestore";
import type { WorkloadEntry } from "@/types/workload";
import {
  DEFAULT_REPORT_TTL_DAYS,
  PRICING_VERSION,
  REPORTS_COLLECTION,
  type BuildReportResult,
  type PublicReportDTO,
  type ReportModelRecommendation,
  type ReportOptimizationLever,
  type ReportWorkloadSummary,
  type SaveReportOptions,
  type SaveReportResult,
  type SavedReport,
} from "./reportTypes";

const PUBLIC_ID_BYTES = 18; // 24 URL-safe base64 chars (~144 bits entropy)
const inFlightSaves = new Map<string, Promise<SaveReportResult>>();

export function generateReportId(): string {
  return `rpt_${crypto.randomBytes(12).toString("hex")}`;
}

export function generatePublicId(): string {
  return crypto.randomBytes(PUBLIC_ID_BYTES).toString("base64url");
}

export function computeDedupKey(
  workloads: readonly WorkloadEntry[],
  options: SaveReportOptions = {}
): string {
  const normalized = JSON.stringify({
    workloads: workloads.map((w) => ({
      providerId: w.providerId,
      modelId: w.modelId,
      requestsPerMonth: w.requestsPerMonth,
      avgInputTokens: w.avgInputTokens,
      avgOutputTokens: w.avgOutputTokens,
      taskType: w.taskType,
      qualityRequirement: w.qualityRequirement,
      repeatedPrefixPct: w.repeatedPrefixPct,
      batchablePct: w.batchablePct,
    })),
    routingSimplePct: options.routingSimplePct ?? 0.7,
    includeCommittedCapacity: options.includeCommittedCapacity ?? true,
    pricingVersion: PRICING_VERIFIED_DATE,
  });
  return crypto.createHash("sha256").update(normalized).digest("hex").slice(0, 32);
}

export function toPublicReportDTO(report: SavedReport): PublicReportDTO {
  return {
    publicId: report.publicId,
    createdAt: report.createdAt,
    reportTitle: report.reportTitle,
    workloadCount: report.workloadCount,
    currentMonthlyCost: report.currentMonthlyCost,
    optimizedMonthlyCost: report.optimizedMonthlyCost,
    monthlySavings: report.monthlySavings,
    annualSavings: report.annualSavings,
    savingsPercentage: report.savingsPercentage,
    optimizationBreakdown: report.optimizationBreakdown,
    modelRecommendations: report.modelRecommendations,
    workloadBreakdown: report.workloadBreakdown,
    calculationAssumptions: report.calculationAssumptions,
    pricingVersion: report.pricingVersion,
    expiresAt: report.expiresAt,
  };
}

/**
 * Deterministically builds a complete SavedReport document from confirmed
 * workloads using the existing cost engine. Never trusts pre-calculated costs.
 */
export function buildReportDocument(
  workloads: readonly WorkloadEntry[],
  options: SaveReportOptions = {},
  now = new Date()
): BuildReportResult {
  const optimizationResult = calculateOptimizedCost(workloads, {
    routingSimplePct: options.routingSimplePct,
    includeCommittedCapacity: options.includeCommittedCapacity,
  });

  const totalSavings = optimizationResult.monthlySavings;
  const pctOfSavings = (amount: number): number =>
    totalSavings > 0 ? roundCurrency((amount / totalSavings) * 100) : 0;

  const optimizationBreakdown: ReportOptimizationLever[] = [
    {
      key: "model-downgrade",
      label: "Model Downgrade",
      savingsAmount: optimizationResult.totalsByLever.modelDowngradeSavings,
      contributionPct: pctOfSavings(
        optimizationResult.totalsByLever.modelDowngradeSavings
      ),
      applied: optimizationResult.totalsByLever.modelDowngradeSavings > 0,
      reason:
        optimizationResult.aggregateStages.find((s) => s.key === "model-downgrade")
          ?.reason ?? "Not applied.",
    },
    {
      key: "prompt-caching",
      label: "Prompt Caching",
      savingsAmount: optimizationResult.totalsByLever.cachingSavings,
      contributionPct: pctOfSavings(
        optimizationResult.totalsByLever.cachingSavings
      ),
      applied: optimizationResult.totalsByLever.cachingSavings > 0,
      reason:
        optimizationResult.aggregateStages.find((s) => s.key === "prompt-caching")
          ?.reason ?? "Not applied.",
    },
    {
      key: "batch-processing",
      label: "Batch Processing",
      savingsAmount: optimizationResult.totalsByLever.batchSavings,
      contributionPct: pctOfSavings(
        optimizationResult.totalsByLever.batchSavings
      ),
      applied: optimizationResult.totalsByLever.batchSavings > 0,
      reason:
        optimizationResult.aggregateStages.find((s) => s.key === "batch-processing")
          ?.reason ?? "Not applied.",
    },
    {
      key: "smart-routing",
      label: "Smart Model Routing",
      savingsAmount: optimizationResult.totalsByLever.routingSavings,
      contributionPct: pctOfSavings(
        optimizationResult.totalsByLever.routingSavings
      ),
      applied: optimizationResult.totalsByLever.routingSavings > 0,
      reason:
        optimizationResult.aggregateStages.find((s) => s.key === "smart-routing")
          ?.reason ?? "Not applied.",
    },
    {
      key: "committed-capacity",
      label: "Committed Capacity (20% Assumption)",
      savingsAmount: optimizationResult.totalsByLever.committedCapacitySavings,
      contributionPct: pctOfSavings(
        optimizationResult.totalsByLever.committedCapacitySavings
      ),
      applied: optimizationResult.totalsByLever.committedCapacitySavings > 0,
      reason:
        optimizationResult.aggregateStages.find(
          (s) => s.key === "committed-capacity"
        )?.reason ?? "Not applied.",
    },
  ];

  const modelRecommendations: ReportModelRecommendation[] =
    optimizationResult.workloads.map((w) => ({
      workloadId: w.workloadId,
      workloadLabel: w.label,
      currentModelId: w.currentModel?.modelId ?? "unknown",
      currentModelName: w.currentModel?.displayName ?? "Unknown model",
      recommendedModelId: w.recommendedModel?.modelId ?? w.currentModel?.modelId ?? "unknown",
      recommendedModelName:
        w.recommendedModel?.displayName ??
        w.currentModel?.displayName ??
        "Unknown model",
      recommendedProviderId: w.recommendedModel?.providerId ?? w.currentProviderId,
      alternatives: w.topAlternatives,
    }));

  const workloadBreakdown: ReportWorkloadSummary[] =
    optimizationResult.workloads.map((w) => ({
      workloadId: w.workloadId,
      label: w.label,
      providerId: w.currentProviderId,
      currentModelId: w.currentModel?.modelId ?? "unknown",
      currentModelName: w.currentModel?.displayName ?? "Unknown model",
      recommendedModelId: w.recommendedModel?.modelId ?? w.currentModel?.modelId ?? "unknown",
      recommendedModelName:
        w.recommendedModel?.displayName ??
        w.currentModel?.displayName ??
        "Unknown model",
      requestsPerMonth: w.baseline.requestsPerMonth,
      currentMonthlyCost: w.currentMonthlyCost,
      optimizedMonthlyCost: w.optimizedMonthlyCost,
      monthlySavings: w.monthlySavings,
      savingsPercentage: w.savingsPct,
      unavailableExplanations: w.unavailableExplanations,
    }));

  const ttlDays = Math.max(1, Math.min(365, options.ttlDays ?? DEFAULT_REPORT_TTL_DAYS));
  const createdAt = now.toISOString();
  const expiresAt = new Date(
    now.getTime() + ttlDays * 24 * 60 * 60 * 1000
  ).toISOString();

  const report: SavedReport = {
    reportId: generateReportId(),
    publicId: generatePublicId(),
    dedupKey: computeDedupKey(workloads, options),
    createdAt,
    updatedAt: createdAt,
    reportTitle:
      options.reportTitle?.trim() ||
      `AI Cost Optimization Report (${workloads.length} ${
        workloads.length === 1 ? "Workload" : "Workloads"
      })`,
    workloadCount: workloads.length,
    originalWorkloads: workloads.map((w) => ({ ...w })),
    currentMonthlyCost: optimizationResult.currentMonthlyCost,
    optimizedMonthlyCost: optimizationResult.optimizedMonthlyCost,
    monthlySavings: optimizationResult.monthlySavings,
    annualSavings: optimizationResult.annualSavings,
    savingsPercentage: optimizationResult.savingsPct,
    optimizationBreakdown,
    modelRecommendations,
    workloadBreakdown,
    calculationAssumptions: optimizationResult.assumptions,
    pricingVersion: PRICING_VERSION,
    expiresAt,
    isPublic: Boolean(options.isPublic),
  };

  return { report, optimizationResult };
}

/**
 * Persists a validated optimization report to Firestore `reports` collection.
 * Prevents accidental duplicate creation via `dedupKey` lookup + in-flight map.
 */
export async function saveReport(
  workloads: readonly WorkloadEntry[],
  options: SaveReportOptions = {},
  firestoreOverride?: Firestore | null
): Promise<SaveReportResult> {
  if (workloads.length === 0) {
    throw new Error("At least one workload is required to save a report.");
  }

  const colRef = getCollectionRef<SavedReport>(
    REPORTS_COLLECTION,
    firestoreOverride
  );
  if (!colRef) {
    throw new Error(
      "Firebase Firestore is not configured. Please set NEXT_PUBLIC_FIREBASE_* environment variables."
    );
  }

  const dedupKey = computeDedupKey(workloads, options);
  const existingPromise = inFlightSaves.get(dedupKey);
  if (existingPromise) {
    return existingPromise;
  }

  const operation = (async (): Promise<SaveReportResult> => {
    // Check for an existing non-expired report with identical inputs to avoid duplicates
    const dupQuery = query(
      colRef,
      where("dedupKey", "==", dedupKey),
      limit(1)
    );
    const dupSnapshot = await getDocs(dupQuery);

    if (!dupSnapshot.empty) {
      const existingDoc = dupSnapshot.docs[0]!;
      const existingData = existingDoc.data();
      const isExpired =
        Date.parse(existingData.expiresAt) <= Date.now();

      if (!isExpired) {
        return {
          ok: true,
          reportId: existingData.reportId,
          publicId: existingData.publicId,
          deduplicated: true,
          report: toPublicReportDTO(existingData),
        };
      }
    }

    const { report } = buildReportDocument(workloads, options);
    const targetRef = doc(colRef, report.reportId);

    await setDoc(targetRef, {
      ...report,
      createdAtServer: serverTimestamp(),
      updatedAtServer: serverTimestamp(),
    } as SavedReport);

    return {
      ok: true,
      reportId: report.reportId,
      publicId: report.publicId,
      deduplicated: false,
      report: toPublicReportDTO(report),
    };
  })();

  inFlightSaves.set(dedupKey, operation);
  try {
    return await operation;
  } finally {
    inFlightSaves.delete(dedupKey);
  }
}
