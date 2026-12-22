export const PROVIDER_IDS = [
  "openai",
  "anthropic",
  "google-gemini",
  "mistral",
  "deepseek",
  "groq",
  "together-ai",
] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];

export const TASK_TYPES = [
  "chat",
  "classification-extraction",
  "summarization",
  "code-generation",
  "rag-qa",
  "agentic-multi-step",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = [
  "must-stay-frontier",
  "good-enough-is-fine",
  "cheapest-that-works",
] as const;

export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export const MODEL_CATEGORIES = [
  "flagship",
  "mid-tier",
  "budget",
  "open-weight",
] as const;

export type ModelCategory = (typeof MODEL_CATEGORIES)[number];

export const QUALITY_TIERS = ["frontier", "mid-tier", "budget"] as const;

export type QualityTier = (typeof QUALITY_TIERS)[number];

export type ExtractableFieldKey =
  | "label"
  | "providerId"
  | "modelId"
  | "requestsPerMonth"
  | "avgInputTokens"
  | "avgOutputTokens"
  | "taskType"
  | "qualityRequirement"
  | "repeatedPrefixPct"
  | "batchablePct";

export interface WorkloadEntry {
  id: string;
  label: string;
  providerId: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPct: number;
  batchablePct: number;
  /** Tracks which fields were estimated or inferred by AI extraction. */
  inferredFields?: Partial<Record<ExtractableFieldKey, boolean>>;
  /** Origin of this workload entry. */
  source?: "manual" | "ai-extracted";
}

export interface ProviderDefinition {
  id: ProviderId;
  name: string;
  shortName: string;
  category: "commercial-api" | "hosted-open-weight";
  description: string;
  accentColor: string;
}

export interface ModelPricingEntry {
  modelId: string;
  providerId: ProviderId;
  displayName: string;
  category: ModelCategory;
  /** Standard input price in USD per 1M tokens. null if not publicly published. */
  inputPricePerM: number | null;
  /** Standard output price in USD per 1M tokens. null if not publicly published. */
  outputPricePerM: number | null;
  /** Cache write price in USD per 1M tokens (default/short TTL). null if free/implicit or unavailable. */
  cacheWritePricePerM: number | null;
  /** Cache read (hit) price in USD per 1M tokens. null if caching is unsupported/unavailable. */
  cacheReadPricePerM: number | null;
  /** Batch API input price in USD per 1M tokens. null if batch API is unsupported/unavailable. */
  batchInputPricePerM: number | null;
  /** Batch API output price in USD per 1M tokens. null if batch API is unsupported/unavailable. */
  batchOutputPricePerM: number | null;
  supportsPromptCaching: boolean;
  supportsBatch: boolean;
  /** Whether the provider explicitly allows stacking batch discount with prompt caching. */
  batchStacksWithCaching: boolean;
  officialPricingUrl: string;
  /** ISO date when pricing was verified from official documentation. */
  lastVerifiedDate: string;
  /** Task-specific quality tier used by the deterministic downgrade and routing engines. */
  taskTiers: Record<TaskType, QualityTier>;
  /** Public benchmark, leaderboard, or official documentation supporting tier placement. */
  tierSource: string;
  tierSourceUrl: string;
  notes: string;
}

export interface ModelCatalogEntry {
  id: string;
  providerId: ProviderId;
  displayName: string;
  category: ModelCategory;
  isPlaceholder: false;
  pricing: ModelPricingEntry;
  note: string;
}

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  description: string;
}
