# TokenTrims — System Architecture

TokenTrims is organized into two independent workspaces at the repository root:

- **`client/`** — Next.js App Router frontend (UI, Zod form validation, LocalStorage draft persistence, Firebase Web SDK config).
- **`server/`** — Express + TypeScript backend API (Day 1 foundation with Zod-validated config, CORS, error middleware, and `GET /api/health`).

---

## 1. Client Architecture (`client/`)

- **Server Components by default:** The landing page (`client/src/app/page.tsx`) and `/analyze` shell (`client/src/app/analyze/page.tsx`) render statically/on the server.
- **Targeted Client Components:** Only interactive modules carry `"use client"`:
  - `Navbar.tsx` (responsive mobile menu toggle).
  - `WorkloadForm.tsx`, `WorkloadCard.tsx`, `ProviderSelect.tsx` (multi-workload editor, Radix Select/Dialog controls, inline validation).
  - `useWorkloads.ts` (browser `localStorage` persistence via `useSyncExternalStore`).
- **Separation of concerns:**
  - Domain types: `client/src/types/workload.ts`.
  - Providers, task types, quality levels, and placeholder models: `client/src/constants/`.
  - Validation schemas: `client/src/lib/validation.ts` (Zod).
  - UI primitives: `client/src/components/ui/` (shadcn/ui pattern).

---

## 2. Server Architecture (`server/`)

```text
server/src/
  config/
    env.ts                # dotenv + Zod runtime env validation
    firebase.ts           # Admin SDK readiness placeholder
  middleware/
    errorHandler.ts       # JSON 404 & centralized error handler
  routes/
    health.ts             # GET /api/health
    index.ts              # /api router mount point
  index.ts                # Express app factory & listener
```

- Runs independently on `PORT` (default `5000`).
- CORS restricts browser access to `CLIENT_ORIGIN` (default `http://localhost:3000`).
- Structured JSON responses and centralized error handling.

---

## 3. Workload Form Data Flow (`client/`)

```text
Browser LocalStorage ("tokentrims:workloads:v1")
        │
        ▼ (lazy client snapshot via useSyncExternalStore)
useWorkloads() hook ──► workloadsArraySchema.safeParse()
        │
        ▼
WorkloadForm ──► Volume-Only Summary Cards (no pricing yet)
        │
        ▼
WorkloadCard (1..N)
  ├── ProviderSelect ──► filters MODEL_CATALOG by providerId
  ├── NumericField   ──► preserves raw draft string alongside Zod errors
  └── Task / Quality / Optimization Signals (0–100%)
        │
        ▼
updateWorkload() ──► syncs modelId when providerId changes
                 ──► validateAllWorkloads() (Zod)
                 ──► skips LocalStorage write if any numeric field is NaN
                 ──► persists finite state and emits snapshot update
```

---

## 4. Firebase Integration

- **Client (`client/src/lib/firebase.ts` & `client/src/lib/firestore.ts`):**
  - Reads `NEXT_PUBLIC_FIREBASE_*` from `client/.env.local` (gitignored).
  - Initializes Firebase Web SDK **at most once** and returns `null` safely when env vars are missing or contain template placeholders.
  - Declares planned collections (`optimizationReports`, `leads`) without exposing public write operations on Day 1.
- **Server (`server/src/config/firebase.ts`):**
  - Placeholder module for planned **Firebase Admin SDK** integration so future report writes and lead capture happen behind server-side validation and security controls.

---

## 5. Planned Modules (Upcoming Development Days)

1. **AI Workload Extraction (`server/src/routes/extract.ts`):** Plain-English workload parser calling a configured LLM API with strict Zod-validated structured JSON output.
2. **Verified Model Catalog & Cost Engine (`server/src/services/`):** Replace placeholder `MODEL_CATALOG` entries (`pricing: null`) with verified rate cards and compute baseline, caching, batch, and routing savings server-side.
3. **Report Storage & Sharing (`server/src/routes/reports.ts`):** Persist optimization reports in Firestore and render shareable `/reports/[id]` views with **Recharts** inside `client/`.
4. **Lead Capture (`server/src/routes/leads.ts`):** Server-validated submission flow into Firestore `leads`.
