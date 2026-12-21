import type { ModelCatalogEntry, ProviderId } from "@/types/workload";

/**
 * Maintainable placeholder model catalog (Day 1).
 *
 * IMPORTANT:
 * - Pricing is intentionally set to `null` — no rates or unverified capabilities
 *   are invented here.
 * - Model entries are structured as replaceable placeholder slots so verified
 *   provider model IDs, context limits, and live pricing can be plugged in
 *   during subsequent development days without modifying UI components.
 */
export const MODEL_CATALOG: readonly ModelCatalogEntry[] = [
  // OpenAI placeholders
  {
    id: "openai-flagship-placeholder",
    providerId: "openai",
    displayName: "OpenAI — Frontier / Flagship Tier (Placeholder)",
    placeholderTier: "flagship-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Verified model ID and pricing to be added in Day 2–3 catalog sync.",
  },
  {
    id: "openai-balanced-placeholder",
    providerId: "openai",
    displayName: "OpenAI — Balanced / Standard Tier (Placeholder)",
    placeholderTier: "balanced-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Verified model ID and pricing to be added in Day 2–3 catalog sync.",
  },
  {
    id: "openai-lightweight-placeholder",
    providerId: "openai",
    displayName: "OpenAI — Lightweight / Mini Tier (Placeholder)",
    placeholderTier: "lightweight-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Verified model ID and pricing to be added in Day 2–3 catalog sync.",
  },

  // Anthropic placeholders
  {
    id: "anthropic-flagship-placeholder",
    providerId: "anthropic",
    displayName: "Anthropic — Frontier / Opus-class Tier (Placeholder)",
    placeholderTier: "flagship-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Verified model ID and pricing to be added in Day 2–3 catalog sync.",
  },
  {
    id: "anthropic-balanced-placeholder",
    providerId: "anthropic",
    displayName: "Anthropic — Balanced / Sonnet-class Tier (Placeholder)",
    placeholderTier: "balanced-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Verified model ID and pricing to be added in Day 2–3 catalog sync.",
  },
  {
    id: "anthropic-lightweight-placeholder",
    providerId: "anthropic",
    displayName: "Anthropic — Lightweight / Haiku-class Tier (Placeholder)",
    placeholderTier: "lightweight-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Verified model ID and pricing to be added in Day 2–3 catalog sync.",
  },

  // Google Gemini placeholders
  {
    id: "gemini-flagship-placeholder",
    providerId: "google-gemini",
    displayName: "Google Gemini — Pro-class Tier (Placeholder)",
    placeholderTier: "flagship-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Verified model ID and pricing to be added in Day 2–3 catalog sync.",
  },
  {
    id: "gemini-balanced-placeholder",
    providerId: "google-gemini",
    displayName: "Google Gemini — Flash-class Tier (Placeholder)",
    placeholderTier: "balanced-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Verified model ID and pricing to be added in Day 2–3 catalog sync.",
  },
  {
    id: "gemini-lightweight-placeholder",
    providerId: "google-gemini",
    displayName: "Google Gemini — Lite Tier (Placeholder)",
    placeholderTier: "lightweight-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Verified model ID and pricing to be added in Day 2–3 catalog sync.",
  },

  // Mistral placeholders
  {
    id: "mistral-flagship-placeholder",
    providerId: "mistral",
    displayName: "Mistral — Large-class Tier (Placeholder)",
    placeholderTier: "flagship-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Verified model ID and pricing to be added in Day 2–3 catalog sync.",
  },
  {
    id: "mistral-lightweight-placeholder",
    providerId: "mistral",
    displayName: "Mistral — Small-class Tier (Placeholder)",
    placeholderTier: "lightweight-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Verified model ID and pricing to be added in Day 2–3 catalog sync.",
  },

  // DeepSeek placeholders
  {
    id: "deepseek-chat-placeholder",
    providerId: "deepseek",
    displayName: "DeepSeek — General Chat Tier (Placeholder)",
    placeholderTier: "balanced-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Verified model ID and pricing to be added in Day 2–3 catalog sync.",
  },
  {
    id: "deepseek-reasoning-placeholder",
    providerId: "deepseek",
    displayName: "DeepSeek — Reasoning Tier (Placeholder)",
    placeholderTier: "flagship-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Verified model ID and pricing to be added in Day 2–3 catalog sync.",
  },

  // Groq placeholders (hosted open-weight)
  {
    id: "groq-large-open-placeholder",
    providerId: "groq",
    displayName: "Groq — Large Open-Weight Model (Placeholder)",
    placeholderTier: "open-weight-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Hosted open-weight slot. Verified model ID and pricing pending.",
  },
  {
    id: "groq-small-open-placeholder",
    providerId: "groq",
    displayName: "Groq — Compact Open-Weight Model (Placeholder)",
    placeholderTier: "lightweight-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Hosted open-weight slot. Verified model ID and pricing pending.",
  },

  // Together AI placeholders (hosted open-weight)
  {
    id: "together-large-open-placeholder",
    providerId: "together-ai",
    displayName: "Together AI — Large Open-Weight Model (Placeholder)",
    placeholderTier: "open-weight-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Hosted open-weight slot. Verified model ID and pricing pending.",
  },
  {
    id: "together-small-open-placeholder",
    providerId: "together-ai",
    displayName: "Together AI — Compact Open-Weight Model (Placeholder)",
    placeholderTier: "lightweight-slot",
    isPlaceholder: true,
    pricing: null,
    note: "Hosted open-weight slot. Verified model ID and pricing pending.",
  },
] as const;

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
