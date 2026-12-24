-- ============================================================================
-- ATELIER — Complete Unique Product Images Update (v5 — 64/64 Complete)
-- Non-destructive & idempotent: updates/inserts primary product_images rows
-- for the remaining 31 products so ALL 64 products have unique images with
-- zero duplicates anywhere on the storefront.
-- Run in Supabase Dashboard > SQL Editor.
-- ============================================================================

WITH image_updates(slug, url, alt_text) AS (
  VALUES
    ('shoes-everyday-sneaker',  '/images/products/shoes-everyday-sneaker.jpg',  'Everyday red and white athletic sneaker'),
    ('aero-knit-trainer',       '/images/products/aero-knit-trainer.jpg',       'Minimalist white athletic trainer sneaker'),
    ('merino-slip-loafer',      '/images/products/merino-slip-loafer.jpg',      'Low-top suede casual slip shoe'),
    ('architect-mule-01',       '/images/products/architect-mule-01.jpg',       'Beige minimalist slip-on studio shoe'),
    ('cotton-kurta-indigo',     '/images/products/cotton-kurta-indigo.jpg',     'Blue cotton button-up shirt'),
    ('leather-belt-reversible', '/images/products/leather-belt-reversible.jpg', 'Classic brown leather fashion accessory'),
    ('bluetooth-mini-speaker',  '/images/products/bluetooth-mini-speaker.jpg',  'Portable wireless Bluetooth speaker'),
    ('braided-usb-c-cable-2m',  '/images/products/braided-usb-c-cable-2m.jpg',  'Braided USB-C fast charging cable'),
    ('magnetic-phone-stand',    '/images/products/magnetic-phone-stand.jpg',    'Modern desk phone stand'),
    ('bamboo-desk-organizer',   '/images/products/bamboo-desk-organizer.jpg',   'Minimalist wooden desk organizer setup'),
    ('soy-wax-candle-cedar',    '/images/products/soy-wax-candle-cedar.jpg',    'Hand-poured scented soy wax candle in jar'),
    ('bedsheet-percale-queen',  '/images/products/bedsheet-percale-queen.jpg',  'Crisp cotton percale bedsheet set'),
    ('cotton-waffle-throw',     '/images/products/cotton-waffle-throw.jpg',     'Textured cotton waffle throw blanket'),
    ('ceramic-mug-pair',        '/images/products/ceramic-mug-pair.jpg',        'Matte ceramic coffee mug'),
    ('insulated-flask-750ml',   '/images/products/insulated-flask-750ml.jpg',   'Stainless steel insulated vacuum flask'),
    ('opal-sphere-pendant',     '/images/products/opal-sphere-pendant.jpg',     'Minimalist white pendant ceiling lamp'),
    ('prism-floor-column',      '/images/products/prism-floor-column.jpg',      'Modern minimalist floor lamp'),
    ('solstice-portable-lamp',  '/images/products/solstice-portable-lamp.jpg',  'Portable cordless studio table lamp'),
    ('studio-wall-sconce',      '/images/products/studio-wall-sconce.jpg',      'Architectural wall sconce lamp'),
    ('atelier-task-chair',      '/images/products/atelier-task-chair.jpg',      'Minimalist ergonomic studio task chair'),
    ('cantilever-studio-stool', '/images/products/cantilever-studio-stool.jpg', 'Solid wood minimalist studio stool'),
    ('plinth-ottoman-bench',    '/images/products/plinth-ottoman-bench.jpg',    'Sculptural wooden ottoman bench'),
    ('acoustic-desk-clock',     '/images/products/acoustic-desk-clock.jpg',     'Minimalist analog desk clock'),
    ('anodized-pen-dock',       '/images/products/anodized-pen-dock.jpg',       'Precision fountain pen and stationery dock'),
    ('modular-cable-tray',      '/images/products/modular-cable-tray.jpg',      'Clean desk cable management tray'),
    ('stoneware-carafe-set',    '/images/products/stoneware-carafe-set.jpg',    'Handcrafted stoneware ceramic carafe'),
    ('strategy-board-game',     '/images/products/strategy-board-game.jpg',     'Family strategy board game with pieces'),
    ('magnetic-tile-set-36',    '/images/products/magnetic-tile-set-36.jpg',    'Colorful geometric building tile set'),
    ('plush-studio-astronaut',  '/images/products/plush-studio-astronaut.jpg',  'Soft cotton plush toy'),
    ('solar-stem-rover-kit',    '/images/products/solar-stem-rover-kit.jpg',    'Miniature STEM build rover robot toy'),
    ('wooden-architect-blocks', '/images/products/wooden-architect-blocks.jpg', 'Natural wooden architectural building blocks')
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
