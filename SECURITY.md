# TokenTrims — Security Architecture (`SECURITY.md`)

**Milestone:** Day 3 — Dashboard, Report Management, Email Integration and Quality Assurance

---

## 1. API Key & Secret Protection

- `LLM_API_KEY`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` are **strictly server-side** environment variables accessed only inside Next.js App Router API routes (`/api/extract`, `/api/send-report`).
- None of these secrets are prefixed with `NEXT_PUBLIC_`, so they are never bundled into client JavaScript.
- Real environment files (`.env.local`, `server/.env`) are gitignored. Only placeholder templates (`.env.example`) are committed.

---

## 2. Firebase Firestore Security Rules (`firestore.rules`)

- **Default deny:** `match /{document=**} { allow read, write: if false; }`.
- **No unrestricted listing:** `reports` allows `list` only when `resource.data.isPublic == true && request.query.limit == 1` (matched by `where("isPublic", "==", true)` in `getReport.ts`), preventing enumeration of saved reports.
- **Private report protection:** `reports` documents marked `isPublic: false` cannot be retrieved via public `get`/`list` rules or via `/api/reports/[publicId]`.
- **Immutable schema-validated creation & server recomputation:** `firestore.rules` permits schema-validated `create` on `reports/{reportId}` (no `update`/`delete` allowed) so no-login saving works, while `POST /api/reports` validates incoming workloads with Zod and **recomputes all cost figures server-side** using `calculateOptimizedCost()` instead of trusting client-submitted totals.
- **Unpredictable public IDs:** `publicId` is generated with `crypto.randomBytes(18).toString("base64url")` (~144 bits of entropy). Internal `reportId` and `originalWorkloads` are stripped from `PublicReportDTO`.
- **Expiration enforcement:** Shared reports expire after 90 days (`expiresAt`), returning HTTP `410 Gone` / friendly unavailable state after expiry.

> **Production Note:** For strict zero-trust writes in production without client auth, deploy Firebase Admin SDK service credentials in server-only environment variables and remove client `create` rules completely.

---

## 3. Email Abuse Prevention (`/api/send-report`)

- **Strict Zod validation:** Validates `name`, normalized `email`, optional `companyName`, and `reportPublicId` format.
- **Input sanitization:**
  - `sanitizeHeaderText()` strips `\r`/`\n` to prevent SMTP/email header injection.
  - `escapeHtml()` escapes `& < > " '` before rendering recipient fields in HTML templates.
- **Rate limiting:** 5 email deliveries per 10 minutes per client IP identifier.
- **Duplicate suppression:** Same email + report key cannot be re-sent within 5 minutes.
- **Server-derived content:** Costs in emailed reports are loaded from verified Firestore records or recomputed server-side from validated workloads — never copied from arbitrary client strings.
- **No sensitive server logging:** API keys, email bodies, and raw user descriptions are not printed to server logs.

---

## 4. AI Extraction Cost & Rate Protection (`/api/extract`)

- **Max input length:** 4,000 characters.
- **Per-client rate limit:** 10 requests per 60-second sliding window.
- **Daily LLM spend cap (`$5.00/day`):** Synchronous atomic reservation runs before `await fetch(...)` so concurrent requests cannot race past the daily cap. Reservations are released on failure/timeout and settled with conservative token-based cost on success.
- **Strict JSON validation:** Malformed JSON or Zod schema violations are rejected (`502`) before touching UI state.
