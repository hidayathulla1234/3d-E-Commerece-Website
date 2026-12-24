# Supabase Setup Guide (Simple Step-by-Step)

Follow these steps once you are ready to connect your live database and authentication. **Never share or commit your `service_role` key or `.env` file.**

## 1. Create a Free Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and sign in (or create an account).
2. Click **New project**.
3. Choose your organization, name it `atelier-store`, set a strong **Database password** (save it in a password manager), and pick the closest region (e.g., **Mumbai / `ap-south-1`** for India).
4. Click **Create new project** and wait ~2 minutes for provisioning.

## 2. Find Your API Keys
1. In your Supabase project dashboard, open **Project Settings** (gear icon) → **API** (or **API Keys**).
2. Copy these three values:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon / public key** (safe for the browser)
   - **service_role / secret key** (**SECRET!** — server / Netlify Functions only!)

## 3. Add Keys to Your Local `.env`
1. Copy `.env.example` to `.env` in the root folder of this project.
2. Fill in the Supabase values (keep Cloudinary & Razorpay placeholders until Phases 4 & 5):
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_PUBLIC_KEY
   SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_SECRET_KEY
   ```
3. Restart `npm run dev` so Vite picks up the new `VITE_*` variables.

## 4. Run the SQL Migrations & Seed Data (in exact order)
Open **SQL Editor → New query** in your Supabase Dashboard. Run each file one at a time by pasting its contents and clicking **Run**:

1. `supabase/migrations/0001_schema.sql` — creates all tables, constraints, search index, and triggers (including `handle_new_user` and `prevent_profile_role_escalation`).
2. `supabase/migrations/0002_rls_policies.sql` — turns on Row Level Security on every table and sets customer/admin/public access policies.
3. `supabase/migrations/0003_rpc_functions.sql` — creates atomic stock, coupon, order reservation, payment confirmation, and admin inventory functions locked strictly to `service_role`.
4. `supabase/seed.sql` — inserts 4 categories, 24 realistic products (in INR paise), finish variants, and 3 sample coupons (`WELCOME10`, `STUDIO1500`, `ATELIER20`). Safe to re-run!

*(Alternative if you use the Supabase CLI: `npx supabase login`, `npx supabase link --project-ref YOUR_PROJECT_REF`, then `npx supabase db push`.)*

## 5. Configure Auth Redirect URLs
1. In Supabase Dashboard, go to **Authentication → URL Configuration**.
2. Set **Site URL** to `http://localhost:5173` (later change to your live Netlify domain, e.g., `https://your-store.netlify.app`).
3. Under **Redirect URLs**, add:
   - `http://localhost:5173/login`
   - `http://localhost:5173/reset-password`
   - `http://localhost:8888/login`
   - `http://localhost:8888/reset-password`
   - (Later add your live Netlify URLs here too.)
4. Optional for quick local testing: under **Authentication → Providers → Email**, you can temporarily turn off **Confirm email** while testing, then turn it back **on** before launch.

## 6. Create Your First Admin User (Safely)
Normal sign-ups always receive `role = 'customer'` — users can **never** make themselves admins through the frontend or API.

1. Start the app (`npm run dev`), go to `/register`, and sign up with your own email address.
2. Confirm your email if email confirmation is enabled.
3. Open **Supabase Dashboard → SQL Editor → New query**, replace the email below, and click **Run**:
   ```sql
   UPDATE public.profiles
      SET role = 'admin'
    WHERE lower(email) = lower('your-admin-email@example.com');
   ```
4. Sign out and sign back in on the site (or refresh). You will now see the **Admin** badge on `/profile` and access to `/admin`.

## 7. Quick Security Verification (After Adding Keys)
- Open **Table Editor** → verify all 18 tables exist and show the green **RLS enabled** shield.
- Sign in as a regular `customer` and test that `/admin` shows **Admin access required**.
- From browser DevTools console (or API test), verify `supabase.from('profiles').update({ role: 'admin' }).eq('id', '<your-id>')` is **rejected**.
- Verify `supabase.from('coupons').select('*')` returns zero rows to a non-admin customer.
