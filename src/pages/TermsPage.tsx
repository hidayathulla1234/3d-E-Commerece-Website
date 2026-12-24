import { SEO } from '@/components/seo/SEO';

const SECTIONS = [
  {
    title: '1. Pricing & Server Verification',
    body: 'All product prices are displayed in Indian Rupees (INR). Final order totals — including coupon discounts, applicable GST, and shipping charges — are verified and recalculated on the server before payment initiation.',
  },
  {
    title: '2. Razorpay Test Mode Notice',
    body: 'While running in test mode, no real funds are debited and orders are simulated for verification purposes. Production live mode requires separate Razorpay merchant activation.',
  },
  {
    title: '3. Inventory & Reservations',
    body: 'Items are reserved temporarily when checkout begins. If a payment fails, is cancelled, or times out, reserved inventory is released automatically back into catalog availability.',
  },
  {
    title: '4. Order Cancellations & Refunds',
    body: 'Unshipped orders may be cancelled through support. Approved refunds are logged against the original order and payment identifier to prevent duplicate processing.',
  },
  {
    title: '5. 3D Asset Licenses',
    body: 'Third-party .glb models featured in the interactive viewer remain governed by their respective CC0 1.0 or CC BY 4.0 licenses as credited on the About page.',
  },
] as const;

export function TermsPage() {
  return (
    <>
      <SEO
        title="Terms of Sale"
        path="/terms"
        description="Terms governing pricing, Razorpay checkout, reservations, cancellations, and refunds at ATELIER."
      />
      <article className="mx-auto max-w-3xl px-4 py-20 sm:px-6 md:py-28 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
          Legal
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-5xl">
          Terms of Sale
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
