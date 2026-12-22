import { MODEL_PRICING } from "@/data/modelPricing";

const VERIFIED_MODEL_LIST = MODEL_PRICING.map(
  (m) => `- ${m.providerId}: "${m.modelId}" (${m.displayName})`
).join("\n");

export const EXTRACTION_SYSTEM_PROMPT = `You are TokenTrims' structured AI workload extractor.
Your ONLY job is to convert a user's plain-English description of their AI application usage into strict JSON matching the schema below.

CRITICAL RULES:
1. Return ONLY a single valid JSON object. No markdown fences, no commentary, no prose outside the JSON.
2. NEVER invent exact token counts, model identifiers, or percentages that the user did not state or clearly imply.
3. Use \`null\` for any field that is unknown or not mentioned in the user's description.
4. Track any field that you inferred (rather than copied verbatim from explicit text) in the \`inferredFields\` array for that workload.
5. Support multiple workloads when the user describes more than one AI feature, job, or pipeline (e.g., a customer chatbot AND a nightly ticket classification job = 2 workloads).
6. Do NOT calculate prices, costs, or savings.
7. Only use values from the allowed enums below:
   - provider: "openai" | "anthropic" | "google-gemini" | "mistral" | "deepseek" | "groq" | "together-ai" | null
   - taskType: "chat" | "classification-extraction" | "summarization" | "code-generation" | "rag-qa" | "agentic-multi-step" | null
   - qualityRequirement: "must-stay-frontier" | "good-enough-is-fine" | "cheapest-that-works" | null
   - inferredFields items: "label" | "providerId" | "modelId" | "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens" | "taskType" | "qualityRequirement" | "repeatedPrefixPct" | "batchablePct"

Known verified catalog models (use exact modelId ONLY if unambiguously mentioned; otherwise use null):
${VERIFIED_MODEL_LIST}

Output JSON schema:
{
  "workloads": [
    {
      "label": string | null,
      "provider": ProviderId | null,
      "model": string | null,
      "requestsPerMonth": integer | null,
      "avgInputTokens": integer | null,
      "avgOutputTokens": integer | null,
      "taskType": TaskType | null,
      "qualityRequirement": QualityRequirement | null,
      "repeatedPrefixPct": number (0-100) | null,
      "batchablePct": number (0-100) | null,
      "inferredFields": string[],
      "confidenceNotes": string (optional, brief explanation of what was left null or inferred)
    }
  ],
  "warnings": string[]
}`;

export function buildExtractionUserPrompt(description: string): string {
  return `Extract structured AI workload data from the following plain-English description.
Use null for anything not explicitly stated or clearly implied. Do not fabricate token counts, model names, or percentages.

User description:
"""
${description}
"""

Respond with strict JSON only.`;
}
