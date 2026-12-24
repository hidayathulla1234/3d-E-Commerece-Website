import { SEO } from '@/components/seo/SEO';

const SECTIONS = [
  {
    title: '1. Data We Collect',
    body: 'When you create an account, place an order, or submit a contact inquiry, we collect only the details needed to fulfill your request: name, email address, phone number, shipping address, and order history.',
  },
  {
    title: '2. Authentication & Storage',
    body: 'Account authentication and order data are stored in Supabase (PostgreSQL) protected by Row Level Security so users can access only their own records. Payment card details are never stored on our servers.',
  },
  {
    title: '3. Payment Processing',
    body: 'Payments are processed via Razorpay. During checkout, your order amount is calculated server-side and transmitted securely to Razorpay. We retain only non-sensitive payment and order identifiers for verification and reconciliation.',
  },
  {
    title: '4. Media Delivery',
    body: 'Product photography is optimized and delivered through Cloudinary. Standard network request metadata (such as IP address and browser user agent) may be processed by our hosting and CDN providers for security and performance.',
  },
  {
    title: '5. Your Controls',
    body: 'You can update your profile and saved addresses from your Account page, or request data deletion via our Contact form.',
  },
] as const;

export function PrivacyPolicyPage() {
  return (
    <>
      <SEO
        title="Privacy Policy"
        path="/privacy"
        description="How ATELIER handles account, shipping, media, and Razorpay payment data."
      />
      <article className="mx-auto max-w-3xl px-4 py-20 sm:px-6 md:py-28 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
          Legal
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-5xl">
          Privacy Policy
        </h1>
        <p className="mt-3 text-xs text-tertiary">Last updated: December 2026</p>
        <div className="mt-10 space-y-8">
          {SECTIONS.map((s) => (
            <section key={s.title} className="space-y-2">
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground">
                {s.title}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </section>
          ))}
        </div>
      </article>
    </>
  );
}
