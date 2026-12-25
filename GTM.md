# TokenTrims — Go-To-Market Plan (`GTM.md`)

## Target User & Company Stage

- **Primary persona:** Solo founder, technical co-founder, or senior full-stack / AI engineer acting as the de facto infrastructure owner.
- **Company stage:** Pre-seed to Series A AI SaaS startups spending **$1,000–$25,000/month** on LLM APIs (typically OpenAI or Anthropic) without a dedicated FinOps engineer.
- **Why this segment:** Large enterprises negotiate custom annual commitments and build internal telemetry. Early-stage teams ship fast with flagship models by default, rarely revisit pricing tiers, and feel immediate runway pressure when their API bill doubles.

## The Trigger Moment

Users look for TokenTrims at three sharp moments:
1. **The "Surprise Invoice" moment:** Monthly OpenAI/Anthropic billing jumps after a feature launch or traffic spike.
2. **Pre-fundraise / runway review:** Founders audit cloud and AI gross margins before investor diligence.
3. **New model launch week:** A provider drops prices or ships a faster/cheaper model tier, prompting *"Should we migrate?"*

## Distribution Channels

1. **Developer communities (organic):** r/LocalLLaMA, r/SaaS, r/startups, Hacker News (`Show HN`), and focused AI engineering Discords—sharing real, transparent teardown posts rather than generic ads.
2. **Open-source GitHub credibility:** TokenTrims is public (`shripad-adam/TokenTrims`) with sourced pricing JSON (`modelPricing.ts`) and deterministic calculation logic engineers can inspect and fork.
3. **Built-in shareable report loop:** Every shared `/report/[publicId]` link includes a subtle **Start New Analysis** CTA so CTOs and teammates who receive a report become organic top-of-funnel visitors.
4. **Pricing-change teardown posts:** Short comparison threads on X/LinkedIn whenever OpenAI, Anthropic, or Gemini announce rate updates, linking directly to the relevant pre-configured scenario on `/analyze`.

## 30-Day Plan to Acquire the First 100 Users (Zero Paid Ads)

- **Days 1–7 (Foundation & first 20 users):** Publish 3 concrete case-study teardowns (e.g., *"How a 40k/mo support bot + 200k/mo ticket classifier actually saves money without double-counting caching and batching"*). DM 30 indie AI founders building in public and offer a free 5-minute TokenTrims audit using their public product description.
- **Days 8–14 (Community launch, users 21–50):** Post a transparent `Show HN` and r/SaaS write-up highlighting the anti-double-counting methodology and open pricing database (`PRICING_SOURCES.md`). Actively answer every technical objection in comments and ship quick fixes within 24 hours.
- **Days 15–21 (Content + template loop, users 51–80):** Release 2 short teardown articles targeting high-intent queries (*"Prompt caching vs Batch API: when they stack and when they don't"* and *"OpenAI vs Claude vs Gemini cost matrix for RAG"*). Cross-post on Dev.to and Hashnode with canonical links to `https://token-trims.vercel.app/`.
- **Days 22–30 (Partner & referral loop, users 81–100):** Reach out to 5 AI engineering newsletter curators and 3 startup accelerator Slack communities offering free anonymized workload benchmarks for their cohorts. Follow up personally with users who generated reports to convert feedback into shareable improvements.

## One Distinctive Acquisition Channel

**Open PR-Friendly LLM Pricing Diffs on GitHub:**  
Whenever a major provider updates API rates, TokenTrims commits a clean, cited pricing diff to `PRICING_SOURCES.md` and `modelPricing.ts`. Engineers already distrust opaque "AI savings calculators" that hide their math. Turning the pricing database itself into a live, inspectable GitHub resource earns developer bookmarks, organic backlinks, and repeat visits every time model pricing shifts—at zero ad spend.
