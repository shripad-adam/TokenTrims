# TokenTrims — Deployment Guide (`DEPLOYMENT.md`)

**Milestone:** Day 3 — Dashboard, Report Management, Email Integration and Quality Assurance  
**Target Platform:** Vercel (Next.js App Router inside `client/`)

---

## 1. Repository Connection (Vercel)

1. Import `https://github.com/shripad-adam/TokenTrims.git` into Vercel.
2. Set **Root Directory** to `client`.
3. Framework Preset: **Next.js**.
4. Build Command: `npm run build` (default).
5. Install Command: `npm install` (default).

---

## 2. Required Environment Variables

Configure in **Vercel Project Settings → Environment Variables** (never commit secrets):

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Client + Server | Firebase Web SDK API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Client + Server | Firebase Auth domain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Client + Server | Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Client + Server | Firebase storage bucket |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Client + Server | Firebase sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Client + Server | Firebase app ID |
| `LLM_API_KEY` | **Server only** | Google Gemini API key for `/api/extract` |
| `LLM_MODEL` | **Server only** | `gemini-flash-lite-latest` (verified active model) |
| `LLM_API_BASE_URL` | **Server only** | `https://generativelanguage.googleapis.com/v1beta` (`/openai` auto-appended by route) |
| `RESEND_API_KEY` | **Server only** | Resend API key for `/api/send-report` |
| `RESEND_FROM_EMAIL` | **Server only** | `onboarding@resend.dev` for dev/testing; verified domain sender for unrestricted production email |
| `UPSTASH_REDIS_REST_URL` | **Server only (Required in prod)** | Upstash Redis REST URL for shared `$5/day` spend cap, rate limits & duplicate email locks |
| `UPSTASH_REDIS_REST_TOKEN` | **Server only (Required in prod)** | Upstash Redis REST Bearer token (fails closed HTTP `503` in prod if unset) |
| `NEXT_PUBLIC_APP_URL` | Production | Set to `https://token-trims.vercel.app` for links inside emailed reports |

---

## 3. Firebase & Firestore Security Rules Deployment

1. Install Firebase CLI if needed: `npm install -g firebase-tools`.
2. Authenticate: `firebase login`.
3. Deploy rules from repository root:
   ```bash
   firebase deploy --only firestore:rules
   ```
4. Verify in Firebase Console that `reports` restricts `list` to `resource.data.isPublic == true && request.query.limit == 1` and `leads` / `optimizationReports` remain locked down.

---

## 4. Resend Domain & Sender Configuration

> **Testing restriction:** `onboarding@resend.dev` can only send emails to the verified email address registered on your Resend account. For unrestricted delivery to any user, a verified custom domain is required.

1. Create an account at https://resend.com and add your sending domain.
2. Add the DNS records (SPF, DKIM, optional DMARC) provided by Resend.
3. Wait until the domain status is **Verified**.
4. Set `RESEND_FROM_EMAIL` to an address on that verified domain and generate a scoped `RESEND_API_KEY`.

---

## 5. Production Verification Checklist

- [ ] `/` landing page loads cleanly on desktop and mobile.
- [ ] `/analyze` validates workloads, extracts via `/api/extract` (or gracefully falls back when unconfigured).
- [ ] Clicking **Confirm Workloads & Calculate Savings** persists snapshot and opens `/results`.
- [ ] **Save Report** and **Share Report** persist to Firestore and generate `/report/[publicId]`.
- [ ] Opening `/report/[publicId]` in an incognito browser renders the read-only shared report; invalid/expired IDs show **Report Unavailable**.
- [ ] **Send My Report** delivers the HTML + plain-text email via Resend.
- [ ] GitHub Actions workflow `.github/workflows/ci.yml` passes on `main`.

---

## 6. Troubleshooting

- **AI extraction returns `503`:** Confirm `LLM_API_KEY` is set in Vercel server env vars (not prefixed with `NEXT_PUBLIC_`) and redeploy.
- **Report save returns `503`:** Verify all 6 `NEXT_PUBLIC_FIREBASE_*` variables are configured.
- **Email returns `502` / `RESEND_ERROR`:** Confirm `RESEND_FROM_EMAIL` belongs to a verified domain in Resend.
