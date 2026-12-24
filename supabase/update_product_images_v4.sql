-- ============================================================================
-- ATELIER — Unique 3D Studio Product Images Update (v4 — Fashion 3D Batch)
-- Non-destructive & idempotent: updates/inserts primary product_images URLs
-- for Saree (upgrading SVG to photorealistic 3D render), Canvas Tote,
-- Linen Blend Shirt, and Fleece Hoodie.
-- Run in Supabase Dashboard > SQL Editor.
-- ============================================================================

WITH image_updates(slug, url, alt_text) AS (
  VALUES
    ('saree-crimson-silk',   '/images/products/saree-crimson-silk.jpg',   'Folded deep crimson silk saree with brushed-gold zari border'),
    ('canvas-tote-everyday', '/images/products/canvas-tote-everyday.jpg', 'Natural ecru heavy canvas tote bag with charcoal cotton handles'),
    ('linen-blend-shirt',    '/images/products/linen-blend-shirt.jpg',    'Sand-beige breathable linen-blend button-down shirt'),
    ('fleece-hoodie-slate',  '/images/products/fleece-hoodie-slate.jpg',  'Minimalist slate-gray heavyweight cotton fleece pullover hoodie')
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
