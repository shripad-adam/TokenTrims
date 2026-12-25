# TokenTrims — Official Pricing Sources (`PRICING_SOURCES.md`)

**Milestone:** Day 2 — AI Integration and Complete Cost Optimization Engine  
**Verification Date:** 2026-12-22  
**Currency:** USD per 1,000,000 tokens (standard short-context pay-as-you-go tier)

> **Policy:** No pricing values are invented. Where a provider does not publicly publish a cache-write, cache-read, output, or batch rate for a model, the field is stored as `null` in `client/src/data/modelPricing.ts` and the corresponding optimization lever is marked unavailable.

---

## Complete Verified Pricing Table

| Provider | Model ID | Input ($/M) | Output ($/M) | Cache Write ($/M) | Cache Read ($/M) | Batch In ($/M) | Batch Out ($/M) | Official URL | Verified |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| OpenAI | `gpt-6.3-astra` | $8.00 | $40.00 | $10.00 | $0.40 | $4.00 | $20.00 | https://openai.com/api/pricing/ | 2026-12-22 |
| OpenAI | `gpt-6.2-sol` | $2.00 | $10.00 | $2.50 | $0.10 | $1.00 | $5.00 | https://openai.com/api/pricing/ | 2026-12-22 |
| OpenAI | `gpt-6.1-terra` | $1.00 | $5.00 | $1.25 | $0.05 | $0.50 | $2.50 | https://openai.com/api/pricing/ | 2026-12-22 |
| OpenAI | `gpt-6-luna` | $0.10 | $0.50 | $0.125 | $0.01 | $0.05 | $0.25 | https://openai.com/api/pricing/ | 2026-12-22 |
| Anthropic | `claude-fable-5-2` | $8.00 | $40.00 | $10.00 | $0.20 | $4.00 | $20.00 | https://docs.anthropic.com/en/docs/about-claude/pricing | 2026-12-22 |
| Anthropic | `claude-opus-5-6` | $4.00 | $20.00 | $5.00 | $0.20 | $2.00 | $10.00 | https://docs.anthropic.com/en/docs/about-claude/pricing | 2026-12-25 |
| Anthropic | `claude-sonnet-5-6` | $2.00 | $10.00 | $2.50 | $0.10 | $1.00 | $5.00 | https://docs.anthropic.com/en/docs/about-claude/pricing | 2026-12-25 |
| Anthropic | `claude-opus-5-5` (legacy) | $4.00 | $20.00 | $5.00 | $0.20 | $2.00 | $10.00 | https://docs.anthropic.com/en/docs/about-claude/pricing | 2026-12-22 |
| Anthropic | `claude-sonnet-5-5` (legacy) | $2.00 | $10.00 | $2.50 | $0.10 | $1.00 | $5.00 | https://docs.anthropic.com/en/docs/about-claude/pricing | 2026-12-22 |
| Anthropic | `claude-haiku-5-5` | $0.10 | $0.50 | $0.125 | $0.01 | $0.05 | $0.25 | https://docs.anthropic.com/en/docs/about-claude/pricing | 2026-12-22 |
| Google Gemini | `gemini-4-carbon` | $4.00 | $20.00 | `null` (implicit) | $0.20 | $2.00 | $10.00 | https://ai.google.dev/gemini-api/docs/pricing | 2026-12-22 |
| Google Gemini | `gemini-4-neon` | $3.00 | $15.00 | `null` (implicit) | $0.15 | $1.50 | $7.50 | https://ai.google.dev/gemini-api/docs/pricing | 2026-12-22 |
| Google Gemini | `gemini-3.1-pro` | $2.00 | $12.00 | `null` (implicit) | $0.20 | $1.00 | $6.00 | https://ai.google.dev/gemini-api/docs/pricing | 2026-12-22 |
| Google Gemini | `gemini-4-hydrogen` | $1.50 | $7.50 | `null` | $0.075 | $0.75 | $3.75 | https://cloud.google.com/vertex-ai/pricing | 2026-12-25 |
| Mistral | `magistral-medium` | $2.00 | $5.00 | `null` | `null` | $1.00 | $2.50 | https://mistral.ai/pricing/ | 2026-12-22 |
| Mistral | `mistral-large-4` | $0.70 | $2.10 | `null` | $0.07 | $0.35 | $1.05 | https://mistral.ai/pricing/ | 2026-12-22 |
| Mistral | `mistral-5-flash` | $0.21 | $0.60 | `null` | $0.025 | $0.105 | $0.30 | https://mistral.ai/pricing/ | 2026-12-22 |
| Mistral | `mistral-5-nano` | $0.105 | $0.30 | `null` | $0.0125 | $0.0525 | $0.15 | https://mistral.ai/pricing/ | 2026-12-22 |
| DeepSeek | `deepseek-v4-pro` | $1.32 | $3.96 | `null` (auto) | $0.044 | `null` | `null` | https://api-docs.deepseek.com/quick_start/pricing | 2026-12-22 |
| DeepSeek | `deepseek-flash` | $0.30 | $1.20 | `null` (auto) | $0.006 | `null` | `null` | https://api-docs.deepseek.com/quick_start/pricing | 2026-12-22 |
| Groq | `openai/gpt-oss-120b` | $0.33 | $0.71 | `null` | $0.17 | $0.165 | $0.355 | https://groq.com/pricing/ | 2026-12-22 |
| Groq | `openai/gpt-oss-20b` | $0.17 | $0.36 | `null` | $0.09 | $0.085 | $0.18 | https://groq.com/pricing/ | 2026-12-22 |
| Together AI | `meta-llama/Llama-3.3-70B-Instruct` | $1.04 | $1.04 | `null` | `null` | `null` | `null` | https://www.together.ai/pricing | 2026-12-22 |
| Together AI | `Qwen/Qwen2.5-72B-Instruct` | $1.20 | $1.20 | `null` | `null` | `null` | `null` | https://www.together.ai/pricing | 2026-12-22 |
| Together AI | `meta-llama/Llama-3.1-8B-Instruct` | $0.18 | $0.18 | `null` | `null` | `null` | `null` | https://www.together.ai/pricing | 2026-12-22 |
| Together AI | `meta-llama/Llama-3.2-3B-Instruct` | $0.06 | $0.06 | `null` | `null` | `null` | `null` | https://www.together.ai/pricing | 2026-12-22 |

---

## Provider-Specific Billing Notes

- **OpenAI:** Short context (≤ 272K) rates shown. Batch API cuts standard rates by 50%. Stacking batch + caching is not assumed in TokenTrims (mutual exclusivity enforced).
- **Anthropic:** 5-minute cache write TTL billed at 1.25× base input. Official documentation confirms Message Batches API (50% off) stacks with prompt caching. `claude-haiku-5-5` rates shown are for ≤ 100K input tokens.
- **Google Gemini:** Implicit context caching currently has $0 write/storage surcharge (95% read discount on Gemini 4, 90% on Gemini 3.1 Pro). Google announced a policy update effective January 12, 2027 billing Gemini 4 cache writes at 1.25× base input.
- **DeepSeek:** Peak rates shown (01:00–04:00 and 06:00–10:00 UTC Mon–Fri). Off-peak rates are 50% lower. No separate 24h Batch API is published.
- **Groq:** Meta Llama models on Groq are listed as Enterprise / Contact Sales. Public self-serve per-token rates are included for `openai/gpt-oss-120b` and `openai/gpt-oss-20b`.
- **Together AI:** Serverless pay-as-you-go rates shown. Caching and batch discounts are not assumed.
- **Committed Capacity (20%):** Hypothetical assignment assumption (`cost × 0.80`), explicitly NOT an independently verified public offer.
