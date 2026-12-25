# TokenTrims — Architecture Overview (`ARCHITECTURE.md`)

**Milestone:** Day 3 — Dashboard, Report Management, Email Integration and Quality Assurance  
**Last Updated:** 2026-12-23

---

## 1. End-to-End Architecture

```mermaid
flowchart TD
    User["User"] --> Analyze["/analyze (AI Extract + Manual Form)"]
    Analyze -->|"POST /api/extract"| ExtractAPI["AI Extraction API (Rate Limit + Atomic $5/day Cap)"]
    ExtractAPI --> LLM["Configurable OpenAI-Compatible LLM"]
    LLM -->|"Strict JSON + Zod"| Analyze
    Analyze -->|"Confirm Workloads"| Engine["Deterministic TypeScript Cost Engine"]
    Pricing["src/data/modelPricing.ts (24 verified models, 7 providers)"] --> Engine
    Engine --> Results["/results Dashboard (Recharts + Tables)"]
    Results -->|"POST /api/reports"| SaveAPI["Save Report API (Server Recomputation + Dedup)"]
    SaveAPI --> Firestore["Firebase Firestore (reports collection)"]
    ShareUser["Shared Viewer"] -->|"GET /report/[publicId]"| PublicPage["Public Report Page (isPublic + TTL Check)"]
    PublicPage --> Firestore
    Results -->|"POST /api/send-report"| EmailAPI["Email Report API (Zod + Rate Limit + Dedup)"]
    EmailAPI --> Resend["Resend Email Delivery (HTML + Plain Text)"]
```

---

## 2. Core Subsystems

- **Frontend (`client/src/app/`, `client/src/components/`):** Next.js `16.5.3` App Router, React `19.3.1`, TypeScript, Tailwind CSS `4.3.3`, Radix UI / shadcn-style primitives, and Recharts `3.11.3`.
- **Pricing Database (`client/src/data/modelPricing.ts`):** 7 providers, 24 models verified `2026-12-22`, strictly separated from calculation logic.
- **Cost Engine (`client/src/lib/cost-engine/`):** Sequential 6-stage anti-double-counting pipeline (Baseline → Model Downgrade → Prompt Caching → Batch Processing → Smart Routing → Hypothetical 20% Committed Capacity).
- **AI Extraction (`client/src/app/api/extract/route.ts`, `client/src/lib/ai/`):** Server-side OpenAI-compatible parsing with Zod validation, `null` unknowns, `inferredFields` badges, 25s timeout, rate limit, and atomic `$5.00/day` budget reservation.
- **Firebase Report Storage (`client/src/lib/firestore/`, `firestore.rules`):** Typed CRUD helpers (`saveReport`, `getReportByPublicId`, `updateReport`), SHA-256 deduplication, unpredictable 24-char `publicId`, 90-day TTL, and strict Firestore Security Rules.
- **Public Report Sharing (`/report/[publicId]`, `GET /api/reports/[publicId]`):** Server-rendered public view checking `isPublic === true` and `expiresAt > now`, stripping internal `reportId` and `originalWorkloads`.
- **Email Delivery (`/api/send-report`, `client/src/lib/email/`):** Resend integration with HTML & plain-text templates, CR/LF header sanitization, HTML escaping, Zod validation, persistent rate limiting (`5 req/10 min/IP`), and atomic duplicate suppression (5 min).
- **Persistent Shared Security Store (`client/src/lib/security/sharedStore.ts`):** Upstash Redis REST API with atomic Lua scripts in production (failing closed HTTP `503` when unconfigured) so the `$5.00/day` LLM spend cap, rate limits, and email duplicate locks hold across concurrent Vercel serverless instances.
- **CI/CD (`.github/workflows/ci.yml`):** Automated GitHub Actions pipeline running ESLint, TypeScript checks, Vitest, and production builds (`client` + `server`) on every push and PR to `main`.

---

## 3. Scaling to 10,000 Reports / Day

At **10,000 reports/day** (~0.12 reports/sec average, ~5–10/sec peak):
- **Stateless compute:** Next.js App Router API routes on Vercel scale horizontally automatically; deterministic cost calculations take `< 2 ms` CPU with zero LLM cost.
- **Shared state:** Upstash Redis handles `~30K–50K` atomic Lua ops/day (sub-millisecond Redis CPU, far inside standard tiers).
- **Firestore storage:** `10K` writes/day (`~300K/month`, ~2–3 KB each ≈ `0.9 GB/month` before 90-day TTL cleanup). Enable Firestore TTL policy on `expiresAt` (timestamp field) and add HTTP CDN caching (`Cache-Control: public, max-age=60, stale-while-revalidate=300`) on `GET /api/reports/[publicId]`.
- **AI extraction cost control:** Keep `gemini-flash-lite-latest` (~1.3–1.9s latency) with the atomic `$5/day` cap (raise explicitly for higher traffic tiers or move to per-user API quotas).
- **Async email & queues:** For bursty spikes, enqueue Resend sends through QStash/Cloud Tasks instead of awaiting inside the request cycle.

---

## 4. Data & Security Boundaries

See [`SECURITY.md`](./SECURITY.md) and [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md) for complete security guarantees and endpoint contracts.
