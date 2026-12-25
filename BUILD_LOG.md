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

---

## Day 3 — 2026-12-23

**Hours worked:** 4 Hours

**Shipped today:**
- Built the dedicated **Results Dashboard** (`/results`) powered by the existing deterministic cost optimization engine (`ReportDashboard.tsx`, `ResultsClientView.tsx`) with header actions (`Save Report`, `Share Report`, `Copy Report Link`, `Start New Analysis`), 4 KPI summary cards, Recharts **Current vs Optimized** and **Incremental Savings by Lever** bar charts, responsive 9-column per-workload breakdown table, top-3 model alternatives comparison table with `Recommended` badges, optimization lever status breakdown, and calculation methodology disclosures.
- Implemented **Firebase Firestore Report Management** (`client/src/lib/firestore/`: `reportTypes.ts`, `saveReport.ts`, `getReport.ts`, `updateReport.ts`, `index.ts`) targeting collection `reports` with SHA-256 `dedupKey` duplicate prevention, unpredictable 24-char `publicId` generation (`~144 bits` entropy), 90-day TTL expiration, and server-side API routes (`POST /api/reports`, `GET /api/reports/[publicId]`) that recompute all costs deterministically server-side.
- Built **Public Report Sharing** (`/report/[publicId]`) enforcing `isPublic === true`, expiration checks, invalid/missing ID handling, and stripping internal `reportId` and `originalWorkloads`, with a friendly unavailable state and native clipboard `CopyReportLinkButton`.
- Added strict **`firestore.rules`** denying unrestricted listing/reading/writing, locking down `leads` and legacy `optimizationReports`, and restricting public `get` access.
- Integrated **Resend Email Capture & Delivery** (`POST /api/send-report`, `client/src/lib/email/`, `EmailCaptureForm.tsx`) with Zod validation, HTML + plain-text templates, CR/LF header sanitization, HTML escaping, per-client rate limiting (`5 req/10 min`), 5-minute duplicate suppression, and server-side cost recomputation.
- Updated `/analyze` (`WorkloadForm.tsx`) to persist confirmed analysis snapshots and link directly to `/results`, and added `Results` / `Analyze` links to `Navbar.tsx`.
- Added 13 new Vitest automated tests across `dashboard.test.ts`, `reports.test.ts`, `email.test.ts`, and `integration.test.ts` (bringing total to **28 tests across 6 suites**).
- Added **GitHub Actions CI/CD** workflow (`.github/workflows/ci.yml`) running ESLint, TypeScript checks, Vitest, and production builds (`client` + `server`) on pushes and PRs to `main`, plus status badge in `README.md`.
- Completed Day 3 engineering documentation: `API_DOCUMENTATION.md`, `DEPLOYMENT.md`, `SECURITY.md`, `CUSTOMER_FEEDBACK.md` (interview guide + 3 pending templates), and updated `TESTS.md`, `ARCHITECTURE.md`, `README.md`, and `BUILD_LOG.md`.

**Learned:**
- Rendering `ReportDashboard` with `renderToStaticMarkup` inside Vitest verifies real component output in Node without React 19/jsdom peer dependency conflicts.
- Always recomputing costs server-side inside `POST /api/reports` and `POST /api/send-report` prevents forged dollar totals even without user authentication.
- Using `useSyncExternalStore` for the `/results` confirmed snapshot keeps SSR hydration completely clean and satisfies React 19 ESLint rules.

**Stuck on:**
- Customer validation interviews have not been conducted yet; created `CUSTOMER_FEEDBACK.md` with a structured 7-question interview guide and three clearly marked pending templates rather than fabricating responses.
- Live Firestore writes and live Resend email deliveries depend on project credentials/verified sender domain configured in deployment env vars.

**Tomorrow:** Conduct the 3 genuine customer validation interviews, record real findings in `CUSTOMER_FEEDBACK.md`, and perform live end-to-end verification against deployed Vercel, Firebase, and Resend credentials.

## Day 4 — 2026-12-24

**Hours worked:** 2 Hours

**Fixed & verified:**
- Fixed browser runtime error `Unknown encoding: base64url` in `client/src/lib/firestore/saveReport.ts` by replacing `node:crypto` with Web Crypto (`globalThis.crypto.getRandomValues`) and a deterministic browser/Node-compatible 32-char hex dedup hash.
- Fixed Next.js `16.5.3` `Blocking Route` prerender error on `/report/[publicId]` by adding `await connection()` inside `<Suspense>` (`client/src/app/report/[publicId]/page.tsx`) and deferring `Date.now()` inside `getReportByPublicId()`.
- Fixed **Save Report** / **Share Report** and public report lookups by updating `firestore.rules` (schema-validated immutable `create`, public-only `get`/`list` with `limit == 1`), adding `where("isPublic", "==", true)` to `getReport.ts`, making `saveReport.ts` gracefully skip blocked dedup queries, and surfacing exact Firestore error codes in `POST /api/reports`.
- Added `data-scroll-behavior="smooth"` to `<html>` in `client/src/app/layout.tsx` to resolve the Next.js smooth-scroll transition warning.
- Fixed live **AI Workload Extraction** (`POST /api/extract`) with Google Gemini:
  - Auto-appended `/openai` when `LLM_API_BASE_URL` is `https://generativelanguage.googleapis.com/v1beta`.
  - Added placeholder key detection (`sk-...`, short keys) and clearer `401`/`403`, `404`, and `503` high-demand error messages.
  - Increased timeout from `25s` to `45s` and set `reasoning_effort: "none"` for Gemini `2.5` models.
  - Added `normalizeRawExtractionPayload()` in `client/src/lib/ai/extractionSchema.ts` to normalize LLM key drift (`provider` → `providerId`, `model` → `modelId` in `inferredFields`, and nullable `confidenceNotes`/`warnings`) before strict Zod validation, and surfaced failing field paths if validation rejects output.
  - Diagnosed deprecated/overloaded models (`gemini-2.5-flash` / `gemini-2.5-flash-lite` 404 for new users, `gemini-helium` 503 high demand) and switched local `LLM_MODEL` to `gemini-flash-lite-latest` (~1.3s `200 OK` response).
- Updated `client/src/lib/firestore/__tests__/reports.test.ts` mock to support multi-clause `where(...)` filters. All 28 Vitest tests, ESLint, TypeScript checks, and live extraction verified working.

---

### Day 5 – Production Deployment and End-to-End Validation

**Date: 2026-12-25**

**Completed today:**
- **Production environment audit:** Verified all 11 keys present in gitignored `client/.env.local` (Firebase Web SDK, Google Gemini `gemini-flash-lite-latest`, Resend with `onboarding@resend.dev`). Updated `client/.env.example` with Gemini placeholders (`gemini-flash-lite-latest`, `https://generativelanguage.googleapis.com/v1beta`) and documented `onboarding@resend.dev` restriction without overwriting any real values.
- **Security audit:** Confirmed `.gitignore` excludes `client/.env.local` and `server/.env`; confirmed `0` secret exposures (`NEXT_PUBLIC_LLM*`, `NEXT_PUBLIC_RESEND*`, API keys) and `0` `console.*` logs inside `client/src/app/api/`; ran `npm audit --omit=dev --audit-level=high` in both `client/` and `server/` (**0 vulnerabilities** in both).
- **Live Gemini validation:** Verified multi-workload extraction against `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` using `gemini-flash-lite-latest` (**HTTP 200** in **1.91s**, returned 2 structured workloads).
- **Deployment docs updated:** Updated `DEPLOYMENT.md` to reflect Gemini defaults, Resend testing sender restriction, and actual `firestore.rules` list restriction.
- **Deployment status:** `vercel` CLI is not installed in this local environment; production build verified locally (`npm run build` passed for `client` Next.js `16.5.3` Turbopack and `server` `tsc`), and exact manual Vercel dashboard deployment steps are documented in `DEPLOYMENT.md` (`Root Directory: client`, Next.js preset, add all 12 env vars including `NEXT_PUBLIC_APP_URL` set to the live Vercel URL).
- **Automated checks (2026-12-25):** `npm run lint` (0 errors, 0 warnings), `npm run typecheck` (0 errors), `npm test` (6 files, **28/28 passed**), `npm run build` (passed).

**Remaining blockers / pending tasks:**
- Live Vercel deployment via Vercel Dashboard (no CLI/auth in local environment) and setting `NEXT_PUBLIC_APP_URL` to the deployed URL.
- Manual browser verification across desktop, tablet, and mobile viewports against the deployed URL (including live Firestore persistence, public/expired links, and Resend email delivery).
- Verifying a custom sending domain in Resend to lift the `onboarding@resend.dev` recipient restriction.
- Completing the 3 genuine customer validation interviews in `CUSTOMER_FEEDBACK.md`.
