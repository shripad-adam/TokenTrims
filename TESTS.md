# TokenTrims — Automated Testing (`TESTS.md`)

**Milestone:** Day 2 — AI Integration and Complete Cost Optimization Engine  
**Framework:** Vitest (`client/vitest.config.ts`)  
**Command:** `npm --prefix client test`

---

## Test Suites

### 1. `client/src/lib/cost-engine/__tests__/costEngine.test.ts` (10 tests)
Covers deterministic pricing math, quality tiers, provider-specific rules, edge cases, and sequential anti-double-counting invariants:

1. **Current monthly input, output, and total cost calculation** — verifies exact formula on `gpt-6.3-astra`.
2. **Zero requests and zero token counts** — ensures zero spend and no `NaN`/divide-by-zero savings %.
3. **Missing and incomplete pricing** — verifies unknown model IDs and `gemini-4-hydrogen` (`outputPricePerM: null`) never fabricate costs.
4. **Model downgrade recommendations** — verifies up to 3 eligible alternatives respecting `must-stay-frontier` and `cheapest-that-works` task-specific tiers.
5. **Prompt caching savings** — verifies exact write (1.25×) and read rates on `claude-sonnet-5-5` at 85% hit rate.
6. **Unsupported prompt caching** — verifies models without published cache-read rates (`Llama-3.3-70B-Instruct`) report unavailable with `$0` savings.
7. **Batch processing savings & unsupported batch** — verifies 50% official batch rate on OpenAI and unavailable status on DeepSeek.
8. **Invalid out-of-range percentages** — verifies negative and >100% inputs are safely clamped.
9. **No double-counting & annual savings invariant** — asserts `monthlySavings === currentMonthlyCost - optimizedMonthlyCost === sum(sequentialStageDeltas)` and `annualSavings === monthlySavings * 12`.
10. **Routing & committed capacity guards** — verifies 100%-batched workloads and `must-stay-frontier` workloads are not routed, and committed capacity applies flat 20% hypothetical discount (`× 0.80`).

### 2. `client/src/lib/ai/__tests__/extraction.test.ts` (5 tests)
Covers Zod structured output validation, markdown fence stripping, rate limiting, and atomic daily $5 spend cap protection:

1. **Valid AI JSON schema validation** — verifies multi-workload payload with `null` unknown values and `inferredFields` conversion.
2. **Invalid AI output rejection** — rejects empty workloads, unknown providers, negative token counts, percentages > 100%, and short user descriptions.
3. **Markdown code fence stripping** — safely strips ```` ```json ```` wrappers before `JSON.parse`.
4. **Atomic daily $5 spending cap** — verifies concurrent reservations cannot exceed `$5.00` and settling actual usage releases unused reserved budget.
5. **Per-client rate limiting** — allows up to 10 requests in the 60s window and blocks the 11th with `retryAfterSeconds`.

---

## Running Tests

```bash
# Run all Vitest suites once
npm --prefix client test

# TypeScript check
npm --prefix client exec tsc -- --noEmit

# ESLint
npm --prefix client run lint

# Production build (client + server)
npm run build
```
