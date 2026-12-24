-- ============================================================================
-- ATELIER E-Commerce — Idempotent Seed Data
-- 4 Categories · 24 Realistic Products (INR paise) · Finish Variants · Coupons
-- Run in Supabase SQL Editor AFTER migrations 0001–0003.
-- ============================================================================

-- 1. Categories (4)
INSERT INTO public.categories (name, slug, description, sort_order, is_active) VALUES
  ('Seating', 'seating', 'Sculptural lounge chairs, velvet silhouettes, and architectural dining forms crafted for serene interiors.', 1, true),
  ('Lighting', 'lighting', 'Iridescent glass table lamps, warm brass task lights, and ambient sculptural luminaires.', 2, true),
  ('Footwear', 'footwear', 'Minimalist everyday runners and leather studio silhouettes engineered for balanced proportion.', 3, true),
  ('Studio Objects', 'studio-objects', 'Precision desktop tools, analog cameras, ceramic vessels, and tactile everyday essentials.', 4, true)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active;

-- 2. Products (24 — 6 per category, prices in integer paise)
WITH cat AS (
  SELECT id, slug FROM public.categories
)
INSERT INTO public.products (
  category_id, sku, slug, name, short_description, description,
  price_paise, compare_at_price_paise, tax_rate_bps,
  stock_qty, low_stock_threshold, is_active, is_featured, is_hero_3d,
  popularity_score, avg_rating, review_count, model_license_note, specs
) VALUES
  -- SEATING (6)
  (
    (SELECT id FROM cat WHERE slug = 'seating'),
    'ATL-SEA-001', 'sheen-lounge-chair', 'Sheen Lounge Chair',
    'Velvet-upholstered lounge chair with tapered matte-walnut legs.',
    'Designed around quiet tension and deep lumbar support, the Sheen Lounge Chair pairs high-rub microfiber velvet with hand-turned walnut legs for effortless posture across long reading sessions.',
    2899000, 3499000, 1800, 18, 4, true, true, true, 98, 4.88, 64,
    'Planned 3D asset: SheenChair (CC0 1.0, Wayfair LLC / Eric Chadwick)',
    '{"material":"Microfiber velvet & solid walnut","dimensions":"74 × 78 × 81 cm","weight":"12.4 kg","planned_model":"SheenChair"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'seating'),
    'ATL-SEA-002', 'glam-velvet-sofa', 'Glam Velvet Sofa',
    'Low-profile two-seater sofa with sculpted rounded bolsters.',
    'A calm centerpiece draped in dense sheen velvet over a kiln-dried beechwood frame. Built with multi-density pocket springs so the silhouette holds its crisp curve for years.',
    8499000, 9699000, 1800, 7, 2, true, true, false, 94, 4.91, 37,
    'Planned 3D asset: GlamVelvetSofa (CC BY 4.0, Wayfair LLC / Eric Chadwick)',
    '{"material":"Velvet & kiln-dried beechwood","dimensions":"196 × 88 × 76 cm","weight":"44 kg","planned_model":"GlamVelvetSofa"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'seating'),
    'ATL-SEA-003', 'monolith-dining-chair', 'Monolith Dining Chair',
    'Steam-bent ash frame with a curved acoustic felt backrest.',
    'Minimal dining geometry distilled to four clean joints. Stackable up to four high with recessed underside felt pads protecting hardwood floors.',
    1499000, NULL, 1800, 32, 6, true, false, false, 81, 4.65, 29,
    NULL,
    '{"material":"Steam-bent ash & wool felt","dimensions":"52 × 54 × 79 cm","weight":"5.1 kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'seating'),
    'ATL-SEA-004', 'cantilever-studio-stool', 'Cantilever Studio Stool',
    'Brushed stainless counter stool with saddle-leather perch.',
    'Engineered for drafting desks and kitchen islands with a continuous tubular steel loop that introduces gentle micro-flex.',
    1149000, 1299000, 1800, 22, 5, true, false, false, 72, 4.54, 18,
    NULL,
    '{"material":"304 stainless steel & full-grain leather","dimensions":"41 × 41 × 68 cm","weight":"6.8 kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'seating'),
    'ATL-SEA-005', 'plinth-ottoman-bench', 'Plinth Ottoman Bench',
    'Modular boucle bench suitable for entryways or studio lounges.',
    'Heavyweight Belgian-weave boucle stretched seamlessly across a chamfered oak plinth for uncluttered horizontal rhythm.',
    2199000, NULL, 1800, 14, 3, true, false, false, 68, 4.72, 21,
    NULL,
    '{"material":"Boucle wool & white oak","dimensions":"132 × 46 × 43 cm","weight":"16 kg"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'seating'),
    'ATL-SEA-006', 'atelier-task-chair', 'Atelier Task Chair',
    'Ergonomic drafting chair with synchronized aluminum tilt mechanism.',
    'Stripped of visual clutter yet tuned for eight-hour focus sessions, featuring breathable knit mesh and quiet urethane casters.',
    3999000, 4499000, 1800, 11, 3, true, false, false, 89, 4.79, 42,
    NULL,
    '{"material":"Cast aluminum & elastomeric knit","dimensions":"66 × 66 × 98–110 cm","weight":"14.9 kg"}'::jsonb
  ),

  -- LIGHTING (6)
  (
    (SELECT id FROM cat WHERE slug = 'lighting'),
    'ATL-LGT-001', 'iridescence-table-lamp', 'Iridescence Table Lamp',
    'Cylindrical matte shade over a sculpted iridescent chrome base.',
    'A subtle dichroic finish shifts softly from cool silver to warm amber as you move around the room, paired with a stepless rotary dimmer and CRI 95+ LED module.',
    1699000, 1999000, 1800, 24, 5, true, true, false, 96, 4.92, 51,
    'Planned 3D asset: IridescenceLamp (CC BY 4.0, Wayfair LLC / Eric Chadwick)',
    '{"material":"Mouth-blown glass & brushed brass","color_temp":"2700K–3000K dimmable","dimensions":"24 × 24 × 38 cm","planned_model":"IridescenceLamp"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'lighting'),
    'ATL-LGT-002', 'halo-desk-lamp', 'Halo Desk Lamp',
    'Machined aluminum cantilever task lamp with asymmetric optics.',
    'Illuminates keyboards and paper spreads evenly without monitor glare. Weighted steel base conceals a braided linen power cord.',
    1299000, NULL, 1800, 29, 5, true, true, false, 86, 4.76, 33,
    NULL,
    '{"material":"Bead-blasted aluminum","color_temp":"2700K / 4000K / 5000K","lumens":"720 lm"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'lighting'),
    'ATL-LGT-003', 'opal-sphere-pendant', 'Opal Sphere Pendant',
    'Acid-etched triplex opal globe suspended by matte-black cord.',
    'Casts uniform shadowless glow over dining tables and reading alcoves with zero exposed hardware.',
    899000, 1049000, 1800, 36, 6, true, false, false, 78, 4.69, 24,
    NULL,
    '{"material":"Triplex opal glass","diameter":"30 cm","socket":"E27 warm LED included"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'lighting'),
    'ATL-LGT-004', 'prism-floor-column', 'Prism Floor Column',
    'Vertical frosted-polycarbonate column emitting calm indirect light.',
    'Turns bare room corners into architectural warmth with a 360-degree diffuser and weighted matte-graphite foot.',
    1949000, NULL, 1800, 9, 2, true, false, false, 74, 4.61, 16,
    NULL,
    '{"material":"Extruded aluminum & satin diffuser","height":"142 cm","lumens":"1150 lm"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'lighting'),
    'ATL-LGT-005', 'studio-wall-sconce', 'Studio Wall Sconce',
    'Directional dual-beam sconce machined from solid anodized billet.',
    'Adjustable internal baffle sculpts narrow or wide grazing cones against plaster, brick, or timber walls.',
    749000, NULL, 1800, 40, 8, true, false, false, 63, 4.58, 19,
    NULL,
    '{"material":"Anodized aluminum","rating":"IP44 damp rated","dimensions":"10 × 10 × 18 cm"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'lighting'),
    'ATL-LGT-006', 'solstice-portable-lamp', 'Solstice Portable Lamp',
    'USB-C rechargeable cordless table lamp for indoor and terrace use.',
    'Delivers up to 42 hours of warm candle-level ambiance on a single charge, machined with a subtle knurled touch dimmer on the crown.',
    649000, 749000, 1800, 48, 8, true, false, false, 90, 4.83, 47,
    NULL,
    '{"material":"Powder-coated aluminum","battery":"42h max runtime","charging":"USB-C 5V/2A"}'::jsonb
  ),

  -- FOOTWEAR (6)
  (
    (SELECT id FROM cat WHERE slug = 'footwear'),
    'ATL-FTW-001', 'variant-studio-runner', 'Variant Studio Runner',
    'Low-top minimalist runner with interchangeable finish editions.',
    'Built on a sculpted dual-density EVA midsole with engineered knit uppers and crisp heel geometry. Switch finishes right in the 3D viewer.',
    1199000, 1399000, 1200, 28, 5, true, true, false, 97, 4.87, 73,
    'Planned 3D asset: MaterialsVariantsShoe (CC BY 4.0, Shopify)',
    '{"upper":"Engineered knit & suede overlay","sole":"Dual-density EVA & rubber","planned_model":"MaterialsVariantsShoe"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'footwear'),
    'ATL-FTW-002', 'monochrome-court-low', 'Monochrome Court Low',
    'Full-grain Italian calfskin sneaker with tonal stitched cupsole.',
    'Clean paneled silhouette free of external logos, lined in vegetable-tanned leather that molds naturally after three wears.',
    1349000, NULL, 1200, 20, 4, true, true, false, 88, 4.81, 39,
    NULL,
    '{"upper":"Full-grain calfskin","lining":"Vegetable-tanned leather","construction":"Margom stitched cupsole"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'footwear'),
    'ATL-FTW-003', 'merino-slip-loafer', 'Merino Slip Loafer',
    'Breathable boiled-merino slip-on designed for studio and travel.',
    'Packable heel counter lets you step in effortlessly while maintaining structured arch support on hard concrete floors.',
    799000, 899000, 1200, 34, 6, true, false, false, 71, 4.52, 22,
    NULL,
    '{"upper":"Boiled merino wool","weight":"218 g per shoe","care":"Spot clean / air dry"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'footwear'),
    'ATL-FTW-004', 'ridge-weather-boot', 'Ridge Weather Boot',
    'Seam-sealed Chelsea boot with sculpted Vibram-grade lug outsole.',
    'Matte oiled nubuck sheds monsoon splashes effortlessly while keeping an understated silhouette sharp under tailored trousers.',
    1649000, 1899000, 1200, 12, 3, true, false, false, 82, 4.77, 28,
    NULL,
    '{"upper":"Hydrophobic nubuck","outsole":"High-traction rubber lug","lining":"Recycled micro-fleece"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'footwear'),
    'ATL-FTW-005', 'aero-knit-trainer', 'Aero Knit Trainer',
    'Featherweight breathable trainer with responsive nitrogen foam.',
    'Designed for high-step urban commutes with seamless 3D-knitted upper zones and reflective heel piping.',
    949000, NULL, 1200, 41, 7, true, false, false, 79, 4.66, 31,
    NULL,
    '{"upper":"3D zoned knit","drop":"8 mm","weight":"236 g per shoe"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'footwear'),
    'ATL-FTW-006', 'architect-mule-01', 'Architect Mule 01',
    'Sculpted suede indoor-outdoor mule with cork-latex footbed.',
    'Contoured anatomical support wrapped in butter-soft taupe suede with a non-slip crepe outer sole.',
    699000, NULL, 1200, 26, 5, true, false, false, 69, 4.71, 17,
    NULL,
    '{"upper":"Water-repellent suede","footbed":"Cork-latex anatomical contour","sole":"Natural crepe"}'::jsonb
  ),

  -- STUDIO OBJECTS (6)
  (
    (SELECT id FROM cat WHERE slug = 'studio-objects'),
    'ATL-OBJ-001', 'rangefinder-camera-01', 'Rangefinder Camera 01',
    'Heritage machined rangefinder camera body for analog collectors.',
    'A tactile study in knurled brass dials, leatherette grip panels, and precision shutter ergonomics crafted for timeless display or quiet street photography.',
    4699000, 5299000, 1800, 6, 2, true, true, false, 92, 4.94, 27,
    'Planned 3D asset: Camera 01 (CC0 1.0, Poly Haven)',
    '{"body":"Machined alloy & leatherette","mount":"Classic 35mm bayonet","planned_model":"polyhaven-camera-01"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'studio-objects'),
    'ATL-OBJ-002', 'precision-desk-mat', 'Precision Desk Mat',
    'Full-grain matte vegetable leather mat with stitched perimeter.',
    'Frames keyboards and trackpads in warm acoustic softness while resisting sheen and water rings.',
    449000, NULL, 1800, 55, 10, true, false, false, 84, 4.75, 45,
    NULL,
    '{"material":"Full-grain leather & suede backing","dimensions":"80 × 35 cm","thickness":"3 mm"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'studio-objects'),
    'ATL-OBJ-003', 'anodized-pen-dock', 'Anodized Pen Dock',
    'Weighted CNC-milled aluminum holder with silicone desk pad.',
    'Single solid cylinder bored to keep fountain pens and styluses poised upright at an effortless grab angle.',
    249000, 299000, 1800, 64, 10, true, false, false, 70, 4.62, 34,
    NULL,
    '{"material":"6061 anodized aluminum","weight":"340 g","diameter":"42 mm"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'studio-objects'),
    'ATL-OBJ-004', 'stoneware-carafe-set', 'Stoneware Carafe Set',
    'Wheel-thrown matte stoneware carafe paired with two tumblers.',
    'High-fired in small studio batches with raw clay bases and satin food-safe interior glazes.',
    399000, NULL, 1200, 31, 6, true, false, false, 76, 4.84, 29,
    NULL,
    '{"material":"High-fired stoneware","capacity":"950 ml carafe + 2 × 240 ml cups","care":"Dishwasher safe"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'studio-objects'),
    'ATL-OBJ-005', 'acoustic-desk-clock', 'Acoustic Desk Clock',
    'Sweep-second silent clock set in brushed titanium-toned steel.',
    'Minimal debossed baton markers and zero ticking noise keep creative workspaces calm and measured.',
    549000, NULL, 1800, 19, 4, true, false, false, 73, 4.68, 15,
    NULL,
    '{"movement":"Silent high-torque quartz sweep","power":"1 × AA cell","diameter":"12 cm"}'::jsonb
  ),
  (
    (SELECT id FROM cat WHERE slug = 'studio-objects'),
    'ATL-OBJ-006', 'modular-cable-tray', 'Modular Cable Tray',
    'Under-desk magnetic steel tray that keeps power bricks invisible.',
    'Clamps cleanly without drilling using soft rubberized pads and includes breathable slots for adapter cooling.',
    329000, 379000, 1800, 44, 8, true, false, false, 77, 4.71, 26,
    NULL,
    '{"material":"Powder-coated cold-rolled steel","width":"58 cm","mount":"No-drill clamp"}'::jsonb
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_description = EXCLUDED.short_description,
  description = EXCLUDED.description,
  price_paise = EXCLUDED.price_paise,
  compare_at_price_paise = EXCLUDED.compare_at_price_paise,
  stock_qty = EXCLUDED.stock_qty,
  is_featured = EXCLUDED.is_featured,
  is_hero_3d = EXCLUDED.is_hero_3d,
  popularity_score = EXCLUDED.popularity_score,
  avg_rating = EXCLUDED.avg_rating,
  review_count = EXCLUDED.review_count,
  model_license_note = EXCLUDED.model_license_note,
  specs = EXCLUDED.specs;

-- 3. Finish Variants for flagship 3D-ready products
INSERT INTO public.product_variants (product_id, name, sku, hex_color, material_variant_name, price_delta_paise, stock_qty, sort_order) VALUES
  ((SELECT id FROM public.products WHERE slug = 'sheen-lounge-chair'), 'Mango Velvet', 'ATL-SEA-001-MNG', '#C87D20', 'Mango Velvet', 0, 8, 1),
  ((SELECT id FROM public.products WHERE slug = 'sheen-lounge-chair'), 'Graphite Slate', 'ATL-SEA-001-GRP', '#3D424A', 'Graphite Slate', 0, 6, 2),
  ((SELECT id FROM public.products WHERE slug = 'sheen-lounge-chair'), 'Ivory Linen', 'ATL-SEA-001-IVR', '#DFDCD5', 'Ivory Linen', 150000, 4, 3),

  ((SELECT id FROM public.products WHERE slug = 'glam-velvet-sofa'), 'Champagne', 'ATL-SEA-002-CHM', '#BFA888', 'Champagne', 0, 4, 1),
  ((SELECT id FROM public.products WHERE slug = 'glam-velvet-sofa'), 'Midnight Navy', 'ATL-SEA-002-NVY', '#1D2B44', 'Midnight Navy', 0, 3, 2),

  ((SELECT id FROM public.products WHERE slug = 'iridescence-table-lamp'), 'Brushed Brass', 'ATL-LGT-001-BRS', '#B59B65', 'Brushed Brass', 0, 14, 1),
  ((SELECT id FROM public.products WHERE slug = 'iridescence-table-lamp'), 'Obsidian Chrome', 'ATL-LGT-001-OBS', '#2B2C30', 'Obsidian Chrome', 100000, 10, 2),

  ((SELECT id FROM public.products WHERE slug = 'variant-studio-runner'), 'Beach', 'ATL-FTW-001-BCH', '#D8C7AE', 'beach', 0, 10, 1),
  ((SELECT id FROM public.products WHERE slug = 'variant-studio-runner'), 'Midnight', 'ATL-FTW-001-MID', '#24262E', 'midnight', 0, 10, 2),
  ((SELECT id FROM public.products WHERE slug = 'variant-studio-runner'), 'Street', 'ATL-FTW-001-STR', '#6B7A72', 'street', 0, 8, 3)
ON CONFLICT (sku) DO NOTHING;

-- 4. Sample Coupons (server-validated ONLY; never exposed via public SELECT)
INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_paise, max_discount_paise, usage_limit, per_user_limit, is_active) VALUES
  ('WELCOME10', '10% off your first order (up to ₹2,500)', 'percent', 10, 250000, 250000, 500, 1, true),
  ('STUDIO1500', 'Flat ₹1,500 off orders above ₹15,000', 'fixed_paise', 150000, 1500000, NULL, 200, 2, true),
  ('ATELIER20', '20% seasonal preview (up to ₹5,000)', 'percent', 20, 1000000, 500000, 50, 1, true)
ON CONFLICT (code) DO NOTHING;
