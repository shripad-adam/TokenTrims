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
}

export interface ProviderDefinition {
  id: ProviderId;
  name: string;
  shortName: string;
  category: "commercial-api" | "hosted-open-weight";
  description: string;
  accentColor: string;
}

export interface ModelCatalogEntry {
  id: string;
  providerId: ProviderId;
  displayName: string;
  /** Placeholder classification only — verified pricing & capabilities land in later days. */
  placeholderTier: "flagship-slot" | "balanced-slot" | "lightweight-slot" | "open-weight-slot" | "custom";
  isPlaceholder: true;
  /** Intentionally null until verified pricing data is ingested. */
  pricing: null;
  note: string;
}

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  description: string;
}
