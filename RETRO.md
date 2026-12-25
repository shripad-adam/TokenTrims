# TokenTrims — Engineering Retrospective (`RETRO.md`)

> Written from actual TokenTrims development history across Days 1–5 (`2026-12-21` to `2026-12-25`). No events or metrics have been fabricated.

---

## 1. Hardest Technical Bug

The hardest bug hit during live integration on `2026-12-24` was a chain of three interconnected failures affecting `/report/[publicId]` and `/api/extract` under Next.js `16.5.3` with Turbopack and `cacheComponents` enabled.

First, opening `/results` crashed immediately in the browser with `Runtime TypeError: Unknown encoding: base64url`. Because `saveReport.ts` imported `node:crypto` and was also imported by the client component `ResultsClientView.tsx`, Turbopack bundled a browser polyfill that did not implement Node's `base64url` encoding. Fixing that required replacing `node:crypto` with Web Crypto (`globalThis.crypto.getRandomValues`) and a deterministic pure-JavaScript 32-char hex digest so the same helper runs identically in browsers and Node.js.

Second, `/report/[publicId]` failed prerendering with `Blocking Route: Next.js encountered the unstable value Date.now() while prerendering`. Wrapping the dynamic loader in `<Suspense>` alone was not enough; Next.js 16 required calling `await connection()` from `next/server` inside the loader and deferring `Date.now()` inside `getReportByPublicId()`.

Third, even after prerendering succeeded, public report lookups returned `Report Unavailable` (`permission-denied`). Firestore Security Rules are not filters: a rule checking `resource.data.isPublic == true` rejects any query that does not explicitly include `where("isPublic", "==", true)`. Adding that filter alongside `limit(1)` and exposing the exact Firestore error code finally resolved end-to-end public report loading.

---

## 2. Decision Reversed and Why

On Day 1, the repository was split into two workspaces: `client/` (Next.js App Router) and `server/` (Express + TypeScript with `GET /api/health`), intending to build all API routes inside Express and deploy two separate services.

During Day 2 and Day 3, that decision was reversed for the MVP: all active endpoints (`/api/extract`, `/api/reports`, `/api/reports/[publicId]`, `/api/send-report`) were implemented directly inside Next.js App Router route handlers under `client/src/app/api/`. Keeping the frontend and backend-for-frontend APIs together eliminated cross-origin (CORS) friction, simplified server-side secret handling on Vercel, and allowed a single free-tier deployment at `https://token-trims.vercel.app/`.

However, serverless deployment surfaced a second trade-off: process-local `Map` state for rate limiting and the daily `$5.00` LLM spend cap does not persist across cold starts or concurrent Vercel instances. Rather than migrating back to Express prematurely, the final readiness pass replaced process-local maps with a pluggable `SharedSecurityStore` backed by Upstash Redis REST Lua scripts in production (failing closed with HTTP `503` when unconfigured). The standalone `server/` workspace remains documented as an optional health-check foundation rather than pretending it is the active production API.

---

## 3. How the AI Intake Prompt Evolved (With a Real Failing Example)

The first version of `EXTRACTION_SYSTEM_PROMPT` asked the LLM for strict JSON matching `extractionOutputSchema`, with `temperature: 0` and `response_format: { type: "json_object" }`. Unknown values were required to be `null`, and the prompt dynamically injected verified model IDs from `modelPricing.ts`.

During live testing with Google Gemini (`gemini-flash-lite-latest`), this real prompt failed with `SCHEMA_VALIDATION_FAILED`:

> *"We use GPT-4.1 for a customer support chatbot handling 50,000 requests monthly, averaging 1,500 input and 500 output tokens per request. We want to reduce API costs using cheaper models, prompt caching, and smart model routing without compromising response quality."*

Two real schema-drift issues caused valid LLM responses to be rejected:
1. The JSON output keys were named `"provider"` and `"model"`, whereas `INFERRED_FIELD_KEYS` expected `"providerId"` and `"modelId"`. LLMs routinely placed `"provider"` / `"model"` inside `inferredFields`, failing `z.enum(...)`.
2. Optional metadata fields (`confidenceNotes`, `warnings`) were returned as `null`, which failed Zod `.optional()` because `.optional()` only permits `undefined`.

To fix this without weakening real validation (bad enums, negative counts, or percentages above `100%` still reject), I added `normalizeRawExtractionPayload()` before `safeParse()`, mapped `"provider"` → `"providerId"` and `"model"` → `"modelId"`, stripped `null` optional metadata, and surfaced exact failing field paths in the error message. I also added automatic `/openai` suffix handling for Gemini's OpenAI-compatible base URL and switched from deprecated/overloaded models (`gemini-2.5-flash` returning `404`, `gemini-helium` returning `503`) to `gemini-flash-lite-latest`.

---

## 4. AI Tools Used, What Was Trusted, and an Actual AI Mistake Caught

I used AI coding assistance throughout TokenTrims for scaffolding UI components, drafting TypeScript modules, generating Vitest test suites, and diagnosing Next.js 16 build errors. I trusted the assistant most for repetitive boilerplate (Radix UI wrappers, Recharts configuration, Zod schemas, and documentation structure) after verifying with `tsc`, `eslint`, and `vitest`.

Two concrete AI mistakes were caught and corrected during verification:
1. **Hardcoded/incomplete assumptions about live integrations:** Early implementation used an in-memory `Map` for the `$5.00/day` LLM spend cap and rate limiters while claiming production protection against concurrent requests. While synchronous locking works inside a single Node.js event loop, it silently breaks across independent Vercel serverless instances. Reviewing that carefully led to building `SharedSecurityStore` (`client/src/lib/security/sharedStore.ts`) with atomic Upstash Redis Lua scripts and strict fail-closed behavior in production.
2. **Stale model pricing & endpoint assumptions:** Initial generated documentation and `.env.example` defaulted to OpenAI `gpt-4o-mini` and left `gemini-4-hydrogen` output pricing as `null` alongside older Anthropic `5-5` IDs. Live testing also caught that Google Gemini's OpenAI-compatible endpoint requires `/v1beta/openai/chat/completions`, not `/v1beta/chat/completions`. Revalidating directly against live API calls and official pricing pages corrected those errors.

---

## 5. Honest Self-Ratings and Reasoning

- **Cost Optimization Engine (9/10):** Deterministic TypeScript with zero LLM math, clean sequential anti-double-counting pipeline, explicit provider stacking rules (Anthropic/Gemini vs mutual exclusivity), and thorough unit tests proving `annualSavings === monthlySavings * 12`.
- **AI Extraction Integration (8/10):** Strong schema normalization, `null` unknown handling, amber `AI-inferred` UI badges, manual fallback, and verified live Gemini latency (~1.3–1.9s).
- **Security & Production Readiness (8/10):** Now backed by shared atomic Upstash Redis Lua scripts failing closed in production, sanitized HTML email templates, zero exposed secrets, and zero high/critical production dependency vulnerabilities. Full score waits until Upstash Redis env vars are confirmed live on Vercel.
- **UI/UX & Documentation (8/10):** Clean SaaS design, responsive charts, stale Day 1 landing copy removed, and comprehensive engineering docs.
- **Customer Validation & Launch Polish (4/10):** The biggest honest gap is that live customer interviews (`CUSTOMER_CONVERSATIONS.md`) and a recorded demo video are still pending. I prioritized working, verified code over fabricating qualitative evidence.
