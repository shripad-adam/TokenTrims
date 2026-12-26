# TokenTrims — LLM Cost Optimizer

[![CI](https://github.com/shripad-adam/TokenTrims/actions/workflows/ci.yml/badge.svg)](https://github.com/shripad-adam/TokenTrims/actions/workflows/ci.yml)

**Live Deployment:** https://token-trims.vercel.app/  
**GitHub Repository:** https://github.com/shripad-adam/TokenTrims  
**Demo Video:** https://drive.google.com/file/d/1X9MGGgHZvHcv9rHfchdYv7azNpJxin6F/view?usp=drive_link

TokenTrims helps engineering teams and startups analyze, optimize, and share their LLM API spend using:
1. **Plain-English AI Workload Extraction** (`/analyze` → `POST /api/extract` via Google Gemini `gemini-flash-lite-latest`) with strict Zod validation, `null` unknown handling, and amber **AI-inferred** badges.
2. **Verified Multi-Provider Pricing Database** (`OpenAI`, `Anthropic`, `Google Gemini`, `Mistral`, `DeepSeek`, `Groq`, `Together AI` — **26 verified models** as of `2026-12-25`).
3. **100% Deterministic TypeScript Cost Engine** — zero LLM math, sequential 6-stage anti-double-counting pipeline (Baseline → Model Downgrade → Prompt Caching → Batch Processing → Smart Routing → optional hypothetical 20% Committed Capacity).
4. **Interactive Results Dashboard** (`/results`) — KPI summary cards, Recharts comparison & lever breakdown charts, responsive 9-column per-workload table, and top-3 eligible model alternatives.
5. **Firebase Report Storage & Public Sharing** (`/report/[publicId]`) — unpredictable 24-char `publicId`, SHA-256 deduplication, 90-day TTL, and strict Firestore rules.
6. **Resend Email Delivery** (`POST /api/send-report`) — responsive HTML + plain-text email templates, header sanitization, HTML escaping, rate limiting, and atomic duplicate suppression.
7. **Production-Safe Persistent Spend & Rate Limits** — Upstash Redis REST atomic Lua scripts (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`) enforcing the `$5.00/day` LLM spend cap, rate limits, and duplicate email locks across serverless instances (fails closed with HTTP `503` in production if unconfigured).

---

## Screenshots

### Landing Page (`/`)
![TokenTrims Landing Page](./docs/screenshots/landing-page.jpg)

### Workload Analyzer (`/analyze`)
![TokenTrims Workload Analyzer](./docs/screenshots/analyze-workload.jpg)

### Optimization Results Dashboard (`/results`)
![TokenTrims Results Dashboard](./docs/screenshots/results-dashboard.jpg)

---

## Tech Stack

- **Frontend:** Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript, Tailwind CSS `4.3.3`, Radix UI primitives, Recharts `3.11.3`
- **Production API Routes:** Next.js App Router (`client/src/app/api/`: `/api/extract`, `/api/reports`, `/api/reports/[publicId]`, `/api/send-report`)
- **Standalone `server/` Workspace:** Express + TypeScript scaffold containing only `GET /api/health` and planned route comments (kept from Day 1; **not** the active production API)
- **Database:** Firebase Firestore (`firestore.rules`)
- **Shared Spend Cap & Rate-Limit Store:** Upstash Redis REST (atomic Lua scripts, zero extra npm deps)
- **AI Extraction Provider:** Google Gemini (`gemini-flash-lite-latest` via OpenAI-compatible endpoint)
- **Email Provider:** Resend (`onboarding@resend.dev` for testing; verified custom domain required for unrestricted production delivery)
- **Testing & CI/CD:** Vitest `3.2.7` + GitHub Actions (`.github/workflows/ci.yml`)
- **Deployment:** Vercel (`Root Directory: client`)

---

## Architecture Overview

```text
Browser (/analyze, /results, /report/[publicId])
  ├── POST /api/extract ──────► Upstash Redis (Rate Limit + Atomic $5/day Cap) ──► Google Gemini API
  ├── POST /api/reports ──────► Server-side Cost Engine Recomputation ──────────► Firebase Firestore
  ├── GET  /api/reports/[id] ─► Public + TTL Validation ────────────────────────► Firebase Firestore
  └── POST /api/send-report ──► Upstash Redis (Rate Limit + Dup Lock) ──────────► Resend Email API
```

---

## Local Installation & Setup

```bash
git clone https://github.com/shripad-adam/TokenTrims.git
cd TokenTrims
npm --prefix client install
npm --prefix server install
cp client/.env.example client/.env.local
```

### Environment Variables (`client/.env.local`)

```env
# Firebase Web SDK (required for saving & sharing reports)
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_firebase_app_id

# Server-side AI Extraction — Google Gemini (NEVER prefix with NEXT_PUBLIC_)
LLM_API_KEY=your_gemini_api_key
LLM_MODEL=gemini-flash-lite-latest
LLM_API_BASE_URL=https://generativelanguage.googleapis.com/v1beta

# Server-side Email Delivery via Resend (NEVER prefix with NEXT_PUBLIC_)
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=onboarding@resend.dev

# Production shared spend-cap & rate-limit store (REQUIRED in production; auto in-memory in dev/test)
UPSTASH_REDIS_REST_URL=your_upstash_redis_rest_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_rest_token

# Optional canonical URL for links inside emailed reports
# NEXT_PUBLIC_APP_URL=https://token-trims.vercel.app
```

---

## Commands

```bash
npm run dev:client      # Local Next.js dev server (http://localhost:3000)
npm run lint            # ESLint (client) + tsc --noEmit (server)
npm run typecheck       # TypeScript checks (client + server)
npm test                # Vitest test suite
npm run build           # Production build (client + server)
```

---

## Key Technical Trade-Offs

1. **Deterministic TypeScript math over LLM calculations:** Eliminates hallucinated dollar savings, guarantees exact reproducibility, and cuts extraction latency and token spend.
2. **Next.js App Router APIs over separate Express deployment:** Consolidates frontend and BFF APIs onto one Vercel deployment with zero CORS overhead; leaves the Day 1 `server/` Express workspace as a clean health-check foundation.
3. **Upstash Redis REST Lua scripts over in-memory `Map`s:** Guarantees atomic `$5.00/day` budget reservations, cross-instance rate limits, and duplicate email locks on serverless infrastructure, failing closed (`503`) if unconfigured in production.
4. **Mutual exclusivity for Batch + Caching unless documented:** Prevents overstating savings for providers where stacking is not officially confirmed (only Anthropic and Google Gemini stack).
5. **No mandatory login for core analysis:** Lowers onboarding friction; drafts stay in `localStorage`, and shared links use unpredictable 24-char `publicId`s with 90-day expiry.
6. **Manual verified pricing catalog over live scraping:** Prevents brittle parsers or silent wrong rates during provider page changes; every price carries an official source URL and verification date in `PRICING_SOURCES.md`.

---

## Documentation Index

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — System architecture, data flow & scaling to 10,000 reports/day
- [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md) — Exact API endpoint contracts
- [`DEPLOYMENT.md`](./DEPLOYMENT.md) — Vercel, Firebase rules, Upstash Redis & Resend setup
- [`SECURITY.md`](./SECURITY.md) — Secret protection, Firestore rules & persistent spend/rate limits
- [`TESTS.md`](./TESTS.md) — Automated Vitest suite overview
- [`PROMPTS.md`](./PROMPTS.md) — AI extraction prompts & Zod normalization
- [`MODEL_TIERS.md`](./MODEL_TIERS.md) — Task-specific quality tier matrix
- [`PRICING_SOURCES.md`](./PRICING_SOURCES.md) — Verified official pricing URLs (26 models)
- [`RETRO.md`](./RETRO.md) — Engineering retrospective
- [`LANDING_COPY.md`](./LANDING_COPY.md) — Landing page copy & FAQs
- [`METRICS.md`](./METRICS.md) — North Star & input metrics
- [`GTM.md`](./GTM.md) — 30-day go-to-market plan
- [`UNIT_ECONOMICS.md`](./UNIT_ECONOMICS.md) — Hypothetical unit economics & path to $1M ARR
- [`CUSTOMER_CONVERSATIONS.md`](./CUSTOMER_CONVERSATIONS.md) — Interview guide & pending conversation templates
- [`BUILD_LOG.md`](./BUILD_LOG.md) — Historical development log
