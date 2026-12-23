import type { OptimizationResult } from "@/lib/cost-engine";
import type { ProviderId, QualityTier, WorkloadEntry } from "@/types/workload";

export const REPORTS_COLLECTION = "reports";
export const PRICING_VERSION = "2026-12-22";
export const DEFAULT_REPORT_TTL_DAYS = 90;

export interface ReportOptimizationLever {
  key:
    | "model-downgrade"
    | "prompt-caching"
    | "batch-processing"
    | "smart-routing"
    | "committed-capacity";
  label: string;
  savingsAmount: number;
  contributionPct: number;
  applied: boolean;
  reason: string;
}

export interface ReportModelRecommendation {
  workloadId: string;
  workloadLabel: string;
  currentModelId: string;
  currentModelName: string;
  recommendedModelId: string;
  recommendedModelName: string;
  recommendedProviderId: ProviderId;
  alternatives: Array<{
    modelId: string;
    displayName: string;
    providerId: ProviderId;
    inputPricePerM: number;
    outputPricePerM: number;
    qualityTier: QualityTier;
    estimatedMonthlyCost: number;
    estimatedSavings: number;
    tradeOffExplanation: string;
    officialPricingUrl: string;
  }>;
}

export interface ReportWorkloadSummary {
  workloadId: string;
  label: string;
  providerId: ProviderId;
  currentModelId: string;
  currentModelName: string;
  recommendedModelId: string;
  recommendedModelName: string;
  requestsPerMonth: number;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  savingsPercentage: number;
  unavailableExplanations: string[];
}

export interface SavedReport {
  reportId: string;
  publicId: string;
  dedupKey: string;
  createdAt: string;
  updatedAt: string;
  reportTitle: string;
  workloadCount: number;
  originalWorkloads: WorkloadEntry[];
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  optimizationBreakdown: ReportOptimizationLever[];
  modelRecommendations: ReportModelRecommendation[];
  workloadBreakdown: ReportWorkloadSummary[];
  calculationAssumptions: string[];
  pricingVersion: string;
  expiresAt: string;
  isPublic: boolean;
}

export interface PublicReportDTO {
  publicId: string;
  createdAt: string;
  reportTitle: string;
  workloadCount: number;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  optimizationBreakdown: ReportOptimizationLever[];
  modelRecommendations: ReportModelRecommendation[];
  workloadBreakdown: ReportWorkloadSummary[];
  calculationAssumptions: string[];
  pricingVersion: string;
  expiresAt: string;
}

export type ReportLookupErrorCode =
  | "invalid_id"
  | "not_found"
  | "private"
  | "expired"
  | "unconfigured"
  | "error";

export type ReportLookupResult =
  | { ok: true; report: PublicReportDTO }
  | { ok: false; code: ReportLookupErrorCode; message: string };

export interface SaveReportResult {
  ok: true;
  reportId: string;
  publicId: string;
  deduplicated: boolean;
  report: PublicReportDTO;
}

export interface SaveReportOptions {
  reportTitle?: string;
  isPublic?: boolean;
  routingSimplePct?: number;
  includeCommittedCapacity?: boolean;
  ttlDays?: number;
}

export interface BuildReportResult {
  report: SavedReport;
  optimizationResult: OptimizationResult;
}
