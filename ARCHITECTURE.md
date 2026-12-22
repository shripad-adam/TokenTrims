# TokenTrims — Architecture Overview

**Milestone:** Day 2 — AI Integration and Complete Cost Optimization Engine  
**Last Updated:** 2026-12-22

---

## 1. System Architecture

```mermaid
flowchart TD
    User["User (/analyze)"] --> AI["AIExtractorPanel (Plain English)"]
    AI -->|"POST /api/extract"| Route["Next.js Server Route Handler"]
    Route --> Sec["Security Layer: Length Cap + Rate Limit + Atomic $5/day Cap"]
    Sec --> LLM["Configurable OpenAI-Compatible LLM API"]
    LLM -->|"Raw JSON"| Zod["Zod Validation (extractionOutputSchema)"]
    Zod -->|"Validated Nullable Workloads"| Review["Editable Workload Cards (AI-inferred badges)"]
    User -->|"Manual Entry"| Review
    Review -->|"User Clicks Confirm"| Engine["Deterministic TypeScript Cost Engine"]
    Pricing["src/data/modelPricing.ts (24 verified models, 7 providers)"] --> Engine
    Engine --> Results["OptimizationResults (KPIs + Recharts + Alternatives)"]
    Review --> LS["Browser LocalStorage Draft"]
    Results -.-> FB["Firebase Firestore (Planned Report Persistence)"]
```

---

## 2. Key Modules (Client Workspace)

| Path | Responsibility |
| --- | --- |
| `client/src/data/modelPricing.ts` | Centralized verified pricing database (7 providers, 24 models). Strictly decoupled from calculation logic. |
| `client/src/constants/modelCatalog.ts` | Adapter mapping `MODEL_PRICING` to UI dropdowns + legacy Day 1 placeholder ID migration. |
| `client/src/lib/cost-engine/` | Pure deterministic TypeScript engine: `calculateCurrentCost`, `calculateModelDowngrade`, `calculateCachingSavings`, `calculateBatchSavings`, `calculateRoutingSavings`, `calculateCommittedCapacity`, `calculateOptimizedCost`. |
| `client/src/lib/ai/prompts.ts` | System prompt and user prompt template enforcing `null` unknown values and zero math. |
| `client/src/lib/ai/extractionSchema.ts` | Zod validation schemas for API request and structured LLM output + `convertExtractedToWorkloads()`. |
| `client/src/lib/ai/security.ts` | Max input length, per-IP rate limiter, atomic daily `$5.00` spend cap reservation/settlement, fence stripping. |
| `client/src/app/api/extract/route.ts` | Server-side API route keeping `LLM_API_KEY` private, with 25s timeout and safe error handling. |
| `client/src/components/workload/AIExtractorPanel.tsx` | Plain-English textarea, example button, extraction button, error fallback preserving description. |
| `client/src/components/workload/WorkloadCard.tsx` | Editable workload form card with inline Zod errors and amber `AI-inferred` badges. |
| `client/src/components/results/OptimizationResults.tsx` | KPI cards, Recharts sequential waterfall & lever charts, live routing/committed controls, top 3 alternatives table, disclosures. |
| `client/src/lib/firebase.ts` & `firestore.ts` | Firebase Web SDK singleton and typed Firestore collection accessors (no auth required for analysis). |

---

## 3. Sequential Anti-Double-Counting Pipeline

Every workload flows strictly through 6 sequential stages:

1. **Baseline expenditure:** Standard list-price input + output cost.
2. **Model downgrade:** Switches to cheapest verified model meeting task-specific quality tier (`must-stay-frontier`, `good-enough-is-fine`, or `cheapest-that-works`).
3. **Prompt caching:** Applies actual provider cache-read / cache-write rates to remaining repeated input prefix tokens (default 85% hit rate).
4. **Batch processing:** Moves eligible 24-hour async traffic slice to official batch pricing. Stacks with caching only when explicitly supported (e.g., Anthropic, Google Gemini); otherwise enforces mutual exclusivity.
5. **Smart model routing:** Splits remaining **immediate (non-batch)** requests between a smaller lower-tier model and the active model (configurable; default 70% simple / 30% complex).
6. **Committed capacity:** Hypothetical assignment assumption (`× 0.80`, saving 20% of remaining spend). Clearly labeled as non-verified assumption.

**Invariant:**
```
monthlySavings = currentMonthlyCost - optimizedMonthlyCost === sum(stageIncrementalSavings)
annualSavings  = monthlySavings * 12
```

---

## 4. Security & Cost Protection

- **API keys server-side only:** `LLM_API_KEY` is read exclusively in `route.ts` and never exposed to client bundles.
- **Input validation:** Max 4,000 characters, min 10 characters, strict Zod validation.
- **Rate limiting:** 10 extraction requests per minute per client identifier.
- **Daily spend cap ($5.00/day):** Synchronous atomic budget reservation before every upstream `fetch` prevents concurrent requests from exceeding `$5.00`. Reservations are released on failure/timeout and settled with conservative token-based cost on success.
- **Graceful failure:** Any error preserves the user's description and existing form data; manual entry works 100% independently without an LLM API key.
- **No secrets in Git:** `.env.local` and `server/.env` are gitignored; `.env.example` holds clean placeholders only.

---

## 5. Firebase Integration

TokenTrims retains its Day 1 Firebase Web SDK setup (`client/src/lib/firebase.ts` and `client/src/lib/firestore.ts`) targeting Firestore collections `optimizationReports` and `leads`. No authentication is required to run workload analysis or view optimization results.
