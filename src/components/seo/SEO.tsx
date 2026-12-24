import { useEffect } from 'react';
import { publicEnv } from '@/lib/env';

interface SEOProps {
  title: string;
  description?: string;
  path?: string;
  noIndex?: boolean;
  jsonLd?: Record<string, unknown>;
}

const DEFAULT_DESCRIPTION =
  'ATELIER — Sculptural seating, studio lighting, architectural footwear, and everyday design objects explored in interactive 3D.';

export function SEO({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  noIndex = false,
  jsonLd,
}: SEOProps) {
  const fullTitle =
    title === 'ATELIER' ? 'ATELIER — Objects in Dimension' : `${title} · ATELIER`;
  const canonicalUrl = path
    ? `${publicEnv.siteUrl.replace(/\/$/, '')}${path}`
    : undefined;

  useEffect(() => {
    document.title = fullTitle;

    const setMeta = (
      selector: string,
      attr: string,
      value: string,
      createAttrs: Record<string, string>,
    ) => {
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        Object.entries(createAttrs).forEach(([k, v]) => el!.setAttribute(k, v));
        document.head.appendChild(el);
      }
      el.setAttribute(attr, value);
    };

    setMeta('meta[name="description"]', 'content', description, {
      name: 'description',
    });
    setMeta('meta[property="og:title"]', 'content', fullTitle, {
      property: 'og:title',
    });
    setMeta('meta[property="og:description"]', 'content', description, {
      property: 'og:description',
    });
    setMeta('meta[property="og:type"]', 'content', 'website', {
      property: 'og:type',
    });
    setMeta('meta[name="twitter:card"]', 'content', 'summary_large_image', {
      name: 'twitter:card',
    });
    setMeta('meta[name="twitter:title"]', 'content', fullTitle, {
      name: 'twitter:title',
    });
    setMeta('meta[name="twitter:description"]', 'content', description, {
      name: 'twitter:description',
    });
    setMeta('meta[name="robots"]', 'content', noIndex ? 'noindex,nofollow' : 'index,follow', {
      name: 'robots',
    });

    if (canonicalUrl) {
      let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = canonicalUrl;
      setMeta('meta[property="og:url"]', 'content', canonicalUrl, {
        property: 'og:url',
      });
    }
  }, [fullTitle, description, canonicalUrl, noIndex]);

  useEffect(() => {
    if (!jsonLd) return;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [jsonLd]);

  return null;
}
