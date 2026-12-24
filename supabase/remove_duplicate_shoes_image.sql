-- ============================================================================
-- ATELIER — Remove last duplicate DB product_images row
-- Deletes only the duplicate image row on `shoes-everyday-sneaker` that was
-- reusing `variant-studio-runner.jpg`. Safe & non-destructive.
-- Run in Supabase Dashboard > SQL Editor.
-- ============================================================================

DELETE FROM public.product_images pi
USING public.products p
WHERE pi.product_id = p.id
  AND p.slug = 'shoes-everyday-sneaker'
  AND pi.url = '/images/products/variant-studio-runner.jpg';
