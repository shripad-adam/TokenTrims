# TokenTrims — LLM Cost Optimizer

> **Optimize Your AI Costs. Not Your Intelligence.**

TokenTrims helps developers, startups, and companies reduce their LLM API expenses by analyzing AI workloads and recommending cost-effective models and optimization strategies.

**Repository:** https://github.com/shripad-adam/TokenTrims

---

## Day 1 Status

Day 1 establishes the production-ready foundation for TokenTrims:

- Responsive **Landing Page** (`/`) with navigation, hero section + illustrative concept preview, problem breakdown, 3-step workflow, feature roadmap previews, CTA, and footer.
- Multi-workload **Analyzer Input Page** (`/analyze`) supporting:
  - Multiple workload cards with Add, Remove, and Reset (with confirmation dialog).
  - 7 AI providers (`OpenAI`, `Anthropic`, `Google Gemini`, `Mistral`, `DeepSeek`, `Groq`, `Together AI`).
  - Maintainable placeholder model catalog (`src/constants/modelCatalog.ts`) kept strictly separate from UI components with **no invented pricing**.
  - All 6 task types and 3 quality requirement levels.
  - Real-time **Zod** validation with clear inline error messages (rejecting negative numbers and enforcing `0–100%` ranges).
  - Safe **LocalStorage persistence** that hydrates before writing so saved drafts are never overwritten on reload.
  - Loading skeleton and empty state handling.
  - Input volume summary (requests and token counts only — no cost calculations yet).
- **Firebase Web SDK & Firestore architecture** (`src/lib/firebase.ts`, `src/lib/firestore.ts`) with singleton initialization and graceful handling of missing environment variables.
- **Recharts** installed and ready for upcoming dashboard visualizations.

### Intentionally Deferred (Not Implemented on Day 1)

LLM API integration, plain-English AI workload extraction, verified model pricing & cost calculation engine, optimization recommendations, email/lead capture, public shareable reports, and analytics charts.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js `16.5.3` (App Router, Turbopack) |
| UI Library | React `19.3.1` |
| Language | TypeScript `5` |
| Styling | Tailwind CSS `4.3.3` |
| Components | shadcn/ui pattern + Radix UI primitives |
| Icons | Lucide React `1.94.0` |
| Validation | Zod `4.6.7` |
| Database SDK | Firebase Web SDK `13.5.1` (Firestore modular SDK) |
| Charts (upcoming) | Recharts `3.11.3` |

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/shripad-adam/TokenTrims.git
cd TokenTrims
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in your Firebase project credentials in `.env.local`:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_firebase_app_id
```

> **Note:** The Day 1 app runs cleanly even before `.env.local` is populated. Firebase initializes gracefully only when all required variables contain non-placeholder values. Never commit `.env.local`.

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the landing page and [http://localhost:3000/analyze](http://localhost:3000/analyze) for the workload input workspace.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the application for production |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint checks |
| `npx tsc --noEmit` | Run strict TypeScript type checking |

---

## Project Structure

```text
src/
  app/
    page.tsx              # Landing page
    analyze/
      page.tsx            # Multi-workload input workspace
    layout.tsx            # Root layout & Geist fonts
    globals.css           # Tailwind CSS v4 theme & design tokens
  components/
    layout/               # Logo, responsive Navbar, Footer
    landing/              # Hero, ProblemSection, HowItWorks, FeaturesSection, CTASection
    workload/             # WorkloadForm, WorkloadCard, ProviderSelect
    ui/                   # Reusable shadcn/ui-style primitives
  constants/
    providers.ts          # Provider definitions, task types, quality options
    modelCatalog.ts       # Replaceable placeholder model catalog (no pricing yet)
  hooks/
    useWorkloads.ts       # Hydration-safe LocalStorage state & CRUD helpers
  lib/
    firebase.ts           # Singleton Firebase app & Firestore initialization
    firestore.ts          # Typed Firestore collection references (ready for later days)
    validation.ts         # Zod schemas & per-field error mapping
    utils.ts              # Class merging & number formatting helpers
  types/
    workload.ts           # Shared TypeScript domain types
```

---

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Frontend architecture, data flow, Firebase design, and roadmap.
- [BUILD_LOG.md](./BUILD_LOG.md) — Daily engineering progress log.
