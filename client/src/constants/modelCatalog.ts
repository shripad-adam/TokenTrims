import { MODEL_PRICING, getModelPricing } from "@/data/modelPricing";
import type { ModelCatalogEntry, ProviderId } from "@/types/workload";

/**
 * Maintainable model catalog derived from the verified `modelPricing.ts` database.
 * Keeps pricing data strictly decoupled from UI components and calculation logic.
 */
export const MODEL_CATALOG: readonly ModelCatalogEntry[] = MODEL_PRICING.map(
  (pricing) => ({
    id: pricing.modelId,
    providerId: pricing.providerId,
    displayName: pricing.displayName,
    category: pricing.category,
    isPlaceholder: false,
    pricing,
    note: pricing.notes,
  })
);

/**
 * Maps legacy Day 1 placeholder IDs persisted in browser LocalStorage
 * to their verified Day 2 counterparts so upgrades never break existing drafts.
 */
const LEGACY_PLACEHOLDER_MAP: Record<string, string> = {
  "openai-flagship-placeholder": "gpt-6.3-astra",
  "openai-balanced-placeholder": "gpt-6.2-sol",
  "openai-lightweight-placeholder": "gpt-6-luna",
  "anthropic-flagship-placeholder": "claude-opus-5-5",
  "anthropic-balanced-placeholder": "claude-sonnet-5-5",
  "anthropic-lightweight-placeholder": "claude-haiku-5-5",
  "gemini-flagship-placeholder": "gemini-4-carbon",
  "gemini-balanced-placeholder": "gemini-4-neon",
  "gemini-lightweight-placeholder": "gemini-3.1-pro",
  "mistral-flagship-placeholder": "magistral-medium",
  "mistral-lightweight-placeholder": "mistral-5-flash",
  "deepseek-chat-placeholder": "deepseek-flash",
  "deepseek-reasoning-placeholder": "deepseek-v4-pro",
  "groq-large-open-placeholder": "openai/gpt-oss-120b",
  "groq-small-open-placeholder": "openai/gpt-oss-20b",
  "together-large-open-placeholder": "meta-llama/Llama-3.3-70B-Instruct",
  "together-small-open-placeholder": "meta-llama/Llama-3.1-8B-Instruct",
};

export function resolveModelId(providerId: ProviderId, modelId: string): string {
  if (getModelPricing(modelId)) return modelId;
  const mapped = LEGACY_PLACEHOLDER_MAP[modelId];
  if (mapped && getModelPricing(mapped)) return mapped;
  return getDefaultModelId(providerId);
}

export function getModelsForProvider(providerId: ProviderId): ModelCatalogEntry[] {
  return MODEL_CATALOG.filter((model) => model.providerId === providerId);
}

export function getDefaultModelId(providerId: ProviderId): string {
  const models = getModelsForProvider(providerId);
  return models[0]?.id ?? "";
}

export function getModelById(modelId: string): ModelCatalogEntry | undefined {
  return MODEL_CATALOG.find((model) => model.id === modelId);
}
