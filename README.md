# TokenTrims — LLM Cost Optimizer

**Milestone:** Day 2 — AI Integration and Complete Cost Optimization Engine

TokenTrims helps engineering teams understand and reduce their LLM API spend using:
1. **Plain-English AI Workload Extraction** (optional server-side LLM parser with Zod validation, `null` unknown handling, and `"AI-inferred"` field review badges).
2. **Verified Multi-Provider Pricing Database** (`OpenAI`, `Anthropic`, `Google Gemini`, `Mistral`, `DeepSeek`, `Groq`, `Together AI` — 24 verified models).
3. **100% Deterministic TypeScript Cost Optimization Engine** (zero LLM math, sequential anti-double-counting pipeline across model downgrade, prompt caching, batch processing, smart routing, and optional hypothetical 20% committed capacity).

---

## Features

- **Landing Page (`/`)**: Responsive overview explaining the TokenTrims workflow.
- **Interactive Analyzer (`/analyze`)**:
  - **Describe Your AI Workload**: Paste a plain-English description and click **Extract Workload with AI** (with graceful manual fallback if API key is missing or provider fails).
  - **Editable Workload Cards**: Review, add, remove, edit, and clear amber **AI-inferred** badges before confirming.
  - **Confirmation Gate**: Cost calculations run *only* after explicit user confirmation; editing any field clears confirmation to prevent stale figures.
  - **Optimization Results Dashboard**: Current vs. optimized monthly cost, monthly & annual savings, **Recharts** sequential spend reduction & incremental savings charts, live routing split slider, committed capacity toggle, per-workload breakdown tables, top 3 eligible model alternatives with trade-off explanations, and official pricing links.
- **Security & Cost Controls**: Server-side `LLM_API_KEY`, max 4,000-char input limit, per-client rate limiting (10 req/min), and atomic daily `$5.00` LLM spending cap.

---

## Project Structure

- `client/` — Next.js `16.5.3` App Router frontend, `/api/extract` server route, `modelPricing.ts`, `cost-engine/`, Vitest tests.
- `server/` — Express + TypeScript backend workspace foundation (`GET /api/health`).

---

## Environment Variables

Copy `client/.env.example` to `client/.env.local`:

```env
# Firebase Web SDK (optional for local analysis)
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
```

---

## Commands

```bash
# Development
npm run dev:client
npm run dev:server

# Automated Tests (Vitest)
npm --prefix client test

# TypeScript & ESLint
npm --prefix client exec tsc -- --noEmit
npm run lint

# Production Build (client + server)
npm run build
```

---

## Day 2 Documentation

- [`PROMPTS.md`](./PROMPTS.md) — System prompt, user prompt template, JSON schema, and error handling.
- [`MODEL_TIERS.md`](./MODEL_TIERS.md) — Task-specific quality tiers and benchmark/doc sources.
- [`PRICING_SOURCES.md`](./PRICING_SOURCES.md) — Official pricing URLs and verified rates as of `2026-12-22`.
- [`TESTS.md`](./TESTS.md) — Automated Vitest suite details.
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Architecture, sequential pipeline, and security model.
- [`BUILD_LOG.md`](./BUILD_LOG.md) — Day 1 and Day 2 development log.
