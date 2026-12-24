-- ============================================================================
-- ATELIER — Unique 3D Studio Product Images Update (v3)
-- Non-destructive & idempotent: updates/inserts primary product_images URLs
-- for Grocery and Beauty products so no two products share the same image.
-- Run in Supabase Dashboard > SQL Editor.
-- ============================================================================

WITH image_updates(slug, url, alt_text) AS (
  VALUES
    ('chikmagalur-arabica-coffee', '/images/products/chikmagalur-arabica-coffee.jpg', 'Matte charcoal and kraft Chikmagalur Arabica coffee pouch with roasted beans'),
    ('california-almonds-500g',    '/images/products/california-almonds-500g.jpg',    'Cream kraft pouch of whole roasted California almonds'),
    ('raw-forest-honey-500g',      '/images/products/raw-forest-honey-500g.jpg',      'Clear faceted glass jar of amber wild forest honey with wooden dipper'),
    ('rolled-oats-1kg',            '/images/products/rolled-oats-1kg.jpg',            'Minimalist cream cardboard canister of organic rolled oats'),
    ('kashmiri-kahwa-mix',         '/images/products/kashmiri-kahwa-mix.jpg',         'Emerald-green and gold tea caddy for Kashmiri Kahwa with cardamom and saffron'),
    ('matte-spf50-sunscreen',      '/images/products/matte-spf50-sunscreen.jpg',      'Minimalist matte white SPF 50 sunscreen squeeze tube with amber flip cap'),
    ('niacinamide-moisturizer',    '/images/products/niacinamide-moisturizer.jpg',    'Frosted white ceramic niacinamide moisturizer jar with cream lid'),
    ('rosemary-scalp-oil',         '/images/products/rosemary-scalp-oil.jpg',         'Dark forest-green glass rosemary hair oil dropper bottle with rosemary sprig'),
    ('hydrating-lip-balm',         '/images/products/hydrating-lip-balm.jpg',         'Matte blush-coral aluminum lip balm tube beside its cap')
),
updated AS (
  UPDATE public.product_images pi
  SET url = u.url,
      alt_text = u.alt_text,
      is_primary = true
  FROM image_updates u
  JOIN public.products p ON p.slug = u.slug
  WHERE pi.product_id = p.id
    AND pi.sort_order = 1
  RETURNING pi.product_id
)
INSERT INTO public.product_images (product_id, url, alt_text, is_primary, sort_order)
SELECT p.id, u.url, u.alt_text, true, 1
FROM image_updates u
JOIN public.products p ON p.slug = u.slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.product_images pi WHERE pi.product_id = p.id
);
