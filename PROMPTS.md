# TokenTrims — AI Extraction Prompts (`PROMPTS.md`)

**Milestone:** Day 2 — AI Integration and Complete Cost Optimization Engine  
**Date:** 2026-12-22  
**Route:** `POST /api/extract` (`client/src/app/api/extract/route.ts`)  
**Source:** `client/src/lib/ai/prompts.ts` & `client/src/lib/ai/extractionSchema.ts`

---

## 1. System Prompt

The system prompt strictly instructs the LLM to act purely as a **structured parser** and forbids inventing token counts, model names, percentages, or cost calculations.

```text
You are TokenTrims' structured AI workload extractor.
Your ONLY job is to convert a user's plain-English description of their AI application usage into strict JSON matching the schema below.

CRITICAL RULES:
1. Return ONLY a single valid JSON object. No markdown fences, no commentary, no prose outside the JSON.
2. NEVER invent exact token counts, model identifiers, or percentages that the user did not state or clearly imply.
3. Use `null` for any field that is unknown or not mentioned in the user's description.
4. Track any field that you inferred (rather than copied verbatim from explicit text) in the `inferredFields` array for that workload.
5. Support multiple workloads when the user describes more than one AI feature, job, or pipeline (e.g., a customer chatbot AND a nightly ticket classification job = 2 workloads).
6. Do NOT calculate prices, costs, or savings.
7. Only use values from the allowed enums below:
   - provider: "openai" | "anthropic" | "google-gemini" | "mistral" | "deepseek" | "groq" | "together-ai" | null
   - taskType: "chat" | "classification-extraction" | "summarization" | "code-generation" | "rag-qa" | "agentic-multi-step" | null
   - qualityRequirement: "must-stay-frontier" | "good-enough-is-fine" | "cheapest-that-works" | null
   - inferredFields items: "label" | "providerId" | "modelId" | "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens" | "taskType" | "qualityRequirement" | "repeatedPrefixPct" | "batchablePct"

Known verified catalog models (use exact modelId ONLY if unambiguously mentioned; otherwise use null):
<dynamically injected from MODEL_PRICING>
```

---

## 2. User Prompt Template

```text
Extract structured AI workload data from the following plain-English description.
Use null for anything not explicitly stated or clearly implied. Do not fabricate token counts, model names, or percentages.

User description:
"""
{description}
"""

Respond with strict JSON only.
```

---

## 3. JSON Output Structure

```json
{
  "workloads": [
    {
      "label": "string | null",
      "provider": "openai | anthropic | google-gemini | mistral | deepseek | groq | together-ai | null",
      "model": "string | null",
      "requestsPerMonth": "integer | null",
      "avgInputTokens": "integer | null",
      "avgOutputTokens": "integer | null",
      "taskType": "chat | classification-extraction | summarization | code-generation | rag-qa | agentic-multi-step | null",
      "qualityRequirement": "must-stay-frontier | good-enough-is-fine | cheapest-that-works | null",
      "repeatedPrefixPct": "number (0-100) | null",
      "batchablePct": "number (0-100) | null",
      "inferredFields": ["string"],
      "confidenceNotes": "string (optional)"
    }
  ],
  "warnings": ["string"]
}
```

---

## 4. Zod Validation Schema

All raw AI output is validated server-side AND client-side using `extractionOutputSchema` (`client/src/lib/ai/extractionSchema.ts`) before it is ever used:

- `label`: trimmed string ≤ 80 chars, or `null`
- `provider`: enum of 7 supported `PROVIDER_IDS`, or `null`
- `model`: string ≤ 120 chars, or `null`
- `requestsPerMonth`: finite integer `0` to `1,000,000,000`, or `null`
- `avgInputTokens`: finite integer `0` to `10,000,000`, or `null`
- `avgOutputTokens`: finite integer `0` to `10,000,000`, or `null`
- `taskType`: enum of 6 `TASK_TYPES`, or `null`
- `qualityRequirement`: enum of 3 `QUALITY_REQUIREMENTS`, or `null`
- `repeatedPrefixPct` / `batchablePct`: finite number `0–100`, or `null`
- `inferredFields`: array of valid field keys
- `workloads`: array length `1–10`

---

## 5. Prompt Design Reasoning

- **Deterministic separation of concerns:** The LLM is only responsible for natural-language parsing. It never computes pricing, discounts, or recommendations.
- **Anti-hallucination guardrails:** Requiring `null` for unknown fields + explicit `inferredFields` tracking ensures users always see amber `"AI-inferred"` badges in the UI and can correct estimates before clicking confirm.
- **Dynamic model catalog injection:** The prompt injects verified `modelId`s directly from `src/data/modelPricing.ts` so there is a single source of truth.
- **`temperature: 0` + `response_format: { type: "json_object" }`:** Maximizes structural determinism across OpenAI-compatible providers.

---

## 6. Error-Handling Strategy

| Failure Mode | HTTP Status | User Experience |
| --- | --- | --- |
| Description too short or > 4,000 chars | `400` | Inline validation message; description preserved. |
| Missing/placeholder `LLM_API_KEY` | `503` | Clear message; description preserved; manual entry remains active. |
| Rate limit exceeded (10 req/min/client) | `429` | Retry-After header; manual entry remains active. |
| Daily $5.00 LLM spend cap reached | `429` | Clear cap message; manual entry remains active. |
| Upstream timeout (> 25s) | `504` | Budget reservation released; description preserved. |
| Malformed JSON or Zod schema failure | `502` | Rejected before touching form state; description preserved. |

---

## 7. Example Input & Output

**Input:**
> "We use GPT models for our customer support chatbot. We handle approximately 40,000 chats per month with long system prompts. We also run a nightly job to categorize 200,000 support tickets."

**Expected Valid Structured Output:**
```json
{
  "workloads": [
    {
      "label": "Customer Support Chatbot",
      "provider": "openai",
      "model": null,
      "requestsPerMonth": 40000,
      "avgInputTokens": null,
      "avgOutputTokens": null,
      "taskType": "chat",
      "qualityRequirement": null,
      "repeatedPrefixPct": null,
      "batchablePct": 0,
      "inferredFields": ["taskType", "batchablePct"],
      "confidenceNotes": "Exact GPT model, token counts, and repeated prefix % were not specified."
    },
    {
      "label": "Nightly Ticket Categorization",
      "provider": "openai",
      "model": null,
      "requestsPerMonth": 200000,
      "avgInputTokens": null,
      "avgOutputTokens": null,
      "taskType": "classification-extraction",
      "qualityRequirement": null,
      "repeatedPrefixPct": null,
      "batchablePct": 100,
      "inferredFields": ["taskType", "batchablePct"],
      "confidenceNotes": "Nightly schedule implies 24h batch eligibility."
    }
  ],
  "warnings": [
    "Token counts and exact model identifiers were not specified and are left null for user review."
  ]
}
```

---

## 8. Improvements Made During Day 2 Development

1. Added `extractJsonString()` to safely strip accidental markdown code fences before `JSON.parse`.
2. Added `convertExtractedToWorkloads()` so `null` fields become clearly highlighted editable defaults with `inferredFields` badges instead of silently pretending the user typed them.
3. Wired atomic `reserveDailyBudget()` before `await fetch(...)` so concurrent requests cannot race past the daily $5 spending cap.
4. Added `normalizeRawExtractionPayload()` (`client/src/lib/ai/extractionSchema.ts`) to normalize harmless LLM key drift (`"provider"` → `"providerId"`, `"model"` → `"modelId"` inside `inferredFields`, and `null` for optional `confidenceNotes`/`warnings`) before strict Zod validation, while reporting exact failing field paths on schema rejection.
5. Added Google Gemini OpenAI-compatible endpoint handling in `route.ts`: auto-appends `/openai` to `https://generativelanguage.googleapis.com/v1beta`, sets `reasoning_effort: "none"` for Gemini `2.5` models, raised request timeout to `45s`, and added specific error messages for placeholder keys, `401`/`403`, `404`, and `503` high demand.
