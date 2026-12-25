# TokenTrims — Product Metrics (`METRICS.md`)

## North Star Metric

**Confirmed Monthly Optimization Reports Generated with ≥ $200/mo in Verified Actionable Savings**

### Why this metric (and not DAU)?
LLM cost auditing is an **infrequent, high-intent workflow**, not a daily habit like messaging or social media. A healthy engineering team might run TokenTrims once during architecture review, once before a pricing change, or once per quarter when their OpenAI or Anthropic bill spikes. Optimizing for Daily Active Users (DAU) would reward noisy bounce visits rather than real economic value. Counting *confirmed* reports (where a user reviewed AI-inferred fields and clicked confirm) that uncover meaningful verified savings directly measures whether TokenTrims produces decisions worth acting on.

---

## Three Input Metrics

1. **Intake Completion Rate (`confirmed_reports / analyze_page_starts`)**  
   Measures how effectively plain-English Gemini extraction and the manual workload form convert curiosity into structured, validated inputs without abandonment.

2. **Share & Email Conversion Rate (`(shared_reports + emailed_reports) / confirmed_reports`)**  
   Cost optimization rarely ends with one engineer; teams share links (`/report/[publicId]`) or email summaries to a CTO, founder, or finance lead. Sharing is the strongest signal of trust in the numbers.

3. **AI Extraction Edit-to-Accept Accuracy (`1 - (edited_extracted_fields / total_extracted_fields)`)**  
   Tracks whether Gemini's structured extraction and `null` handling actually save time versus forcing heavy manual corrections.

---

## Instrumentation & Data Collected

- **Server-side events** inside Next.js API routes (no invasive third-party trackers required):
  - `POST /api/extract`: status code, latency (`ms`), workload count extracted, `null` field count (never raw prompt text).
  - `POST /api/reports`: workload count, `isPublic` boolean, total baseline spend bucket, total savings percentage bucket, `deduplicated` flag.
  - `POST /api/send-report`: delivery status (`200` / `429` / `502` / `503`).
- **Client-side aggregate counters** (privacy-safe, zero PII): `/analyze` start, confirmation click, routing slider adjustments, and clipboard copy click.
- **No PII or API secrets** are stored in analytics events; raw workload descriptions are never logged.

---

## Measurable Decision Threshold

After the first **100 confirmed analyses**:
- If **Intake Completion Rate < 35%**, simplify the workload card defaults and reduce required fields before adding new features.
- If **Share & Email Conversion Rate ≥ 25%**, prioritize team workspaces, saved history with auth, and live usage-log CSV imports.
- If **Share & Email Conversion Rate < 10%** despite completed reports, audit trust gaps (pricing transparency, benchmark links, and export formats like PDF/CSV) through live user interviews.
