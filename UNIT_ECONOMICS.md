# TokenTrims — Unit Economics (`UNIT_ECONOMICS.md`)

> **Transparency Notice:** All revenue, pricing, margin, conversion, and CAC figures below are **hypothetical planning assumptions** for modeling a path to `$1M ARR`—not actual business results. TokenTrims is currently a free MVP with zero paid customers.

---

## 1. Customer Value Proposition

Startups spending **$5,000–$20,000/month** on LLM APIs routinely capture **25%–55%** savings via right-sized models, prompt caching, batch processing, and routing. On a **$10,000/month** bill, even a conservative **30%** reduction saves **$3,000/month ($36,000/year)**. Pricing TokenTrims Pro at **$149/month** (`$1,788/year`) delivers a **20× modeled ROI**, making procurement friction low.

---

## 2. Pricing & Contract-Size Assumptions

| Tier | Target Buyer | Price | Annualized Value (ACV) |
| --- | --- | ---: | ---: |
| **Free** | Individual devs & one-off audits | $0 | $0 |
| **Pro (Team)** | Seed–Series A startups (CSV usage import, saved history, alerts, team sharing) | $149/mo | **$1,788/yr** |
| **Growth / Scale** | Multi-product teams (live proxy/OTel telemetry, custom evals, Slack alerts) | $499/mo | **$5,988/yr** |

Blended target mix assumption at scale: **75% Pro + 25% Growth**  
Blended ACV = `(0.75 × $1,788) + (0.25 × $5,988)` = **`$2,838 / year`** (`~$236.50/mo`).

---

## 3. Gross Margin Assumptions

TokenTrims' core cost engine runs **deterministically** with zero LLM cost per calculation. Variable costs per paying customer per month:
- Hosting & Redis/Firestore overhead: `~$4/mo`
- AI workload extraction calls (capped via `$5/day` global cap during free tier; `~20 calls/mo` per paying team on `gemini-flash-lite-latest`): `<$1/mo`
- Transactional email (Resend): `~$1/mo`
- Support & payment processing (`~3%` Stripe): `~$7/mo`

Total COGS per paying customer ≈ **`$13/mo`** on blended ARPU of **`$236.50/mo`**.  
Modeled **Gross Margin** = `($236.50 - $13) / $236.50` ≈ **`94.5%`** (conservatively modeled at **88%–90%** to allow for heavier telemetry ingestion in Growth tier).

---

## 4. CAC Estimates by Acquisition Channel

| Channel | Assumed Cost / Lead | Blended CAC Estimate |
| --- | ---: | ---: |
| **Organic OSS / Pricing-Diff GitHub & HN** | Time only (low direct spend) | **$120** |
| **Technical SEO & Teardown Content** | Content production amortized | **$280** |
| **Outbound Founder Audits / Communities** | Founder/SDR time | **$450** |
| **Blended Modeled CAC** (weighted 40/35/25) | — | **`$258.50`** |

At `88%` gross margin and `$236.50/mo` blended ARPU, monthly gross profit per customer is **`$208`**, giving a modeled **CAC payback period of ~1.2 months** (well below typical SaaS benchmarks of 12 months).

---

## 5. Funnel Conversion Assumptions (Report → Call → Paid)

- **Free Confirmed Reports** generated → **8%** book a 15-minute review call or click Pro upgrade.
- **Calls / Upgrade Trials** → **25%** convert to a paying Pro or Growth plan.
- Effective **Report-to-Paid Conversion Rate** = `0.08 × 0.25` = **`2.0%`**.

---

## 6. Transparent Path to $1M ARR in 18 Months

- Target ARR: **`$1,000,000`**
- At blended ACV **`$2,838/yr`**:  
  Required net active paying accounts = `$1,000,000 / $2,838` ≈ **`353 paying customers`**.
- Assuming **10% annual logo churn** (~39 churned logos over 18 months), gross new paying customers needed ≈ **`392 customers`** (~**22 new logos/month** average, ramping from ~5/mo in Q1 to ~40/mo in Q6).
- At **2.0%** report-to-paid conversion:  
  Total confirmed reports needed over 18 months = `392 / 0.02` = **`19,600 reports`** (~`1,090 reports/month` average, scaling toward `2,000/month` in Month 18 — well within the architecture's 10,000 reports/day headroom).
