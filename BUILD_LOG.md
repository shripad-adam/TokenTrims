# TokenTrims — Build Log

## Day 1 — 2026-12-21

**Hours worked:** To be filled in by developer (Day 1 foundation completed in this session).

**Shipped today:**
- Initialized local Git repository on `main` and connected it to `https://github.com/shripad-adam/TokenTrims.git` after confirming the remote was empty.
- Scaffolded Next.js `16.5.3` (App Router, TypeScript, Tailwind CSS `4.3.3`, ESLint) and installed `lucide-react`, `firebase`, `zod`, `recharts`, `clsx`, `tailwind-merge`, `class-variance-authority`, and Radix UI primitives (`dialog`, `label`, `select`, `separator`, `slot`).
- Built TokenTrims branding and responsive Landing Page (`/`) with `Navbar`, `Hero` (with clearly labeled illustrative UI preview), `ProblemSection`, `HowItWorks`, `FeaturesSection` (marked as planned previews), `CTASection`, and `Footer`.
- Built multi-workload input workspace (`/analyze`) supporting Add/Remove/Reset with confirmation dialog, 7 AI providers (`OpenAI`, `Anthropic`, `Google Gemini`, `Mistral`, `DeepSeek`, `Groq`, `Together AI`), replaceable placeholder model catalog with no invented pricing, all task types and quality requirements, real-time Zod validation (non-negative integers and `0–100%` bounds), loading skeleton, empty state, and hydration-safe LocalStorage persistence.
- Configured Firebase Web SDK singleton and typed Firestore collection architecture in `src/lib/firebase.ts` and `src/lib/firestore.ts`, plus `.env.example` and `.gitignore` protection for `.env.local`.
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
