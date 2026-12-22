import type {
  ModelPricingEntry,
  ProviderId,
  QualityRequirement,
  QualityTier,
  TaskType,
} from "@/types/workload";

export interface OptimizationOptions {
  /** Assumed cache hit rate for repeated prefix tokens (0–1). Default: 0.85 (85%). */
  cacheHitRate?: number;
  /** Share of compatible non-batch traffic routed to the smaller model (0–1). Default: 0.70 (70%). */
  routingSimplePct?: number;
  /** Whether to include the assignment's hypothetical flat 20% committed capacity discount. Default: true. */
  includeCommittedCapacity?: boolean;
  /** Optional override for the catalog used during calculation (useful for unit testing). */
  catalog?: readonly ModelPricingEntry[];
}

export interface CurrentCostResult {
  workloadId: string;
  modelId: string;
  providerId: ProviderId;
  requestsPerMonth: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  inputCost: number;
  outputCost: number;
  monthlyCost: number;
  pricingAvailable: boolean;
  unavailableReason: string | null;
}

export interface ModelAlternative {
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
}

export interface DowngradeResult {
  applied: boolean;
  currentModel: ModelPricingEntry | null;
  recommendedModel: ModelPricingEntry | null;
  alternatives: ModelAlternative[];
  costBefore: number;
  costAfter: number;
  incrementalSavings: number;
  reason: string;
}

export interface CachingResult {
  applied: boolean;
  eligible: boolean;
  costBefore: number;
  costAfter: number;
  incrementalSavings: number;
  repeatedInputTokens: number;
  cacheHitTokens: number;
  cacheWriteTokens: number;
  cacheHitRateUsed: number;
  effectiveInputCostAfter: number;
  effectiveOutputCostAfter: number;
  reason: string;
  assumptions: string[];
  unavailableReason: string | null;
}

export interface BatchResult {
  applied: boolean;
  eligible: boolean;
  batchablePct: number;
  immediateRequests: number;
  batchRequests: number;
  costBefore: number;
  costAfter: number;
  incrementalSavings: number;
  immediateCostAfter: number;
  batchCostAfter: number;
  stackedWithCaching: boolean;
  reason: string;
  assumptions: string[];
  unavailableReason: string | null;
}

export interface RoutingResult {
  applied: boolean;
  eligible: boolean;
  simpleModel: ModelPricingEntry | null;
  complexModel: ModelPricingEntry | null;
  simpleSharePct: number;
  complexSharePct: number;
  routedRequests: number;
  complexRequests: number;
  costBefore: number;
  costAfter: number;
  incrementalSavings: number;
  reason: string;
  assumptions: string[];
  unavailableReason: string | null;
}

export interface CommittedCapacityResult {
  applied: boolean;
  discountPct: number;
  costBefore: number;
  costAfter: number;
  incrementalSavings: number;
  isHypotheticalAssumption: true;
  reason: string;
}

export interface PipelineStageSummary {
  step: number;
  key:
    | "baseline"
    | "model-downgrade"
    | "prompt-caching"
    | "batch-processing"
    | "smart-routing"
    | "committed-capacity";
  label: string;
  costBefore: number;
  costAfter: number;
  incrementalSavings: number;
  applied: boolean;
  reason: string;
}

export interface WorkloadOptimizationBreakdown {
  workloadId: string;
  label: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  currentProviderId: ProviderId;
  currentModel: ModelPricingEntry | null;
  recommendedModel: ModelPricingEntry | null;
  topAlternatives: ModelAlternative[];
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPct: number;
  baseline: CurrentCostResult;
  downgrade: DowngradeResult;
  caching: CachingResult;
  batch: BatchResult;
  routing: RoutingResult;
  committedCapacity: CommittedCapacityResult;
  stages: PipelineStageSummary[];
  unavailableExplanations: string[];
  assumptions: string[];
}

export interface OptimizationResult {
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPct: number;
  totalsByLever: {
    modelDowngradeSavings: number;
    cachingSavings: number;
    batchSavings: number;
    routingSavings: number;
    committedCapacitySavings: number;
  };
  optimizationOrder: string[];
  assumptions: string[];
  unavailableExplanations: string[];
  workloads: WorkloadOptimizationBreakdown[];
  aggregateStages: PipelineStageSummary[];
  optionsUsed: {
    cacheHitRate: number;
    routingSimplePct: number;
    includeCommittedCapacity: boolean;
  };
}
