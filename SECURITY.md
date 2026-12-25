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

## 4. Persistent AI Spend Cap, Rate Limiting & Duplicate Protection

Implemented in `client/src/lib/security/sharedStore.ts` and consumed by `/api/extract` and `/api/send-report`:

- **Production backend:** Upstash Redis REST API (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) using atomic server-side **Lua scripts** (`EVAL`) and `SET NX PX` locks—zero extra npm dependencies and safe across concurrent Vercel serverless instances.
- **Fail-closed production rule:** If `NODE_ENV === "production"` and Upstash Redis credentials are missing or unreachable, `/api/extract` and `/api/send-report` return **HTTP `503` (`SECURITY_STORE_NOT_CONFIGURED`)** instead of silently falling back to an insecure in-memory `Map`.
- **Daily LLM spend cap (`$5.00/day`):** Atomic reservation executed in exact integer micro-USD (`5_000_000`) before every upstream Gemini call. Reservations carry unique IDs and status (`reserved` → `settled` or `released`), making settlement/release strictly **idempotent** (duplicate settlement or release is a safe no-op).
- **AI extraction limits:** Max 4,000-character input, 10 requests per 60-second window per client IP (`tt:rl:ai:<ip>`), strict JSON parsing + normalization + Zod validation.
- **Email delivery limits:** 5 requests per 10-minute window per client IP (`tt:rl:email:<ip>`), atomic 5-minute duplicate lock (`tt:dup:email:<email>::<reportKey>`), released on upstream error so legitimate retries work.
- **Local dev & tests:** Automatically uses `createInMemorySharedStore()` when `NODE_ENV !== "production"` and Upstash credentials are unset, allowing realistic cross-instance concurrency tests in Vitest.
