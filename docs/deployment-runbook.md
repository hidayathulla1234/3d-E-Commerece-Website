# ATELIER — Production Deployment & Handover Runbook

## 1. Pre-Push Git Safety Check

Before pushing to GitHub, verify no secrets or archived prototype files are staged:
```bash
git status
git check-ignore .env legacy/
```
Both `.env` and `legacy/` are excluded by `.gitignore`.

---

## 2. Deploy to Netlify

1. Push the repository to GitHub (`main` branch).
2. In **Netlify Dashboard → Add new site → Import an existing project**, connect your GitHub repo.
3. Build settings are pre-configured in `netlify.toml`:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Functions directory:** `netlify/functions`
4. In **Site configuration → Environment variables**, add:

### Public Variables (`VITE_*` — bundled into frontend)
- `VITE_SITE_URL` = `https://your-site.netlify.app` (or your custom domain)
- `VITE_SUPABASE_URL` = `https://YOUR_PROJECT_REF.supabase.co`
- `VITE_SUPABASE_ANON_KEY` = your Supabase `sb_publishable_...` (or `anon`) key
- `VITE_PAYMENT_MODE` = `mock` (switch to `razorpay` once Razorpay Test/Live keys are added)
- `VITE_RAZORPAY_KEY_ID` = `rzp_test_...` *(when using Razorpay)*
- `VITE_CLOUDINARY_CLOUD_NAME` = your Cloudinary cloud name *(when using Cloudinary)*

### Server-Only Variables (Netlify Functions v2 ONLY — NEVER prefix with `VITE_`)
- `SUPABASE_URL` = `https://YOUR_PROJECT_REF.supabase.co`
- `SUPABASE_SERVICE_ROLE_KEY` = your `sb_secret_...` / `service_role` key
- `PAYMENT_MODE` = `mock` (or `razorpay`)
- `RAZORPAY_KEY_ID` = `rzp_test_...` *(when using Razorpay)*
- `RAZORPAY_KEY_SECRET` = your Razorpay key secret *(when using Razorpay)*
- `RAZORPAY_WEBHOOK_SECRET` = your Razorpay webhook secret *(when using Razorpay)*
- `CLOUDINARY_API_KEY` = your Cloudinary API key *(when using Cloudinary)*
- `CLOUDINARY_API_SECRET` = your Cloudinary API secret *(when using Cloudinary)*

---

## 3. Post-Deploy Service Configuration

1. **Supabase Auth URLs:**
   - Open **Supabase Dashboard → Authentication → URL Configuration**.
   - Update **Site URL** to `https://your-site.netlify.app` (or custom domain).
   - Add `https://your-site.netlify.app/login` and `https://your-site.netlify.app/reset-password` to **Redirect URLs**.
   - Ensure **Confirm email** is turned **ON** for production.
2. **SEO `robots.txt` & `sitemap.xml`:**
   - Replace `https://example.com` in `public/robots.txt` and `public/sitemap.xml` with your live production domain.
3. **Razorpay Webhook (when `PAYMENT_MODE=razorpay`):**
   - In Razorpay Dashboard → **Account & Settings → Webhooks**, point **Webhook URL** to `https://your-site.netlify.app/api/webhooks/razorpay` with events `payment.captured`, `order.paid`, and `payment.failed`.

---

## 4. Custom Domain & HTTPS

1. In **Netlify → Domain management → Add a domain**, enter your custom domain.
2. Point your DNS (`CNAME` for `www` → `your-site.netlify.app`, and `ALIAS` / `ANAME` / Netlify DNS for the apex domain).
3. Netlify automatically provisions a **Let's Encrypt TLS certificate** and enforces HTTPS (backed by HSTS in `netlify.toml`).

---

## 5. Live Smoke Test Checklist

- [ ] Visit `/` (desktop & mobile, Light & Dark modes) — confirm Hero 3D & Featured Objects load cleanly.
- [ ] Browse `/shop`, filter `3D Viewer Ready`, and test `/product/variant-studio-runner` finish switching.
- [ ] Test `/contact` submission and verify the message appears in `/admin/messages` (signed in as admin).
- [ ] Verify `/admin` blocks non-admin customer accounts (`Admin access required`).
- [ ] Complete a test checkout (Mock Mode or Razorpay Test Mode) and verify receipt, Order History, and Order Tracking.
