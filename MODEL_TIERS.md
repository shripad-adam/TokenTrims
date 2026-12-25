# TokenTrims — Task-Specific Model Quality Tiers (`MODEL_TIERS.md`)

**Milestone:** Day 2 — AI Integration and Complete Cost Optimization Engine  
**Last Verified:** 2026-12-22  
**Data Source:** `client/src/data/modelPricing.ts`

TokenTrims maps every supported model to a **task-specific quality tier** (`frontier`, `mid-tier`, or `budget`) across all 6 workload task types. The deterministic downgrade and smart-routing engines use these tiers to filter eligible alternatives.

### Allowed Tiers by Quality Requirement

| User Quality Requirement | Allowed Tiers |
| --- | --- |
| `must-stay-frontier` | `frontier` only |
| `good-enough-is-fine` | `frontier`, `mid-tier` |
| `cheapest-that-works` | `frontier`, `mid-tier`, `budget` |

---

## Supported Models & Task-Specific Tier Matrix

| Provider | Model | Category | Chat | Class./Extract | Summ. | Code Gen | RAG / Q&A | Agentic | Primary Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| OpenAI | `gpt-6.3-astra` | Flagship | frontier | frontier | frontier | frontier | frontier | frontier | LMSYS Arena / Artificial Analysis |
| OpenAI | `gpt-6.2-sol` | Mid-Tier | frontier | frontier | frontier | mid-tier | frontier | mid-tier | LMSYS Arena / Artificial Analysis |
| OpenAI | `gpt-6.1-terra` | Mid-Tier | mid-tier | mid-tier | mid-tier | mid-tier | mid-tier | budget | Artificial Analysis / OpenAI Docs |
| OpenAI | `gpt-6-luna` | Budget | budget | mid-tier | budget | budget | budget | budget | OpenAI Pricing / Cost-Efficiency Tier |
| Anthropic | `claude-fable-5-2` | Flagship | frontier | frontier | frontier | frontier | frontier | frontier | LMSYS Arena / Anthropic Docs |
| Anthropic | `claude-opus-5-6` | Flagship | frontier | frontier | frontier | frontier | frontier | frontier | Anthropic Official Docs (2026-12-25) |
| Anthropic | `claude-sonnet-5-6` | Mid-Tier | frontier | frontier | frontier | frontier | frontier | mid-tier | Anthropic Official Docs (2026-12-25) |
| Anthropic | `claude-opus-5-5` (legacy) | Flagship | frontier | frontier | frontier | frontier | frontier | frontier | LMSYS Arena Coding & Reasoning |
| Anthropic | `claude-sonnet-5-5` (legacy) | Mid-Tier | frontier | frontier | frontier | frontier | frontier | mid-tier | LMSYS Arena / Artificial Analysis |
| Anthropic | `claude-haiku-5-5` | Budget | mid-tier | mid-tier | mid-tier | budget | budget | budget | Anthropic Haiku Docs |
| Google Gemini | `gemini-4-carbon` | Flagship | frontier | frontier | frontier | frontier | frontier | frontier | Artificial Analysis / Google AI Docs |
| Google Gemini | `gemini-4-neon` | Mid-Tier | frontier | frontier | frontier | mid-tier | frontier | mid-tier | Vertex AI / Artificial Analysis |
| Google Gemini | `gemini-3.1-pro` | Mid-Tier | mid-tier | frontier | frontier | mid-tier | frontier | mid-tier | Artificial Analysis / Google AI Studio |
| Google Gemini | `gemini-4-hydrogen` | Budget | mid-tier | mid-tier | mid-tier | budget | mid-tier | budget | Vertex AI Docs (output verified 2026-12-25) |
| Mistral | `magistral-medium` | Flagship | frontier | frontier | frontier | mid-tier | mid-tier | frontier | Mistral Pricing & Model Docs |
| Mistral | `mistral-large-4` | Mid-Tier | mid-tier | frontier | frontier | mid-tier | mid-tier | mid-tier | Mistral Docs / Artificial Analysis |
| Mistral | `mistral-5-flash` | Budget | mid-tier | mid-tier | mid-tier | budget | budget | budget | Mistral Official Docs |
| Mistral | `mistral-5-nano` | Budget | budget | budget | budget | budget | budget | budget | Mistral Official Docs |
| DeepSeek | `deepseek-v4-pro` | Flagship | frontier | frontier | frontier | frontier | mid-tier | frontier | DeepSeek Docs / Artificial Analysis |
| DeepSeek | `deepseek-flash` | Budget | mid-tier | mid-tier | mid-tier | mid-tier | mid-tier | budget | DeepSeek Docs / Artificial Analysis |
| Groq | `openai/gpt-oss-120b` | Open-Weight | mid-tier | mid-tier | mid-tier | mid-tier | mid-tier | budget | Groq Official Docs |
| Groq | `openai/gpt-oss-20b` | Budget | budget | budget | budget | budget | budget | budget | Groq Official Docs |
| Together AI | `meta-llama/Llama-3.3-70B-Instruct` | Open-Weight | mid-tier | mid-tier | mid-tier | mid-tier | mid-tier | budget | Together AI / Artificial Analysis |
| Together AI | `Qwen/Qwen2.5-72B-Instruct` | Open-Weight | mid-tier | mid-tier | mid-tier | mid-tier | mid-tier | budget | Together AI Serverless Catalog |
| Together AI | `meta-llama/Llama-3.1-8B-Instruct` | Budget | budget | budget | budget | budget | budget | budget | Together AI Serverless Catalog |
| Together AI | `meta-llama/Llama-3.2-3B-Instruct` | Budget | budget | budget | budget | budget | budget | budget | Together AI Serverless Catalog |

---

## Reference Sources

- **LMSYS Chatbot Arena Leaderboard:** https://arena.ai/ / https://chat.lmsys.org/
- **Artificial Analysis Intelligence Index:** https://artificialanalysis.ai/
- **Official Provider Documentation:** See `PRICING_SOURCES.md` for direct URLs per provider.

---

## Engineering Judgment & Limitations

1. **Task-specific granularity:** Public leaderboards aggregate overall Elo or Intelligence Index scores; mapping a model to `frontier`, `mid-tier`, or `budget` for narrower tasks (such as `classification-extraction` vs. `agentic-multi-step`) applies conservative engineering judgment.
2. **Conservative agentic grading:** Only flagship reasoning models and dedicated mid-tier coding/reasoning models receive `frontier` for `agentic-multi-step` workflows due to tool-calling reliability sensitivity.
3. **Evaluation required:** TokenTrims always discloses in trade-off text that teams should run an evaluation on representative production samples before migrating traffic to a lower tier.
4. **Current & legacy entries:** `claude-opus-5-6` and `claude-sonnet-5-6` are listed alongside legacy `5-5` entries retained for backward compatibility with saved reports. `gemini-4-hydrogen` output pricing (`$7.50/M`, incl. thinking tokens) was verified on `2026-12-25` and is now active in downgrade comparisons.
