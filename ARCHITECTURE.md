# TokenTrims — System Architecture

This document describes the Day 1 foundation and outlines how upcoming modules will plug in cleanly without rewriting existing UI or state layers.

---

## 1. Frontend Architecture

TokenTrims uses the **Next.js App Router** (`src/app/`) with React 19 and strict TypeScript:

- **Server Components by default:** The landing page (`src/app/page.tsx`) and `/analyze` shell (`src/app/analyze/page.tsx`) render statically/on the server with clean metadata and fast initial paint.
- **Targeted Client Components:** Only interactive leaves carry `"use client"`:
  - `Navbar.tsx` (responsive mobile menu toggle).
  - `WorkloadForm.tsx`, `WorkloadCard.tsx`, `ProviderSelect.tsx` (multi-workload editor, Radix Select/Dialog controls, inline validation).
  - `useWorkloads.ts` (browser `localStorage` persistence).
- **Separation of concerns:**
  - Domain types live in `src/types/workload.ts`.
  - Provider options, task types, quality requirements, and placeholder models live in `src/constants/`.
  - Validation logic lives in `src/lib/validation.ts` (Zod schemas decoupled from React).
  - UI primitives follow the shadcn/ui convention under `src/components/ui/`.
- **Design system:** Dark navy (`#0b1220`), crisp white surfaces, slate hairlines, and teal/emerald accents (`#0d9488`) defined in `src/app/globals.css` with Geist Sans and Geist Mono loaded via `next/font/google`.

---

## 2. Workload Form Data Flow

```text
Browser LocalStorage ("tokentrims:workloads:v1")
        │
        ▼ (mount only — guarded by isHydrated flag)
useWorkloads() hook ──► workloadsArraySchema.safeParse()
        │                    (falls back cleanly on corrupt/empty data)
        ▼
WorkloadForm ──► Volume-Only Summary Cards (no pricing yet)
        │
        ▼
WorkloadCard (1..N)
  ├── ProviderSelect ──► filters MODEL_CATALOG by providerId
  ├── NumericField   ──► preserves raw draft string so invalid/negative
  │                      inputs remain visible alongside Zod error messages
  └── Task / Quality / Optimization Signals (0–100%)
        │
        ▼ (user edits)
updateWorkload() ──► syncs modelId when providerId changes
                 ──► validateAllWorkloads() (Zod)
                 ──► updates React state
                 ──► persists to LocalStorage (only when isHydrated === true)
```

### Key Safeguards
1. **No premature overwrite:** Writes to `localStorage` are strictly gated on `isHydrated === true`, preventing initial empty/default state from wiping saved drafts during mount.
2. **Corrupt draft resilience:** Stored JSON is validated through `workloadsArraySchema` before entering React state.
3. **Graceful storage failure:** If `localStorage` is blocked or full, the app continues in memory and surfaces a clear warning banner.

---

## 3. Firebase Integration (Day 1 Foundation)

- **`src/lib/firebase.ts`:**
  - Reads the six `NEXT_PUBLIC_FIREBASE_*` environment variables.
  - Detects missing or template placeholder values (`your_*`) via `missingFirebaseEnvVars`.
  - Initializes the modular Firebase app **at most once** (`getApps().length > 0 ? getApp() : initializeApp(...)`).
  - Exports `firebaseApp`, `db`, `getFirebaseApp()`, `getFirestoreInstance()`, and `isFirebaseConfigured`.
  - Returns `null` safely when unconfigured so local dev, linting, and production builds never fail.
- **`src/lib/firestore.ts`:**
  - Declares planned collection names: `optimizationReports` and `leads`.
  - Exports `getFirestoreStatus()`, `getCollectionRef()`, `getReportsCollectionRef()`, and `getLeadsCollectionRef()`.
  - Intentionally exposes **no write helpers** on Day 1 to avoid public unauthenticated database mutations.

---

## 4. Planned Modules (Upcoming Development Days)

### A. AI Workload Extraction (Planned)
- Plain-English input box on `/analyze` allowing users to describe their AI stack naturally.
- Server-side Next.js Route Handler calling a configured LLM provider with strict Zod-validated structured JSON output.
- Parsed workloads populate the existing `WorkloadEntry[]` model directly through `useWorkloads()`.

### B. Verified Model Catalog & Cost Engine (Planned)
- Replace `MODEL_CATALOG` placeholder entries (`pricing: null`) with verified provider rate cards (input, output, cached input, and batch discounts) including source URL and last-verified timestamp.
- Pure, unit-tested TypeScript cost engine in `src/lib/costEngine.ts`:
  - Baseline monthly & annual spend per workload.
  - Alternative model ranking filtered by `qualityRequirement` and `taskType`.
  - Prompt caching savings using `repeatedPrefixPct`.
  - Batch API savings using `batchablePct`.

### C. Report Storage & Sharing (Planned)
- Authenticated or server-mediated Firestore writes via Next.js Route Handlers (using Firebase Admin SDK or scoped Firestore Security Rules) to persist snapshots into `optimizationReports`.
- Shareable read-only report pages (e.g. `/reports/[id]`) visualized with **Recharts**.
- Optional lead capture into `leads` with server-side validation and abuse protection.
