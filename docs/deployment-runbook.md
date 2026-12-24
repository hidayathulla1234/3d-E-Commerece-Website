# ATELIER — Production Deployment & Security Runbook

## 1. Pre-Push Git Safety Check

Before pushing to GitHub, verify no `.env` files or secrets are tracked:
```bash
git status
git ls-files | grep -E "^\.env"
git check-ignore .env legacy/
```
Only `.env.example` (containing obvious `your_*_here` placeholders) may be tracked. Both `.env` and `legacy/` are excluded by `.gitignore`.

---

## 2. Netlify Build & `netlify.toml` Verification

`netlify.toml` is pre-configured with:
- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Functions directory:** `netlify/functions` (bundled with `esbuild`)
- **SPA redirect:** `from = "/*"`, `to = "/index.html"`, `status = 200`, `force = false` (so `/api/*` Netlify Functions take precedence)
- **Secrets scanning:** `SECRETS_SCAN_OMIT_KEYS = "PAYMENT_MODE,VITE_PAYMENT_MODE,VITE_SITE_URL,VITE_CLOUDINARY_CLOUD_NAME"`
  - Scanning remains **enabled**; real secrets (`RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `CLOUDINARY_API_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`) are **never** omitted.

---

## 3. Environment Variables to Add in Netlify (Names Only)

In **Netlify Dashboard → Site configuration → Environment variables**, add:

### Public Frontend Variables (`VITE_*` — bundled into browser output; never store secrets here)
| Variable Name | Notes |
| --- | --- |
| `VITE_SITE_URL` | Your live HTTPS URL (e.g., `https://your-site.netlify.app`) |
| `VITE_SUPABASE_URL` | Public Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Public Supabase anon/publishable key (protected by RLS) |
| `VITE_PAYMENT_MODE` | `razorpay` in production (`mock` is blocked in production) |
| `VITE_RAZORPAY_KEY_ID` | Public Razorpay Key ID (`rzp_test_...` or `rzp_live_...`) |
| `VITE_CLOUDINARY_CLOUD_NAME` | Optional public Cloudinary cloud name |

### Server-Only Secret Variables (Netlify Functions v2 ONLY — NEVER prefix with `VITE_`)
| Variable Name | Notes |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL for admin server calls |
| `SUPABASE_SERVICE_ROLE_KEY` | **SECRET** — bypasses RLS; server-only |
| `PAYMENT_MODE` | `razorpay` in production (`mock` only works in local dev & deploy previews) |
| `RAZORPAY_KEY_ID` | Razorpay Key ID matching `VITE_RAZORPAY_KEY_ID` |
| `RAZORPAY_KEY_SECRET` | **SECRET** — required for order creation & HMAC verification |
| `RAZORPAY_WEBHOOK_SECRET` | **SECRET** — required for raw-body webhook HMAC verification |
| `CLOUDINARY_API_KEY` | Optional Cloudinary API key (server-only signing) |
| `CLOUDINARY_API_SECRET` | **SECRET** — optional Cloudinary signing secret (server-only) |

> **Fail-safe behavior:** In production (`CONTEXT=production`), if `PAYMENT_MODE=mock`, checkout is blocked with a **"Payments not configured yet"** message. If `RAZORPAY_KEY_SECRET` or `RAZORPAY_WEBHOOK_SECRET` is missing or a placeholder, payment and webhook functions fail closed with HTTP `503` and process nothing.

---

## 4. Switching to Razorpay (Test Mode → Live Mode)

1. Generate **Test Mode** API keys in **Razorpay Dashboard → Account & Settings → API Keys**.
2. Set `PAYMENT_MODE=razorpay`, `VITE_PAYMENT_MODE=razorpay`, `RAZORPAY_KEY_ID`, `VITE_RAZORPAY_KEY_ID`, and `RAZORPAY_KEY_SECRET` in Netlify Environment Variables.
3. Configure the webhook in **Razorpay Dashboard → Account & Settings → Webhooks**:
   - **Webhook URL:** `https://your-site.netlify.app/api/webhooks/razorpay`
   - **Secret:** Generate a strong random secret and save the exact same value as `RAZORPAY_WEBHOOK_SECRET` in Netlify.
   - **Events:** `payment.captured`, `order.paid`, `payment.failed`
4. Trigger a **Redeploy** in Netlify so `VITE_*` variables are rebuilt into `dist/`.
5. Complete a Test Mode order (e.g. UPI `success@razorpay` and `failure@razorpay`), verify webhook delivery, Order History, and stock deduction.
6. After KYC approval, swap the Test keys for **Live Mode** keys (`rzp_live_...`), configure a Live Mode webhook + `RAZORPAY_WEBHOOK_SECRET`, and redeploy.

---

## 5. Post-Deploy Service Checklist

- [ ] **Supabase Auth URLs:** Set **Site URL** to `https://your-site.netlify.app` and add `https://your-site.netlify.app/**` to **Redirect URLs**. Turn **Confirm email** ON for production.
- [ ] **SEO URLs:** Replace `https://example.com` in `public/robots.txt` and `public/sitemap.xml` with your live domain.
- [ ] **Live Smoke Test:** Verify `/`, `/shop`, `/product/...`, `/cart`, `/checkout`, `/admin` role guard, and `/contact` submission.
