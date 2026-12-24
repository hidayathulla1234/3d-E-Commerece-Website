# Payment Setup Guide — Mock Mode & Razorpay Test Mode

ATELIER supports two server-controlled payment modes via `PAYMENT_MODE`:

- **`mock` (Default):** Runs the full server-side pricing, coupon, GST, shipping, atomic stock reservation, HMAC verification, and order status pipeline without requiring any Razorpay account or API keys.
- **`razorpay`:** Uses Razorpay Checkout + Razorpay Orders REST API + raw-body webhook verification.

---

## 1. Using Mock Mode (No Razorpay Keys Needed)

1. Ensure `.env` has (or omit `PAYMENT_MODE` to default to `mock`):
   ```env
   PAYMENT_MODE=mock
   VITE_PAYMENT_MODE=mock
   ```
2. On `/checkout`, click **Continue to Test Payment**.
3. The **Test payment (Mock Mode)** dialog gives three outcomes — all hitting the real Netlify Functions and atomic PostgreSQL RPCs:
   - **Pay Successfully** → verifies server-signed mock HMAC via `/api/checkout/verify-payment`, confirms the order, deducts `stock_qty` & `reserved_qty`, clears your bag, and opens `/order/success/:orderNumber`.
   - **Fail Payment** → calls `/api/checkout/cancel-order` (`reason: "failed"`), releases reserved stock and restores any coupon redemption, keeps your bag intact, and displays retry instructions.
   - **Cancel** → calls `/api/checkout/cancel-order` (`reason: "cancelled"`), releases reserved stock, and keeps your bag intact.

---

## 2. Switching to Razorpay Test Mode Later

1. Create a free account at [https://razorpay.com](https://razorpay.com) and switch the dashboard toggle to **Test Mode**.
2. Go to **Account & Settings → API Keys → Generate Test Key**:
   - Copy **Key Id** (`rzp_test_...`) and **Key Secret**.
3. Update your local `.env` (and Netlify Dashboard → **Environment variables** in production):
   ```env
   PAYMENT_MODE=razorpay
   VITE_PAYMENT_MODE=razorpay
   VITE_RAZORPAY_KEY_ID=rzp_test_YOUR_KEY_ID
   RAZORPAY_KEY_ID=rzp_test_YOUR_KEY_ID
   RAZORPAY_KEY_SECRET=YOUR_RAZORPAY_KEY_SECRET
   ```
   > **Security rule:** Never prefix `RAZORPAY_KEY_SECRET` or `RAZORPAY_WEBHOOK_SECRET` with `VITE_`. They must stay strictly server-side inside Netlify Functions.
4. Configure the Razorpay Webhook:
   - In Razorpay Dashboard → **Account & Settings → Webhooks → Add New Webhook**:
     - **Webhook URL:** `https://your-site.netlify.app/api/webhooks/razorpay`
     - **Secret:** generate a strong random secret and paste it into `RAZORPAY_WEBHOOK_SECRET`.
     - **Active Events:** `payment.captured`, `order.paid`, `payment.failed`.
5. Restart your dev server so Vite and Netlify Functions pick up the new environment variables.
