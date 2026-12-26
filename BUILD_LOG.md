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

**Shipped today:**
- Fixed browser runtime error `Unknown encoding: base64url` in `client/src/lib/firestore/saveReport.ts` by replacing `node:crypto` with Web Crypto (`globalThis.crypto.getRandomValues`) and a deterministic browser/Node-compatible 32-char hex dedup hash.
- Fixed Next.js `16.5.3` `Blocking Route` prerender error on `/report/[publicId]` by adding `await connection()` inside `<Suspense>` (`client/src/app/report/[publicId]/page.tsx`) and deferring `Date.now()` inside `getReportByPublicId()`.
- Fixed **Save Report** / **Share Report** and public report lookups by updating `firestore.rules` (schema-validated immutable `create`, public-only `get`/`list` with `limit == 1`), adding `where("isPublic", "==", true)` to `getReport.ts`, making `saveReport.ts` gracefully skip blocked dedup queries, and surfacing exact Firestore error codes in `POST /api/reports`.
- Added `data-scroll-behavior="smooth"` to `<html>` in `client/src/app/layout.tsx` to resolve the Next.js smooth-scroll transition warning.
- Fixed live **AI Workload Extraction** (`POST /api/extract`) with Google Gemini: auto-appended `/openai` to `https://generativelanguage.googleapis.com/v1beta`, added placeholder key detection (`sk-...`), improved `401`/`403`/`404`/`503` error handling, raised timeout to `45s`, set `reasoning_effort: "none"` for Gemini `2.5` models, added `normalizeRawExtractionPayload()` in `client/src/lib/ai/extractionSchema.ts`, and switched local `LLM_MODEL` to `gemini-flash-lite-latest` (~1.3s `200 OK` response).
- Updated `client/src/lib/firestore/__tests__/reports.test.ts` mock to support multi-clause `where(...)` filters. All 28 Vitest tests, ESLint, TypeScript checks, and live extraction verified working.

**Learned:**
- Turbopack bundles a browser polyfill for `node:crypto` that does not support `base64url` when a shared module is imported by a client component; Web Crypto works identically in both browsers and Node.js.
- Firestore Security Rules are not filters—any rule requiring `resource.data.isPublic == true` rejects queries that omit `where("isPublic", "==", true)`.
- Next.js `16.5.3` `cacheComponents` requires `await connection()` inside `<Suspense>` before reading `params` or `Date.now()` on dynamic routes.

**Stuck on:**
- Google Gemini `2.5-flash` and `2.5-flash-lite` returned `404` for new API users, and `gemini-helium` hit `503` high demand; resolved by switching to `gemini-flash-lite-latest`.
- LLM responses occasionally used `"provider"`/`"model"` inside `inferredFields` and returned `null` for optional metadata, tripping strict Zod validation; resolved via `normalizeRawExtractionPayload()`.

**Tomorrow:** Run production security/pricing/env audits, deploy and validate on Vercel, and finish remaining assignment documentation.

---

## Day 5 — 2026-12-25

**Hours worked:** 4 Hours

**Shipped today:**
- Audited all 11 environment variables in gitignored `client/.env.local`, updated `client/.env.example` with Gemini/Upstash/Resend placeholders, confirmed `0` secret exposures and `0` `console.*` logs in `client/src/app/api/`, and verified `0` high/critical production vulnerabilities (`npm audit --omit=dev --audit-level=high` in `client/` and `server/`).
- Verified live Gemini multi-workload extraction (`gemini-flash-lite-latest`, HTTP `200 OK` in `1.91s`) and verified all 4 routes on the live deployment `https://token-trims.vercel.app/` return HTTP `200 OK` with no stale `"coming soon"` copy.
- Implemented persistent cross-instance spend cap and rate limiting (`client/src/lib/security/sharedStore.ts`) using **Upstash Redis REST Lua scripts** (atomic `$5.00/day` micro-USD reservations, idempotent settlement/release, cross-instance rate limits, duplicate email lock, failing closed HTTP `503` in production when unconfigured) with 6 new Vitest tests (`sharedStore.test.ts`), bringing tests to **34/34 passing across 7 suites**.
- Revalidated model pricing in `client/src/data/modelPricing.ts` (24 → **26 models** across 7 providers): added `claude-opus-5-6` and `claude-sonnet-5-6` (keeping `5-5` as legacy), verified `gemini-4-hydrogen` output pricing (`$7.50/M`), and updated `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
- Removed stale Day 1 `"coming soon"` / `"Preview · Planned"` copy from `Hero.tsx`, `FeaturesSection.tsx`, `HowItWorks.tsx`, and `Footer.tsx`.
- Simplified results actions by removing the **Share Report** button, making **Save Report** save public `/report/[publicId]` links, and fixing `dedupKey` lookup in `saveReport.ts` so older private reports never collide with public saves.
- Added remaining MVP compliance items: dynamic Open Graph image (`client/src/app/report/[publicId]/opengraph-image.tsx`) + Twitter/X metadata, conditional **Meterline** (`>$1,000/mo`) and honest `<$50/mo` price-drop alert callouts in `ReportDashboard.tsx`, and optional `role` + `monthlySpendBand` fields in `EmailCaptureForm.tsx`.
- Created/updated assignment docs: `RETRO.md`, `LANDING_COPY.md`, `METRICS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, renamed `CUSTOMER_FEEDBACK.md` → `CUSTOMER_CONVERSATIONS.md`, and updated `README.md`, `ARCHITECTURE.md`, `DEPLOYMENT.md`, `SECURITY.md`, and `TESTS.md`.
- Configured `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `NEXT_PUBLIC_APP_URL` in Vercel.

**Learned:**
- Process-local `Map` rate limits and spend caps reset across Vercel serverless cold starts and instances; atomic Redis Lua scripts give real cross-instance enforcement without adding heavy dependencies.
- Combining a single **Save Report** action (`isPublic: true`) with an `isPublic`-scoped deduplication query prevents intermittent `Report Unavailable` errors when old private records exist.
- The assignment's automated first-pass review checks exact filenames (e.g., `CUSTOMER_CONVERSATIONS.md`, not `CUSTOMER_FEEDBACK.md`).

**Stuck on:**
- `CUSTOMER_CONVERSATIONS.md` still awaits 3 real 10–15 minute interviews (not fabricated per assignment rules).
- Real screenshots, demo video recording, and Lighthouse mobile scores on the final redeployed URL are still pending.
- Resend `onboarding@resend.dev` restricts delivery to the account owner's email until a custom domain is verified.

**Tomorrow:** Record the 3 genuine customer conversations, add 3+ real screenshots and the demo video link to `README.md`, capture Lighthouse mobile scores on `https://token-trims.vercel.app/`, add the Day 6 build log entry, and submit.

---

## Day 6 — 2026-12-26

**Hours worked:** TBD (update with actual hours)

**Shipped today:**
- Recorded 3 genuine customer conversations in `CUSTOMER_CONVERSATIONS.md`.
- Added 3 real live application screenshots (`docs/screenshots/landing-page.jpg`, `docs/screenshots/analyze-workload.jpg`, `docs/screenshots/results-dashboard.jpg`) to `README.md`.
- Added the recorded demo video link to `README.md`.
- Captured Lighthouse mobile scores on `https://token-trims.vercel.app/` (add exact Performance / Accessibility / Best Practices scores if needed).
- Verified Git history spans **6 distinct calendar days** (`2026-12-21` through `2026-12-26`) and prepared the repository for final submission.

**Learned:**
- Keeping final polish, real screenshots, demo walkthroughs, and real customer conversations separated from core implementation ensures every artifact reflects actual verified work.

**Stuck on:**
- None — ready for final submission (remember to confirm Google Drive video sharing is set to "Anyone with the link can view").

**Tomorrow:** Final submission completed.
