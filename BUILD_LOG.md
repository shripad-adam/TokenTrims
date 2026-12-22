# TokenTrims — Build Log

## Day 1 — 2026-12-21

**Hours worked:** 3 Hours

**Shipped today:**
- Initialized local Git repository on `main` and connected it to `https://github.com/shripad-adam/TokenTrims.git` after confirming the remote was empty.
- Scaffolded Next.js `16.5.3` (App Router, TypeScript, Tailwind CSS `4.3.3`, ESLint) and installed `lucide-react`, `firebase`, `zod`, `recharts`, `clsx`, `tailwind-merge`, `class-variance-authority`, and Radix UI primitives (`dialog`, `label`, `select`, `separator`, `slot`).
- Built TokenTrims branding and responsive Landing Page (`/`) with `Navbar`, `Hero` (with clearly labeled illustrative UI preview), `ProblemSection`, `HowItWorks`, `FeaturesSection` (marked as planned previews), `CTASection`, and `Footer`.
- Built multi-workload input workspace (`/analyze`) supporting Add/Remove/Reset with confirmation dialog, 7 AI providers (`OpenAI`, `Anthropic`, `Google Gemini`, `Mistral`, `DeepSeek`, `Groq`, `Together AI`), replaceable placeholder model catalog with no invented pricing, all task types and quality requirements, real-time Zod validation (non-negative integers and `0–100%` bounds), loading skeleton, empty state, and hydration-safe LocalStorage persistence.
- Configured Firebase Web SDK singleton and typed Firestore collection architecture in `client/src/lib/firebase.ts` and `client/src/lib/firestore.ts`, plus `.env.example` templates and `.gitignore` protection for real env files.
- Reorganized repository into separate `client/` (Next.js frontend) and `server/` (Express + TypeScript API foundation with `GET /api/health`, Zod-validated env, CORS, and error handling) with root convenience scripts.
- Moved local Firebase credentials out of `.env.example` into gitignored `client/.env.local` and restored clean placeholder templates.
- Added Day 1 documentation (`README.md`, `ARCHITECTURE.md`, `BUILD_LOG.md`).

**Learned:**
- Next.js `16.5.3` enables `cacheComponents` and `partialPrefetching` by default and pairs cleanly with Tailwind CSS v4 via `@tailwindcss/turbopack`.
- `lucide-react` `1.94.0` removed brand icons such as `Github`; replaced with a crisp inline `GitHubIcon` SVG component.
- React 19's ESLint rule `react-hooks/set-state-in-effect` encourages external store subscriptions (`useSyncExternalStore`) for browser `localStorage` instead of calling `setState` inside `useEffect`, which also eliminated hydration mismatches and prevented premature overwrites before loading.
- Firebase `13.5.1` declares Node `>=24.12.0` in its engine metadata (installed alongside local Node `v22.16.0`), and `eslint-config-next@16.5.3` emits peer warnings against `eslint@10`.

**Stuck on:**
- `create-next-app` initially rejected a temporary folder name starting with an underscore (`_scaffold`) due to npm naming restrictions; resolved by scaffolding into `tokentrims` and moving the files to the repository root.
- PowerShell 5.1 does not accept `&&` chaining; used `;` with explicit `$?` checks where needed.

**Tomorrow:** AI workload extraction and form improvements.

---

## Day 2 — 2026-12-22

**Hours worked:** 4 Hours

**Shipped today:**
- Replaced Day 1 placeholder model catalog with a centralized, verified pricing database (`client/src/data/modelPricing.ts`) covering 7 providers (`OpenAI`, `Anthropic`, `Google Gemini`, `Mistral`, `DeepSeek`, `Groq`, `Together AI`) and 24 models with official input/output/cache/batch rates, `null` for unpublished values, official URLs, and verification date `2026-12-22`.
- Built the complete modular deterministic cost calculation engine under `client/src/lib/cost-engine/`:
  - `calculateCurrentCost.ts` (baseline input/output/total cost & token totals)
  - `calculateModelDowngrade.ts` (task-specific quality tiers, top 3 eligible alternatives with trade-off explanations)
  - `calculateCachingSavings.ts` (actual provider cache read/write rates, hit-rate assumption disclosure)
  - `calculateBatchSavings.ts` (official 24h Batch API rates, stacking vs. mutual exclusivity enforcement)
  - `calculateRoutingSavings.ts` (configurable simple/complex split strictly on remaining immediate non-batch traffic)
  - `calculateCommittedCapacity.ts` (hypothetical flat 20% assignment assumption `× 0.80`)
  - `calculateOptimizedCost.ts` (sequential anti-double-counting pipeline returning `annualSavings = monthlySavings × 12`)
- Implemented server-side plain-English AI workload extraction at `POST /api/extract` (`client/src/app/api/extract/route.ts`) with configurable OpenAI-compatible provider env vars (`LLM_API_KEY`, `LLM_MODEL`, `LLM_API_BASE_URL`), 25-second timeout via `AbortController`, strict Zod validation (`client/src/lib/ai/extractionSchema.ts`), `null` unknown values, and `inferredFields` tracking.
- Added server-side security protections (`client/src/lib/ai/security.ts`): 4,000-character max input cap, per-client sliding-window rate limit (10 req/min), and atomic `$5.00/day` LLM API spending cap reservation to guard against concurrent budget overshoot.
- Integrated full end-to-end UI on `/analyze`: `AIExtractorPanel` (with example filler and graceful manual fallback), amber `"AI-inferred"` badges on `WorkloadCard` and `ProviderSelect`, confirmation gate before running calculations, and `OptimizationResults` with **Recharts** bar charts (sequential spend reduction + incremental savings by lever), live routing split slider, committed capacity toggle, per-workload stage tables, top 3 model alternatives, and disclosures.
- Added Vitest test suites (`costEngine.test.ts` and `extraction.test.ts`) covering 15 automated tests across math, edge cases, schema validation, rate limiting, and atomic budget cap behavior.
- Added Day 2 documentation: `PROMPTS.md`, `MODEL_TIERS.md`, `PRICING_SOURCES.md`, `TESTS.md`, and updated `README.md`, `ARCHITECTURE.md`, and `BUILD_LOG.md`.

**Learned:**
- Enforcing mutual exclusivity between Batch API and prompt caching when provider stacking isn't documented prevents inflating projected savings.
- Running synchronous budget reservation before `await fetch(...)` in Node.js guarantees concurrent requests cannot race past the daily `$5.00` cap.
- `vitest@5` requires `@types/node@^22`, whereas the Next.js client workspace pins `@types/node@^20`; using `vitest@3` keeps peer dependencies clean.

**Stuck on:**
- Groq lists Meta Llama models under Enterprise/Contact Sales without public per-token rates; used Groq's published self-serve `openai/gpt-oss-120b` and `openai/gpt-oss-20b` rates instead and documented it transparently.
- `gemini-4-hydrogen` output token rate was not independently verified in official search output; stored as `null` and excluded from downgrade totals rather than guessing.

**Tomorrow:** Persist saved optimization reports to Firestore, add shareable report links, and expand end-to-end browser verification.
