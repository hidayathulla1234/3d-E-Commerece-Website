import { Link } from 'react-router-dom';
import {
  ExternalLink,
  ShieldCheck,
  Truck,
  PackageCheck,
  CreditCard,
  Headphones,
  Sparkles,
  Store,
  ArrowRight,
} from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ASSET_CREDITS } from '@/data/siteContent';

const HIGHLIGHTS = [
  { stat: 'Fashion to Tech', label: 'Fashion, electronics, home, grocery, beauty and toys in one store' },
  { stat: 'Secure', label: 'Payments verified on the server, never in your browser' },
  { stat: 'Tracked', label: 'Follow every order from placement to delivery' },
  { stat: 'Fair rates', label: 'Shipping charged by weight, shown before you pay' },
];

const WHY_SHOP = [
  {
    icon: ShieldCheck,
    title: 'Safe and secure payments',
    text: 'Payments are processed through Razorpay. Prices, discounts and totals are checked on our servers, so what you see is what you pay.',
  },
  {
    icon: Truck,
    title: 'Transparent delivery',
    text: 'Shipping is calculated from the weight of your items and shown in your cart before checkout. No surprise charges at the last step.',
  },
  {
    icon: PackageCheck,
    title: 'Real-time order tracking',
    text: 'Track every order from confirmation to delivery from your order history page.',
  },
  {
    icon: CreditCard,
    title: 'Easy checkout',
    text: 'Save your addresses, apply coupons and pay in a few taps on any device.',
  },
  {
    icon: Sparkles,
    title: 'Curated products',
    text: 'Every product has clear photos, honest descriptions, ratings and reviews from real customers.',
  },
  {
    icon: Headphones,
    title: 'Helpful support',
    text: 'Questions about an order or a product? Our team is a message away on the contact page.',
  },
];

const STEPS = [
  { step: '01', title: 'Browse', text: 'Search or filter by category, price and rating.' },
  { step: '02', title: 'Add to cart', text: 'See item prices and shipping before you commit.' },
  { step: '03', title: 'Pay securely', text: 'Complete checkout with verified online payment.' },
  { step: '04', title: 'Track', text: 'Follow your order until it reaches your door.' },
];

export function AboutPage() {
  return (
    <>
      <SEO
        title="About Us"
        path="/about"
        description="Learn about ATELIER, an online store for fashion, electronics, home and everyday essentials with secure payments and tracked delivery."
      />
      <article className="mx-auto max-w-5xl px-4 py-20 sm:px-6 md:py-28 lg:px-8">
        {/* Hero */}
        <header className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
            About ATELIER
          </p>
          <h1 className="mt-2 text-balance text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-5xl">
            Everything you need, shopped with confidence.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
            ATELIER is an online store built for people who want a simple, trustworthy way to
            shop. We bring together fashion, electronics, home essentials and more, with clear
            prices, secure payments and delivery you can follow.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition hover:opacity-90"
            >
              Start shopping
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-medium text-foreground transition hover:bg-surface"
            >
              Contact us
            </Link>
          </div>
        </header>

        {/* Highlights */}
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((item) => (
            <div
              key={item.stat}
              className="rounded-2xl border border-border bg-surface p-6 shadow-card"
            >
              <p className="text-xl font-semibold tracking-[-0.03em] text-foreground">
                {item.stat}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{item.label}</p>
            </div>
          ))}
        </div>

        <Separator className="my-16" />

        {/* Our story */}
        <section className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
              Our story
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
              A store built on trust
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              We started ATELIER with one idea: online shopping should feel clear and fair. That
              means honest product details, prices that do not change at checkout, and an order
              you can follow every step of the way.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Our store is built with modern technology so pages load quickly, work smoothly on
              phones, and keep your account and payments protected.
            </p>
          </div>
          <div className="rounded-3xl border border-border bg-surface p-8 shadow-card">
            <Store className="h-8 w-8 text-accent" />
            <h3 className="mt-4 text-lg font-semibold text-foreground">Our mission</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              To make quality products easy to find, easy to buy and easy to trust for every
              customer, on every device.
            </p>
          </div>
        </section>

        <Separator className="my-16" />

        {/* Why shop */}
        <section>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
            Why shop with us
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
            Shopping that feels simple
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_SHOP.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl border border-border bg-surface p-6 shadow-card"
              >
                <Icon className="h-6 w-6 text-accent" />
                <h3 className="mt-4 text-sm font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <Separator className="my-16" />

        {/* How it works */}
        <section>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
            How it works
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
            From cart to doorstep in four steps
          </h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <li
                key={s.step}
                className="rounded-2xl border border-border bg-surface p-6 shadow-card"
              >
                <span className="text-xs font-semibold tabular-nums text-accent">{s.step}</span>
                <h3 className="mt-2 text-sm font-semibold text-foreground">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <Separator className="my-16" />

        {/* Help links */}
        <section className="rounded-3xl border border-border bg-surface p-8 shadow-card sm:p-10">
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">
            Need help?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Find quick answers in our FAQ, read how we handle your data, or write to us.
          </p>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-accent">
            <Link to="/faq" className="hover:underline">FAQ</Link>
            <Link to="/contact" className="hover:underline">Contact us</Link>
            <Link to="/privacy-policy" className="hover:underline">Privacy Policy</Link>
            <Link to="/terms" className="hover:underline">Terms and Conditions</Link>
          </div>
        </section>

        <Separator className="my-16" />

        {/* Credits */}
        <section id="credits" className="scroll-mt-24">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
            Open Licensing
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
            3D Asset Attribution Credits
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            The 3D models on our product pages come from verified free, license-safe sources
            (CC0 Public Domain or CC BY 4.0). Attributions for CC BY 4.0 assets appear below.
          </p>

          <div className="mt-8 space-y-4">
            {ASSET_CREDITS.map((credit) => (
              <div
                key={credit.name}
                className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 shadow-card sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground">{credit.name}</h3>
                    <Badge variant="secondary">{credit.license}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{credit.author}</p>
                  <p className="text-xs text-tertiary">{credit.note}</p>
                </div>
                <a
                  href={credit.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                >
                  {credit.sourceLabel}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>
        </section>
      </article>
    </>
  );
}