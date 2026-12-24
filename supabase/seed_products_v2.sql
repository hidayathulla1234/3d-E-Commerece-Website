-- ============================================================================
-- ATELIER E-Commerce — Seed v2: 40 Indian Marketplace Products + Weight Slabs
-- Safe, additive & idempotent. Does NOT delete existing data or admin users.
-- Run AFTER 0004_weight_shipping.sql in Supabase SQL Editor.
-- ============================================================================

-- 1. Ensure 6 Marketplace Categories exist (preserving existing Seating/Lighting/Footwear/Studio Objects)
INSERT INTO public.categories (name, slug, description, sort_order, is_active) VALUES
  ('Fashion', 'fashion', 'Handloom sarees, everyday footwear, tailored utility jackets, and breathable apparel.', 5, true),
  ('Electronics', 'electronics', 'Wireless ANC headphones, fast power banks, mechanical keyboards, and smart wearables.', 6, true),
  ('Home and Living', 'home-and-living', 'Linen cushion covers, ceramic tableware, cotton throws, and calm interior accents.', 7, true),
  ('Grocery', 'grocery', 'Cold-pressed cooking oils, single-estate teas, specialty coffee, and pantry staples.', 8, true),
  ('Beauty', 'beauty', 'Botanical serums, mineral sunscreens, clay masks, and daily skin essentials.', 9, true),
  ('Toys', 'toys', 'Mini quadcopter drones, wooden building blocks, STEM kits, and family board games.', 10, true)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  is_active = true;

-- 2. Insert 40 Products (8 exact-price items + 32 curated Indian marketplace items)
-- All prices in integer paise (₹299 = 29900).
WITH cat AS (
  SELECT id, slug FROM public.categories
)
INSERT INTO public.products (
  category_id, sku, slug, name, short_description, description,
  price_paise, compare_at_price_paise, tax_rate_bps,
  stock_qty, low_stock_threshold, is_active, is_featured, is_hero_3d,
  popularity_score, avg_rating, review_count, weight_slab, specs
) VALUES
  -- ========================================================================
  -- 8 EXACT REQUESTED PRODUCTS
  -- ========================================================================
  (
    (SELECT id FROM cat WHERE slug = 'fashion'),
    'MKT-FSH-001', 'saree-crimson-silk', 'Saree',
    'Lightweight crimson woven silk-blend saree with zari border.',
    'Graceful everyday and festive drape woven in breathable silk-blend yarns with a subtle gold zari border and matching unstitched blouse piece.',
    29900, 59900, 500, 65, 10, true, true, false, 95, 4.72, 142, 'under_500g',
    '{"fabric":"Silk-cotton blend","length":"5.5 m + 0.8 m blouse","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'grocery'),
    'MKT-GRC-001', 'cooking-oil-1l', 'Cooking Oil',
    'Cold-pressed 1L cooking oil in UV-protected glass bottle.',
    'Unrefined, naturally filtered cooking oil pressed at low temperatures to preserve nutrients, mild aroma, and high smoke-point versatility.',
    24900, 29900, 500, 90, 15, true, false, false, 91, 4.68, 210, '1kg_2kg',
    '{"volume":"1 Litre","extraction":"Cold-pressed","weight_slab":"1kg – 2kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'home-and-living'),
    'MKT-HOM-001', 'cushion-cover-linen', 'Cushion Cover',
    'Textured sage & cream woven linen square cushion cover (16×16 in).',
    'Heavy-gauge slub linen cushion cover with concealed brass zipper and reinforced piped seams that soften naturally with every wash.',
    80000, 109900, 1200, 48, 8, true, false, false, 84, 4.78, 56, 'under_500g',
    '{"size":"40 × 40 cm (16 × 16 in)","material":"100% European flax linen","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'electronics'),
    'MKT-ELC-001', 'power-bank-10000mah', 'Power Bank',
    '10,000mAh 22.5W fast-charging aluminum USB-C power bank.',
    'Pocket-friendly anodized aluminum power bank featuring dual USB-C PD + USB-A outputs, digital charge indicator, and multi-layer surge protection.',
    99900, 149900, 1800, 54, 10, true, true, false, 93, 4.75, 189, '500g_1kg',
    '{"capacity":"10,000 mAh","output":"22.5W USB-C PD","weight_slab":"500g – 1kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'fashion'),
    'MKT-FSH-002', 'shoes-everyday-sneaker', 'Shoes',
    'Breathable knit everyday walking and lifestyle shoes.',
    'Featherlight cushioned midsole paired with a knitted upper and non-slip rubber tread built for all-day city commutes.',
    70000, 119900, 1200, 42, 8, true, false, false, 88, 4.64, 98, '500g_1kg',
    '{"upper":"Engineered knit","sole":"Cushioned EVA + rubber","weight_slab":"500g – 1kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'fashion'),
    'MKT-FSH-003', 'jacket-utility-overshirt', 'Jacket',
    'Structured cotton twill utility jacket with twin chest pockets.',
    'Mid-weight brushed cotton twill layer cut in a relaxed boxy fit with matte snap buttons and reinforced elbows for crisp year-round layering.',
    99900, 169900, 1200, 30, 6, true, true, false, 89, 4.81, 74, '1kg_2kg',
    '{"fabric":"100% brushed cotton twill","fit":"Relaxed","weight_slab":"1kg – 2kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'toys'),
    'MKT-TOY-001', 'toy-drone-mini', 'Toy Drone',
    'Indoor-safe mini quadcopter drone with 360° prop guards.',
    'Beginner-friendly headless-mode mini drone with altitude hold, one-key takeoff/landing, and full propeller guards for safe indoor flight.',
    99900, 149900, 1800, 26, 5, true, true, false, 90, 4.62, 63, '500g_1kg',
    '{"flight_time":"12 mins per battery","safety":"Full 360° prop guards","weight_slab":"500g – 1kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'electronics'),
    'MKT-ELC-002', 'headphones-wireless-anc', 'Headphones',
    'Over-ear wireless Bluetooth headphones with 40-hour battery.',
    'Plush memory-foam earcups, 40mm dynamic drivers, hybrid noise isolation, and low-latency USB-C fast charging.',
    95000, 159900, 1800, 38, 7, true, true, false, 94, 4.84, 234, '500g_1kg',
    '{"battery":"Up to 40 hours","connectivity":"Bluetooth 5.3 + AUX","weight_slab":"500g – 1kg"}'::jsonb
  ),

  -- ========================================================================
  -- 32 MORE REALISTIC INDIAN MARKETPLACE PRODUCTS (₹149 – ₹1,999)
  -- ========================================================================

  -- FASHION (5 more)
  (
    (SELECT id FROM cat WHERE slug = 'fashion'),
    'MKT-FSH-004', 'cotton-kurta-indigo', 'Handloom Cotton Kurta',
    'Breathable indigo-dyed straight cotton kurta for daily wear.',
    'Soft 60s-count cambric cotton kurta with mandarin collar and side pockets.',
    64900, 99900, 500, 45, 8, true, false, false, 77, 4.58, 49, 'under_500g',
    '{"fabric":"100% cotton cambric","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'fashion'),
    'MKT-FSH-005', 'canvas-tote-everyday', 'Heavy Canvas Tote Bag',
    '16oz organic cotton canvas carryall with internal laptop sleeve.',
    'Reinforced webbed handles and zippered inner pocket sized for 15-inch laptops.',
    44900, 69900, 1200, 60, 10, true, false, false, 80, 4.71, 67, 'under_500g',
    '{"material":"16oz organic canvas","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'fashion'),
    'MKT-FSH-006', 'linen-blend-shirt', 'Linen Blend Resort Shirt',
    'Relaxed-fit sand beige linen-cotton shirt for warm climates.',
    'Pre-washed for immediate softness with natural mother-of-pearl buttons.',
    89900, 129900, 1200, 34, 6, true, false, false, 82, 4.66, 41, 'under_500g',
    '{"fabric":"55% linen, 45% cotton","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'fashion'),
    'MKT-FSH-007', 'leather-belt-reversible', 'Reversible Leather Belt',
    'Full-grain black/brown reversible belt with brushed buckle.',
    'Twist-buckle mechanism transitions seamlessly between formal and casual looks.',
    54900, 79900, 1800, 50, 8, true, false, false, 71, 4.55, 38, 'under_500g',
    '{"material":"Full-grain leather","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'fashion'),
    'MKT-FSH-008', 'fleece-hoodie-slate', 'Essential Fleece Hoodie',
    '320 GSM brushed cotton fleece pullover hoodie in slate gray.',
    'Double-lined hood, ribbed cuffs, and kangaroo pocket built for cool evenings.',
    129900, 179900, 1200, 28, 5, true, false, false, 85, 4.74, 59, '1kg_2kg',
    '{"weight":"320 GSM fleece","weight_slab":"1kg – 2kg"}'::jsonb
  ),

  -- ELECTRONICS (5 more)
  (
    (SELECT id FROM cat WHERE slug = 'electronics'),
    'MKT-ELC-003', 'smart-fitness-watch', 'Smart Fitness Watch',
    'AMOLED fitness tracker with SpO2, heart rate, and 10-day battery.',
    'IP68 water-resistant smartwatch with 60+ workout modes and crisp sunlight display.',
    179900, 249900, 1800, 32, 6, true, false, false, 89, 4.70, 312, 'under_500g',
    '{"display":"1.43 in AMOLED","battery":"10 days","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'electronics'),
    'MKT-ELC-004', 'mechanical-keyboard-75', 'Compact Mechanical Keyboard',
    '75% tactile mechanical keyboard with aluminum top plate.',
    'Compact desktop footprint with hot-swappable tactile switches and braided USB-C cable.',
    199900, 279900, 1800, 20, 4, true, false, false, 87, 4.86, 156, '1kg_2kg',
    '{"layout":"75% (84 keys)","connectivity":"Wired USB-C","weight_slab":"1kg – 2kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'electronics'),
    'MKT-ELC-005', 'braided-usb-c-cable-2m', 'Braided USB-C 100W Cable',
    '2-metre nylon-braided USB-C to USB-C fast-charging cable.',
    'Supports 100W PD laptop and phone charging with reinforced strain-relief collars.',
    29900, 49900, 1800, 120, 20, true, false, false, 78, 4.65, 114, 'under_500g',
    '{"length":"2 metres","power":"100W PD","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'electronics'),
    'MKT-ELC-006', 'bluetooth-mini-speaker', 'Portable Bluetooth Speaker',
    'Compact IPX6 splash-proof fabric speaker with 12-hour playtime.',
    'Balanced 10W acoustic driver with built-in mic for crisp desk calls or travel.',
    119900, 169900, 1800, 35, 6, true, false, false, 83, 4.63, 87, '500g_1kg',
    '{"output":"10W RMS","rating":"IPX6","weight_slab":"500g – 1kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'electronics'),
    'MKT-ELC-007', 'magnetic-phone-stand', 'Aluminum Desk Phone Stand',
    'Weighted CNC-milled foldable stand for phones and tablets.',
    'Silicone-lined cradle with dual-axis hinge for ergonomic video calls.',
    49900, 79900, 1800, 62, 10, true, false, false, 74, 4.72, 68, 'under_500g',
    '{"material":"Anodized aluminum","weight_slab":"Under 500g"}'::jsonb
  ),

  -- HOME AND LIVING (6 more)
  (
    (SELECT id FROM cat WHERE slug = 'home-and-living'),
    'MKT-HOM-002', 'cotton-waffle-throw', 'Cotton Waffle Throw Blanket',
    'Lightweight breathable 100% cotton waffle throw for sofa or bed.',
    'Generously sized 150 × 220 cm textured weave in warm oat neutral.',
    114900, 159900, 1200, 28, 5, true, false, false, 81, 4.79, 44, '1kg_2kg',
    '{"dimensions":"150 × 220 cm","material":"100% combed cotton","weight_slab":"1kg – 2kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'home-and-living'),
    'MKT-HOM-003', 'ceramic-mug-pair', 'Matte Ceramic Mug Set (2)',
    'Hand-glazed stoneware coffee mugs (320 ml each, set of 2).',
    'Microwave- and dishwasher-safe speckled stoneware with comfortable thumb rest.',
    59900, 79900, 1200, 44, 8, true, false, false, 79, 4.82, 52, '500g_1kg',
    '{"capacity":"320 ml × 2","material":"High-fired stoneware","weight_slab":"500g – 1kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'home-and-living'),
    'MKT-HOM-004', 'insulated-flask-750ml', 'Vacuum Insulated Flask 750ml',
    'Double-wall 304 stainless steel bottle keeps water cold 24h.',
    'Sweat-free matte powder coat and leak-proof bamboo-accent cap.',
    69900, 99900, 1800, 52, 10, true, false, false, 86, 4.77, 93, '500g_1kg',
    '{"capacity":"750 ml","steel":"Food-grade 304","weight_slab":"500g – 1kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'home-and-living'),
    'MKT-HOM-005', 'soy-wax-candle-cedar', 'Cedar & Vetiver Soy Candle',
    'Hand-poured 220g natural soy wax candle in reusable amber jar.',
    'Up to 45 hours clean burn with cotton wick and earthy Indian vetiver notes.',
    44900, NULL, 1800, 40, 8, true, false, false, 75, 4.69, 37, 'under_500g',
    '{"burn_time":"45 hours","wax":"100% soy wax","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'home-and-living'),
    'MKT-HOM-006', 'bamboo-desk-organizer', 'Bamboo Desk Organizer Tray',
    '3-compartment natural bamboo organizer for stationery & keys.',
    'Smooth chamfered edges with non-slip cork underside pads.',
    54900, 74900, 1200, 36, 6, true, false, false, 68, 4.61, 25, '500g_1kg',
    '{"material":"Seasoned bamboo","weight_slab":"500g – 1kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'home-and-living'),
    'MKT-HOM-007', 'bedsheet-percale-queen', 'Cotton Percale Queen Bedsheet',
    'Crisp 300TC breathable cotton queen flat sheet + 2 pillow covers.',
    'Cool hotel-style matte percale weave tailored for Indian summers.',
    139900, 199900, 500, 24, 5, true, false, false, 84, 4.76, 61, '1kg_2kg',
    '{"size":"Queen (228 × 254 cm)","weave":"300TC cotton percale","weight_slab":"1kg – 2kg"}'::jsonb
  ),

  -- GROCERY (6 more)
  (
    (SELECT id FROM cat WHERE slug = 'grocery'),
    'MKT-GRC-002', 'darjeeling-first-flush-tea', 'Darjeeling First Flush Tea',
    '100g single-estate whole-leaf black tea in airtight caddy.',
    'Floral muscatel aroma harvested from high-elevation Darjeeling gardens.',
    34900, 44900, 500, 75, 12, true, false, false, 86, 4.85, 89, 'under_500g',
    '{"net_weight":"100g","origin":"Darjeeling, India","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'grocery'),
    'MKT-GRC-003', 'chikmagalur-arabica-coffee', 'Chikmagalur Roast Coffee',
    '250g medium-dark roasted 100% Arabica ground coffee.',
    'Notes of dark chocolate and toasted hazelnut, freshly roasted in small batches.',
    39900, 49900, 500, 68, 10, true, false, false, 88, 4.81, 104, 'under_500g',
    '{"net_weight":"250g","roast":"Medium-Dark","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'grocery'),
    'MKT-GRC-004', 'raw-forest-honey-500g', 'Wild Forest Honey (500g)',
    'Unheated NMR-tested multiflora raw honey in glass jar.',
    'Ethically harvested from Western Ghats apiaries with zero added sugar.',
    32900, 39900, 500, 82, 12, true, false, false, 83, 4.74, 118, '500g_1kg',
    '{"net_weight":"500g","packaging":"Glass jar","weight_slab":"500g – 1kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'grocery'),
    'MKT-GRC-005', 'california-almonds-500g', 'Roasted Almonds Pack (500g)',
    'Crunchy whole Mamra-grade almonds in resealable pouch.',
    'Dry-roasted without oil or salt for everyday snacking and baking.',
    49900, 64900, 500, 64, 10, true, false, false, 79, 4.69, 77, '500g_1kg',
    '{"net_weight":"500g","weight_slab":"500g – 1kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'grocery'),
    'MKT-GRC-006', 'rolled-oats-1kg', 'Wholegrain Rolled Oats (1kg)',
    'High-fibre jumbo rolled oats for porridge and overnight bowls.',
    'Steamed and rolled from whole oat groats with zero preservatives.',
    19900, 24900, 500, 95, 15, true, false, false, 76, 4.64, 91, '1kg_2kg',
    '{"net_weight":"1 kg","weight_slab":"1kg – 2kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'grocery'),
    'MKT-GRC-007', 'kashmiri-kahwa-mix', 'Spiced Kashmiri Kahwa Tea',
    'Aromatic green tea infused with cardamom, cinnamon & saffron.',
    'Soothing digestive blend packed in moisture-locked tin (100g).',
    27900, 34900, 500, 58, 10, true, false, false, 72, 4.73, 45, 'under_500g',
    '{"net_weight":"100g","weight_slab":"Under 500g"}'::jsonb
  ),

  -- BEAUTY (5 products)
  (
    (SELECT id FROM cat WHERE slug = 'beauty'),
    'MKT-BTY-001', 'vitamin-c-serum', 'Vitamin C Glow Serum (30ml)',
    '10% Ethyl Ascorbic Acid + Hyaluronic brightening face serum.',
    'Fragrance-free lightweight formula in UV-shielded amber dropper bottle.',
    54900, 69900, 1800, 62, 10, true, true, false, 90, 4.78, 164, 'under_500g',
    '{"volume":"30 ml","skin_type":"All skin types","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'beauty'),
    'MKT-BTY-002', 'matte-spf50-sunscreen', 'Matte Gel Sunscreen SPF 50',
    'Broad-spectrum PA++++ zero-white-cast daily sun fluid (50g).',
    'Non-comedogenic water-resistant gel tailored for humid Indian weather.',
    39900, 49900, 1800, 80, 12, true, false, false, 87, 4.75, 132, 'under_500g',
    '{"spf":"SPF 50 PA++++","volume":"50g","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'beauty'),
    'MKT-BTY-003', 'niacinamide-moisturizer', 'Ceramide Barrier Cream (100g)',
    '5% Niacinamide + ceramide daily hydration cream.',
    'Restores moisture barrier overnight without heavy greasiness.',
    44900, 59900, 1800, 55, 10, true, false, false, 78, 4.68, 71, 'under_500g',
    '{"volume":"100g","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'beauty'),
    'MKT-BTY-004', 'rosemary-scalp-oil', 'Rosemary & Bhringraj Hair Oil',
    'Cold-infused 200ml botanical scalp nourishment oil.',
    'Combines steam-distilled rosemary with traditional bhringraj and sesame.',
    34900, 44900, 1800, 70, 10, true, false, false, 81, 4.70, 86, 'under_500g',
    '{"volume":"200 ml","weight_slab":"Under 500g"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'beauty'),
    'MKT-BTY-005', 'hydrating-lip-balm', 'Shea & Mint Lip Balm',
    'Nourishing matte lip salve with natural shea butter & vitamin E.',
    'Pocket tube formulated without parabens or synthetic dyes.',
    14900, 19900, 1800, 110, 20, true, false, false, 74, 4.66, 95, 'under_500g',
    '{"weight":"4.5g","weight_slab":"Under 500g"}'::jsonb
  ),

  -- TOYS (5 more)
  (
    (SELECT id FROM cat WHERE slug = 'toys'),
    'MKT-TOY-002', 'wooden-architect-blocks', 'Wooden Architect Blocks (48)',
    'Smooth beechwood geometric building blocks in cotton storage bag.',
    'Non-toxic water-based finish designed for open-ended spatial play (ages 3+).',
    64900, 89900, 1200, 38, 6, true, false, false, 82, 4.86, 54, '1kg_2kg',
    '{"pieces":"48 solid wood blocks","age":"3+ years","weight_slab":"1kg – 2kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'toys'),
    'MKT-TOY-003', 'solar-stem-rover-kit', 'Solar STEM Rover Build Kit',
    'DIY snap-together solar-powered rover for curious builders (ages 8+).',
    'No soldering required — teaches gear ratios and clean solar energy.',
    79900, 109900, 1800, 32, 6, true, false, false, 84, 4.73, 47, '500g_1kg',
    '{"age":"8+ years","power":"Solar + AA backup","weight_slab":"500g – 1kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'toys'),
    'MKT-TOY-004', 'magnetic-tile-set-36', 'Magnetic Translucent Tiles (36)',
    '36-piece ultrasonic-welded magnetic geometry construction set.',
    'Safe sealed rivets and vivid prism tiles for 3D castles and vehicles.',
    129900, 169900, 1200, 25, 5, true, false, false, 86, 4.89, 62, '1kg_2kg',
    '{"pieces":"36 magnetic tiles","age":"3+ years","weight_slab":"1kg – 2kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'toys'),
    'MKT-TOY-005', 'strategy-board-game', 'Family Strategy Board Game',
    'Fast-paced 30-minute tile-placement board game for 2–4 players.',
    'Linen-finish board with tactile wooden tokens and simple 5-minute rules.',
    84900, 119900, 1200, 30, 5, true, false, false, 78, 4.79, 39, '1kg_2kg',
    '{"players":"2–4 players","playtime":"30 mins","weight_slab":"1kg – 2kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'toys'),
    'MKT-TOY-006', 'plush-studio-astronaut', 'Soft Cotton Astronaut Plush',
    'Hypoallergenic organic cotton plush toy (30 cm tall).',
    'Embroidered eyes (zero plastic choking parts) and machine-washable fill.',
    49900, 69900, 1200, 44, 8, true, false, false, 76, 4.80, 31, 'under_500g',
    '{"height":"30 cm","care":"Machine washable","weight_slab":"Under 500g"}'::jsonb
  )
ON CONFLICT (slug) DO UPDATE SET
  category_id = EXCLUDED.category_id,
  name = EXCLUDED.name,
  short_description = EXCLUDED.short_description,
  description = EXCLUDED.description,
  price_paise = EXCLUDED.price_paise,
  compare_at_price_paise = EXCLUDED.compare_at_price_paise,
  stock_qty = EXCLUDED.stock_qty,
  is_active = EXCLUDED.is_active,
  is_featured = EXCLUDED.is_featured,
  popularity_score = EXCLUDED.popularity_score,
  avg_rating = EXCLUDED.avg_rating,
  review_count = EXCLUDED.review_count,
  weight_slab = EXCLUDED.weight_slab,
  specs = EXCLUDED.specs;

-- 3. Update weight_slab sensibly on the original 24 products (if any still at default)
UPDATE public.products SET weight_slab = '1kg_2kg'
 WHERE slug IN ('sheen-lounge-chair','glam-velvet-sofa','monolith-dining-chair','cantilever-studio-stool','plinth-ottoman-bench','atelier-task-chair','prism-floor-column','rangefinder-camera-01');
UPDATE public.products SET weight_slab = 'under_500g'
 WHERE slug IN ('anodized-pen-dock','precision-desk-mat','acoustic-desk-clock','solstice-portable-lamp');

-- 4. Insert primary product_images with descriptive alt_text (idempotent; won't duplicate)
INSERT INTO public.product_images (product_id, url, alt_text, is_primary, sort_order)
SELECT p.id, v.url, v.alt_text, true, 1
FROM (VALUES
  ('saree-crimson-silk', '/images/products/saree-crimson-silk.svg', 'Crimson and gold woven silk-blend saree neatly folded'),
  ('cooking-oil-1l', '/images/products/cooking-oil-1l.jpg', 'Cold-pressed cooking oil in clear glass bottle'),
  ('cushion-cover-linen', '/images/products/cushion-cover-linen.jpg', 'Sage and cream woven linen square cushion cover'),
  ('power-bank-10000mah', '/images/products/power-bank-10000mah.jpg', 'Matte black 10,000mAh USB-C fast charging power bank'),
  ('shoes-everyday-sneaker', '/images/products/variant-studio-runner.jpg', 'Olive-gray breathable knit everyday walking shoes'),
  ('jacket-utility-overshirt', '/images/products/jacket-utility-overshirt.jpg', 'Olive-charcoal cotton twill utility jacket'),
  ('toy-drone-mini', '/images/products/toy-drone-mini.jpg', 'Compact matte-white mini quadcopter toy drone with prop guards'),
  ('headphones-wireless-anc', '/images/products/headphones-wireless-anc.jpg', 'Black over-ear wireless Bluetooth headphones'),
  ('smart-fitness-watch', '/images/products/smart-fitness-watch.jpg', 'Minimalist AMOLED smart fitness watch'),
  ('mechanical-keyboard-75', '/images/products/mechanical-keyboard-75.jpg', 'Compact 75% tactile mechanical keyboard'),
  ('darjeeling-first-flush-tea', '/images/products/darjeeling-tea-tin.jpg', 'Matte black Darjeeling tea caddy beside whole tea leaves'),
  ('chikmagalur-arabica-coffee', '/images/products/chikmagalur-arabica-coffee.jpg', 'Matte charcoal and kraft Chikmagalur Arabica coffee pouch with roasted beans'),
  ('california-almonds-500g', '/images/products/california-almonds-500g.jpg', 'Cream kraft pouch of whole roasted California almonds'),
  ('raw-forest-honey-500g', '/images/products/raw-forest-honey-500g.jpg', 'Clear faceted glass jar of amber wild forest honey with wooden dipper'),
  ('rolled-oats-1kg', '/images/products/rolled-oats-1kg.jpg', 'Minimalist cream cardboard canister of organic rolled oats'),
  ('kashmiri-kahwa-mix', '/images/products/kashmiri-kahwa-mix.jpg', 'Emerald-green and gold tea caddy for Kashmiri Kahwa with cardamom and saffron'),
  ('vitamin-c-serum', '/images/products/vitamin-c-serum.jpg', 'Frosted amber glass Vitamin C serum dropper bottle'),
  ('matte-spf50-sunscreen', '/images/products/matte-spf50-sunscreen.jpg', 'Minimalist matte white SPF 50 sunscreen squeeze tube with amber flip cap'),
  ('niacinamide-moisturizer', '/images/products/niacinamide-moisturizer.jpg', 'Frosted white ceramic niacinamide moisturizer jar with cream lid'),
  ('rosemary-scalp-oil', '/images/products/rosemary-scalp-oil.jpg', 'Dark forest-green glass rosemary hair oil dropper bottle with rosemary sprig'),
  ('hydrating-lip-balm', '/images/products/hydrating-lip-balm.jpg', 'Matte blush-coral aluminum lip balm tube beside its cap')
) AS v(slug, url, alt_text)
JOIN public.products p ON p.slug = v.slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.product_images pi WHERE pi.product_id = p.id
);
