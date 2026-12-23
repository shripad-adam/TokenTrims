# TokenTrims — LLM Cost Optimizer

[![CI](https://github.com/shripad-adam/TokenTrims/actions/workflows/ci.yml/badge.svg)](https://github.com/shripad-adam/TokenTrims/actions/workflows/ci.yml)

**Milestone:** Day 3 — Dashboard, Report Management, Email Integration and Quality Assurance  
**Repository:** https://github.com/shripad-adam/TokenTrims.git

TokenTrims helps engineering teams analyze and optimize their LLM API spend using:
1. **Plain-English AI Workload Extraction** (`/analyze` → `POST /api/extract`) with strict Zod validation, `null` unknown handling, and `"AI-inferred"` badges.
2. **Verified Multi-Provider Pricing Database** (`OpenAI`, `Anthropic`, `Google Gemini`, `Mistral`, `DeepSeek`, `Groq`, `Together AI` — 24 models).
3. **100% Deterministic TypeScript Cost Engine** with sequential anti-double-counting optimization.
4. **Interactive Results Dashboard** (`/results`) with Recharts comparison & breakdown charts, per-workload table, and top-3 model alternatives comparison.
5. **Firebase Report Storage & Public Sharing** (`/report/[publicId]`) with unpredictable IDs, deduplication, 90-day expiry, and strict Firestore rules.
6. **Resend Email Capture & Delivery** (`POST /api/send-report`) with responsive HTML + plain-text templates, rate limiting, and duplicate protection.
7. **Automated Testing & GitHub Actions CI/CD** (Vitest + ESLint + TypeScript + Production Build).

---

## Tech Stack

- **Frontend:** Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript, Tailwind CSS `4.3.3`, shadcn-style Radix UI primitives, Recharts `3.11.3`
- **Backend / API:** Next.js App Router API routes (`/api/extract`, `/api/reports`, `/api/reports/[publicId]`, `/api/send-report`) + Express/TypeScript server workspace (`server/`)
- **Database:** Firebase Firestore (`firestore.rules`)
- **Email:** Resend
- **Testing:** Vitest `3.2.7`
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`)
- **Deployment Target:** Vercel

---

## Local Setup

```bash
git clone https://github.com/shripad-adam/TokenTrims.git
cd TokenTrims
npm --prefix client install
npm --prefix server install
cp client/.env.example client/.env.local
```

### Environment Variables (`client/.env.local`)

```env
# Firebase Web SDK (optional for local-only analysis; required for saving/sharing reports)
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_firebase_app_id

# Server-side AI Extraction (NEVER prefix with NEXT_PUBLIC_)
LLM_API_KEY=your_llm_api_key
LLM_MODEL=gpt-4o-mini
LLM_API_BASE_URL=https://api.openai.com/v1

# Server-side Resend Email Delivery (NEVER prefix with NEXT_PUBLIC_)
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=reports@yourdomain.com

# Optional canonical origin for emailed report links
# NEXT_PUBLIC_APP_URL=https://your-deployment.vercel.app
```

---

## Commands

```bash
# Development
npm run dev:client
npm run dev:server

# Quality checks
npm run lint
npm run typecheck
npm test
npm run build
```

---

## Documentation

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — System architecture & Mermaid diagram
- [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md) — Exact API endpoint contracts
- [`DEPLOYMENT.md`](./DEPLOYMENT.md) — Vercel, Firebase rules & Resend setup
- [`SECURITY.md`](./SECURITY.md) — Secret protection, Firestore rules & abuse prevention
- [`TESTS.md`](./TESTS.md) — Automated Vitest suite overview
- [`PROMPTS.md`](./PROMPTS.md) — AI extraction prompts & Zod validation
- [`MODEL_TIERS.md`](./MODEL_TIERS.md) — Task-specific quality tier matrix
- [`PRICING_SOURCES.md`](./PRICING_SOURCES.md) — Verified official provider pricing URLs
- [`CUSTOMER_FEEDBACK.md`](./CUSTOMER_FEEDBACK.md) — Customer interview guide & templates (pending live interviews)
- [`BUILD_LOG.md`](./BUILD_LOG.md) — Day 1, Day 2, and Day 3 progress log
