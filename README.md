# TokenTrims — LLM Cost Optimizer

> **Optimize Your AI Costs. Not Your Intelligence.**

TokenTrims helps developers, startups, and companies reduce their LLM API expenses by analyzing AI workloads and recommending cost-effective models and optimization strategies.

**Repository:** https://github.com/shripad-adam/TokenTrims

---

## Project Architecture (Separate `client/` and `server/`)

```text
TokenTrims/
  client/                 # Next.js 16 (App Router) frontend + Firebase Web SDK
    src/
      app/                # Routes: / and /analyze
      components/         # layout/, landing/, workload/, ui/
      constants/          # providers.ts, modelCatalog.ts (placeholder catalog)
      hooks/              # useWorkloads.ts (hydration-safe LocalStorage hook)
      lib/                # firebase.ts, firestore.ts, validation.ts, utils.ts
      types/              # workload.ts
    public/
    .env.example          # Template only (copy to client/.env.local)
    package.json
  server/                 # Express + TypeScript backend API foundation
    src/
      config/             # env.ts (Zod-validated), firebase.ts (Admin SDK placeholder)
      middleware/         # errorHandler.ts
      routes/             # index.ts, health.ts (GET /api/health)
      index.ts            # Express app entry point
    .env.example          # Template only (copy to server/.env)
    package.json
  package.json            # Root convenience scripts for both workspaces
  ARCHITECTURE.md
  BUILD_LOG.md
```

---

## Day 1 Status

### Client (`client/`)
- Responsive **Landing Page** (`/`) with navigation, hero section + illustrative concept preview, problem breakdown, 3-step workflow, feature roadmap previews, CTA, and footer.
- Multi-workload **Analyzer Input Page** (`/analyze`) supporting:
  - Multiple workload cards with Add, Remove, and Reset (confirmation dialog).
  - 7 AI providers (`OpenAI`, `Anthropic`, `Google Gemini`, `Mistral`, `DeepSeek`, `Groq`, `Together AI`).
  - Maintainable placeholder model catalog (`client/src/constants/modelCatalog.ts`) with **no invented pricing**.
  - All 6 task types and 3 quality requirement levels.
  - Real-time **Zod** validation rejecting negative counts and enforcing `0–100%` ranges.
  - Hydration-safe **LocalStorage persistence** (`useSyncExternalStore`) preventing overwrites on reload.
  - Loading skeleton, empty state, and volume-only summary bar (no cost calculations yet).
- **Firebase Web SDK & Firestore architecture** (`client/src/lib/firebase.ts`, `client/src/lib/firestore.ts`) with singleton initialization and graceful missing-env fallback.
- **Recharts** installed for upcoming dashboard visualizations.

### Server (`server/`)
- Standalone **Express + TypeScript** API server foundation.
- Zod-validated environment configuration (`server/src/config/env.ts`).
- CORS configured to allow the client origin (`CLIENT_ORIGIN`, default `http://localhost:3000`).
- Health check endpoint: `GET /api/health`.
- Placeholder server Firebase config module ready for future Firebase Admin SDK integration.

### Intentionally Deferred (Not Implemented on Day 1)
LLM API integration, plain-English AI workload extraction, verified model pricing & cost calculation engine, optimization recommendations, email/lead capture, public shareable reports, and analytics charts.

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/shripad-adam/TokenTrims.git
cd TokenTrims
```

### 2. Install dependencies

Install dependencies for both `client/` and `server/`:

```bash
npm --prefix client install
npm --prefix server install
```

### 3. Configure environment variables

#### Client (`client/.env.local`)
Copy `client/.env.example` to `client/.env.local` and add your Firebase Web SDK credentials:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_firebase_app_id
```

#### Server (`server/.env`)
Copy `server/.env.example` to `server/.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:3000
FIREBASE_PROJECT_ID=your_project_id
```

> **Security:** Never commit `client/.env.local`, `server/.env`, or real credentials. Only `.env.example` placeholder templates are tracked in Git.

### 4. Run locally

Start the client and server in separate terminals from the repository root:

```bash
# Terminal 1 — Next.js frontend (http://localhost:3000)
npm run dev:client

# Terminal 2 — Express API server (http://localhost:5000)
npm run dev:server
```

---

## Available Scripts (from root)

| Command | Description |
| --- | --- |
| `npm run dev:client` | Start the Next.js client (`http://localhost:3000`) |
| `npm run dev:server` | Start the Express server (`http://localhost:5000`) |
| `npm run build` | Build both `client/` and `server/` |
| `npm run build:client` | Production build for `client/` |
| `npm run build:server` | TypeScript compile for `server/` |
| `npm run lint` | Run client ESLint and server typecheck |
| `npm run start:client` | Start production Next.js client |
| `npm run start:server` | Start compiled Express server |

---

## Tech Stack

- **Client:** Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3`, shadcn/ui pattern + Radix UI, Lucide React `1.94.0`, Zod `4.6.7`, Firebase Web SDK `13.5.1`, Recharts `3.11.3`.
- **Server:** Node.js, Express, TypeScript, Zod, CORS, dotenv, `tsx`.

---

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Separate client/server architecture, data flow, Firebase design, and roadmap.
- [BUILD_LOG.md](./BUILD_LOG.md) — Daily engineering progress log.
