# TokenTrims — Automated Testing (`TESTS.md`)

**Milestone:** Day 3 — Dashboard, Report Management, Email Integration and Quality Assurance  
**Framework:** Vitest (`client/vitest.config.ts`)  
**Commands:** `npm test` (root) or `npm --prefix client test`

---

## Test Suites (7 Files, 34 Tests)

### 1. `client/src/lib/cost-engine/__tests__/costEngine.test.ts` (10 tests)
- Current monthly input, output, and total cost calculation.
- Zero requests and zero token counts handling.
- Missing and incomplete pricing (`gemini-4-hydrogen` `outputPricePerM: null`).
- Model downgrade recommendations respecting task-specific quality tiers.
- Prompt caching savings with actual write & read rates.
- Unsupported prompt caching (`Llama-3.3-70B-Instruct`).
- Batch processing savings & unsupported batch (`DeepSeek`).
- Out-of-range percentage clamping.
- No double-counting across sequential levers + `annualSavings === monthlySavings * 12`.
- Routing exclusion for 100%-batched & `must-stay-frontier` workloads + committed capacity (20% assumption).

### 2. `client/src/lib/ai/__tests__/extraction.test.ts` (5 tests)
- Valid structured AI JSON with `null` unknown values and `inferredFields`.
- Invalid AI output rejection (bad enum, negative count, >100%, empty array).
- Markdown code fence stripping.
- Atomic daily `$5.00` spend cap reservation & settlement.
- Per-client sliding-window rate limiting (`10 req/min`).

### 3. `client/src/components/results/__tests__/dashboard.test.ts` (4 tests)
- Renders dashboard header, monthly cost, optimized cost, and projected annual savings.
- Renders per-workload breakdown rows for multiple workloads.
- Renders model alternatives comparison with `Recommended` indicator and quality tiers.
- Renders optimization lever breakdown with non-overlapping statuses.

### 4. `client/src/lib/firestore/__tests__/reports.test.ts` (4 tests)
- Saves report deterministically and prevents duplicate creation via `dedupKey`.
- Retrieves public non-expired report without leaking internal `reportId` or `originalWorkloads`.
- Rejects invalid (`invalid_id`) and missing (`not_found`) public identifiers.
- Blocks private reports (`private`) and expired reports (`expired`).

### 5. `client/src/lib/email/__tests__/email.test.ts` (4 tests)
- Validates and normalizes email input; rejects invalid addresses.
- Escapes HTML special characters and builds HTML + plain-text templates.
- Handles Resend API success, duplicate suppression, and upstream failure cleanly (mocked SDK — zero real emails sent).
- Enforces per-client email rate limiting (`5 req/10 min`).

### 6. `client/src/lib/__tests__/integration.test.ts` (1 test)
- End-to-end consistency across `calculateOptimizedCost()`, `buildReportDocument()`, `toPublicReportDTO()`, and email templates (including non-overlapping lever sum check).

### 7. `client/src/lib/security/__tests__/sharedStore.test.ts` (6 tests)
- Concurrent atomic budget reservations across 120 simultaneous requests capped at `$5.00`.
- Reservation release on failure and actual cost settlement on success.
- Idempotency guard against duplicate settlement or release.
- Rate-limit enforcement across simulated serverless instances sharing one backing store.
- Atomic duplicate email lock acquisition and release on upstream error.
- Fail-closed `SecurityStoreUnavailableError` in `production` when Upstash Redis credentials are missing.

---

## Known Limitations

- Firestore and Resend tests use mocks; no live emails or production Firestore writes occur in automated tests or CI.
- Recharts responsive container sizing is visually validated in a browser rather than SSR static markup.
