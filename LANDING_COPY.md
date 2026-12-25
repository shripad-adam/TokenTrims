# TokenTrims — Landing Page Copy (`LANDING_COPY.md`)

## Headline (≤ 10 words)
**Stop Overpaying for AI APIs.** *(5 words)*

## Subheadline (≤ 25 words)
**Analyze your LLM workloads, discover cheaper verified models, and reduce AI infrastructure costs with deterministic savings math—without compromising output quality.** *(20 words)*

## Primary Call to Action
**Optimize My AI Costs** → `/analyze`

## Secondary Call to Action
**Explore How It Works** → `/#how-it-works`

---

## Supporting Product Messaging

- **Badge:** Optimize Your AI Costs. Not Your Intelligence.
- **Reassurance line:** No sign-in required for workload modeling · Drafts saved locally in your browser.
- **Problem framing:** AI budgets quietly leak through flagship models on simple tasks, repeated system prompts sent uncached, and limited cross-provider rate visibility.
- **Six live capabilities:**
  1. Model Cost Comparison (26 verified models across 7 providers)
  2. Smart Model Recommendations (task-specific quality tiers + trade-off notes)
  3. Prompt Caching Analysis (actual provider cache read/write pricing)
  4. Batch Processing Savings (official 24h async rates without double-counting)
  5. Intelligent Model Routing (configurable simple/complex split)
  6. Monthly & Annual Cost Reports (Recharts dashboard, shareable links, Resend email summary)

---

## Social Proof

> **Status:** No genuine customer testimonials or logos have been collected yet. The example layout inside the Hero preview is explicitly labeled **`Concept Preview — Sample Layout` / `Illustrative only`**. Genuine quotes will be added only after real user conversations are recorded in `CUSTOMER_CONVERSATIONS.md`.

---

## Five Frequently Asked Questions (FAQs)

### 1. How accurate are the cost and savings calculations?
TokenTrims never uses an LLM to calculate money. All totals run through a deterministic TypeScript engine using official per-million-token rates verified in `PRICING_SOURCES.md` across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, and Together AI. Unavailable prices are explicitly marked `null` rather than guessed.

### 2. Does TokenTrims double-count caching, batching, and model routing?
No. Every workload moves through a strict 6-stage sequential pipeline: Baseline → Model Downgrade → Prompt Caching → Batch Processing → Smart Routing → optional hypothetical 20% Committed Capacity. Each stage only optimizes remaining eligible traffic or spend.

### 3. Where is my workload data stored?
By default, workload drafts live locally in your browser (`localStorage`). Reports are persisted to Firebase Firestore only when you explicitly click **Save Report** or **Share Report**. Shared reports use unpredictable 24-character public IDs, expire after 90 days, and strip internal document IDs and raw workload inputs.

### 4. Do I need to share my OpenAI, Anthropic, or Gemini API keys?
No. You only describe your workload volume and model choices (manually or in plain English). TokenTrims never asks for your production LLM API keys or connects directly to your production prompts.

### 5. What if AI workload extraction is unavailable or gets a detail wrong?
Every extracted field is editable and flagged with an amber **AI-inferred** badge whenever the LLM guessed or left it `null`. Costs are never calculated until you confirm. If the AI API fails or times out, your original text is preserved and full manual entry stays available.
