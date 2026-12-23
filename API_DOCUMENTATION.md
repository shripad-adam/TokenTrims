# TokenTrims — API Documentation (`API_DOCUMENTATION.md`)

**Milestone:** Day 3 — Dashboard, Report Management, Email Integration and Quality Assurance  
**Base Path:** Same-origin Next.js App Router API (`client/src/app/api/`)

> Only endpoints that actually exist in the repository are documented below.

---

## 1. AI Workload Extraction

- **Method:** `POST`
- **Route:** `/api/extract`
- **Purpose:** Converts a plain-English AI workload description into validated structured JSON with `null` for unknown fields and explicit `inferredFields` tracking.

### Request Body
```json
{
  "description": "We use GPT models for our customer support chatbot (40,000 chats/mo)..."
}
```
- `description`: string, `10–4,000` characters (trimmed).

### Success Response (`200 OK`)
```json
{
  "data": {
    "workloads": [
      {
        "label": "Customer Support Chatbot",
        "provider": "openai",
        "model": null,
        "requestsPerMonth": 40000,
        "avgInputTokens": null,
        "avgOutputTokens": null,
        "taskType": "chat",
        "qualityRequirement": null,
        "repeatedPrefixPct": null,
        "batchablePct": 0,
        "inferredFields": ["taskType", "batchablePct"]
      }
    ],
    "warnings": []
  },
  "meta": {
    "providerBaseUrl": "https://api.openai.com/v1",
    "modelUsed": "gpt-4o-mini",
    "dailyBudgetRemainingUsd": 4.99
  }
}
```

### Error Responses
- `400` — `INVALID_REQUEST` / `VALIDATION_ERROR`
- `429` — `RATE_LIMITED` (`10 req/min/IP`), `DAILY_BUDGET_EXCEEDED` (`$5.00/day` cap), `UPSTREAM_RATE_LIMIT`
- `502` — `UPSTREAM_ERROR`, `INVALID_AI_OUTPUT`, `INVALID_AI_JSON`, `SCHEMA_VALIDATION_FAILED`, `NETWORK_ERROR`
- `503` — `AI_NOT_CONFIGURED` (missing `LLM_API_KEY`)
- `504` — `TIMEOUT` (`25s` abort)

---

## 2. Save Optimization Report

- **Method:** `POST`
- **Route:** `/api/reports`
- **Purpose:** Validates confirmed workloads with Zod, **recomputes all costs deterministically server-side** (never trusts client-submitted totals), prevents accidental duplicates via SHA-256 `dedupKey`, and saves to Firestore collection `reports`.

### Request Body
```json
{
  "workloads": [ /* WorkloadEntry[] (1–50 items) */ ],
  "reportTitle": "Optional custom title (max 120 chars)",
  "routingSimplePct": 0.7,
  "includeCommittedCapacity": true,
  "makePublic": true
}
```

### Success Response (`201 Created` or `200 OK` if deduplicated)
```json
{
  "reportId": "rpt_...",
  "publicId": "24-char-base64url-id",
  "publicUrl": "/report/<publicId>",
  "deduplicated": false,
  "report": { /* PublicReportDTO */ }
}
```

### Error Responses
- `400` — `INVALID_REQUEST` / `VALIDATION_ERROR`
- `503` — `FIREBASE_NOT_CONFIGURED`
- `500` — `SAVE_FAILED`

---

## 3. Retrieve Public Report

- **Method:** `GET`
- **Route:** `/api/reports/[publicId]`
- **Purpose:** Fetches a public, non-expired report by its unpredictable `publicId`. Internal `reportId` and `originalWorkloads` are stripped.

### Path Parameter
- `publicId`: matches `/^[A-Za-z0-9_-]{16,64}$/`.

### Success Response (`200 OK`)
```json
{
  "report": { /* PublicReportDTO */ }
}
```

### Error Responses
- `400` — `invalid_id`
- `403` — `private` (report exists with `isPublic: false`)
- `404` — `not_found`
- `410` — `expired` (`expiresAt <= now`)
- `503` — `unconfigured` (Firebase env vars missing)
- `500` — `error`

---

## 4. Email Optimization Report (Resend)

- **Method:** `POST`
- **Route:** `/api/send-report`
- **Purpose:** Sends an HTML + plain-text optimization report summary via Resend to the user-requested email address. Recomputes costs server-side or loads the verified Firestore report; never trusts client-supplied cost strings.

### Request Body
```json
{
  "name": "Alex Rivera",
  "email": "alex@company.com",
  "companyName": "Acme AI",
  "reportPublicId": "optional-24-char-id",
  "workloads": [ /* optional WorkloadEntry[] when unsaved locally */ ],
  "routingSimplePct": 0.7,
  "includeCommittedCapacity": true
}
```

### Success Response (`200 OK`)
```json
{
  "ok": true,
  "emailId": "re_...",
  "message": "Your optimization report has been sent to your email address."
}
```

### Error Responses
- `400` — `INVALID_REQUEST` / `VALIDATION_ERROR` / `MISSING_REPORT_DATA`
- `404` — Saved `reportPublicId` not found / private / expired
- `429` — `RATE_LIMITED` (`5 req/10 min/IP`) or `DUPLICATE_SUBMISSION` (same email + report within 5 min)
- `502` — `RESEND_ERROR` / `EMAIL_SEND_FAILED`
- `503` — `EMAIL_NOT_CONFIGURED` (missing `RESEND_API_KEY` or `RESEND_FROM_EMAIL`)
