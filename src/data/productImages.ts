/**
 * Strict 1-to-1 mapping: EVERY single one of the 64 products has its own
 * unique local image file under public/images/products/.
 * Zero duplicates across the entire catalog.
 */
export const CATEGORY_IMAGE_MAP: Record<string, string> = {
  seating: '/images/products/sheen-lounge-chair.jpg',
  lighting: '/images/products/iridescence-table-lamp.jpg',
  footwear: '/images/products/variant-studio-runner.jpg',
  'studio-objects': '/images/products/rangefinder-camera-01.jpg',
  fashion: '/images/products/saree-crimson-silk.jpg',
  electronics: '/images/products/headphones-wireless-anc.jpg',
  'home-and-living': '/images/products/cushion-cover-linen.jpg',
  grocery: '/images/products/cooking-oil-1l.jpg',
  beauty: '/images/products/vitamin-c-serum.jpg',
  toys: '/images/products/toy-drone-mini.jpg',
};

export const PRODUCT_IMAGE_MAP: Record<string, string> = {
  // Seating (6/6 unique)
  'sheen-lounge-chair': '/images/products/sheen-lounge-chair.jpg',
  'glam-velvet-sofa': '/images/products/glam-velvet-sofa.jpg',
  'monolith-dining-chair': '/images/products/monolith-dining-chair.jpg',
  'atelier-task-chair': '/images/products/atelier-task-chair.jpg',
  'cantilever-studio-stool': '/images/products/cantilever-studio-stool.jpg',
  'plinth-ottoman-bench': '/images/products/plinth-ottoman-bench.jpg',

  // Lighting (6/6 unique)
  'iridescence-table-lamp': '/images/products/iridescence-table-lamp.jpg',
  'halo-desk-lamp': '/images/products/halo-desk-lamp.jpg',
  'opal-sphere-pendant': '/images/products/opal-sphere-pendant.jpg',
  'prism-floor-column': '/images/products/prism-floor-column.jpg',
  'solstice-portable-lamp': '/images/products/solstice-portable-lamp.jpg',
  'studio-wall-sconce': '/images/products/studio-wall-sconce.jpg',

  // Footwear (7/7 unique)
  'variant-studio-runner': '/images/products/variant-studio-runner.jpg',
  'monochrome-court-low': '/images/products/monochrome-court-low.jpg',
  'ridge-weather-boot': '/images/products/ridge-weather-boot.jpg',
  'shoes-everyday-sneaker': '/images/products/shoes-everyday-sneaker.jpg',
  'aero-knit-trainer': '/images/products/aero-knit-trainer.jpg',
  'merino-slip-loafer': '/images/products/merino-slip-loafer.jpg',
  'architect-mule-01': '/images/products/architect-mule-01.jpg',

  // Studio Objects (6/6 unique)
  'rangefinder-camera-01': '/images/products/rangefinder-camera-01.jpg',
  'precision-desk-mat': '/images/products/precision-desk-mat.jpg',
  'acoustic-desk-clock': '/images/products/acoustic-desk-clock.jpg',
  'anodized-pen-dock': '/images/products/anodized-pen-dock.jpg',
  'modular-cable-tray': '/images/products/modular-cable-tray.jpg',
  'stoneware-carafe-set': '/images/products/stoneware-carafe-set.jpg',

  // Fashion (7/7 unique)
  'saree-crimson-silk': '/images/products/saree-crimson-silk.jpg',
  'jacket-utility-overshirt': '/images/products/jacket-utility-overshirt.jpg',
  'canvas-tote-everyday': '/images/products/canvas-tote-everyday.jpg',
  'linen-blend-shirt': '/images/products/linen-blend-shirt.jpg',
  'fleece-hoodie-slate': '/images/products/fleece-hoodie-slate.jpg',
  'cotton-kurta-indigo': '/images/products/cotton-kurta-indigo.jpg',
  'leather-belt-reversible': '/images/products/leather-belt-reversible.jpg',

  // Electronics (7/7 unique)
  'headphones-wireless-anc': '/images/products/headphones-wireless-anc.jpg',
  'power-bank-10000mah': '/images/products/power-bank-10000mah.jpg',
  'smart-fitness-watch': '/images/products/smart-fitness-watch.jpg',
  'mechanical-keyboard-75': '/images/products/mechanical-keyboard-75.jpg',
  'bluetooth-mini-speaker': '/images/products/bluetooth-mini-speaker.jpg',
  'braided-usb-c-cable-2m': '/images/products/braided-usb-c-cable-2m.jpg',
  'magnetic-phone-stand': '/images/products/magnetic-phone-stand.jpg',

  // Home and Living (7/7 unique)
  'cushion-cover-linen': '/images/products/cushion-cover-linen.jpg',
  'bamboo-desk-organizer': '/images/products/bamboo-desk-organizer.jpg',
  'soy-wax-candle-cedar': '/images/products/soy-wax-candle-cedar.jpg',
  'bedsheet-percale-queen': '/images/products/bedsheet-percale-queen.jpg',
  'cotton-waffle-throw': '/images/products/cotton-waffle-throw.jpg',
  'ceramic-mug-pair': '/images/products/ceramic-mug-pair.jpg',
  'insulated-flask-750ml': '/images/products/insulated-flask-750ml.jpg',

  // Grocery (7/7 unique)
  'cooking-oil-1l': '/images/products/cooking-oil-1l.jpg',
  'darjeeling-first-flush-tea': '/images/products/darjeeling-tea-tin.jpg',
  'chikmagalur-arabica-coffee': '/images/products/chikmagalur-arabica-coffee.jpg',
  'california-almonds-500g': '/images/products/california-almonds-500g.jpg',
  'raw-forest-honey-500g': '/images/products/raw-forest-honey-500g.jpg',
  'rolled-oats-1kg': '/images/products/rolled-oats-1kg.jpg',
  'kashmiri-kahwa-mix': '/images/products/kashmiri-kahwa-mix.jpg',

  // Beauty (5/5 unique)
  'vitamin-c-serum': '/images/products/vitamin-c-serum.jpg',
  'matte-spf50-sunscreen': '/images/products/matte-spf50-sunscreen.jpg',
  'niacinamide-moisturizer': '/images/products/niacinamide-moisturizer.jpg',
  'rosemary-scalp-oil': '/images/products/rosemary-scalp-oil.jpg',
  'hydrating-lip-balm': '/images/products/hydrating-lip-balm.jpg',

  // Toys (6/6 unique)
  'toy-drone-mini': '/images/products/toy-drone-mini.jpg',
  'strategy-board-game': '/images/products/strategy-board-game.jpg',
  'magnetic-tile-set-36': '/images/products/magnetic-tile-set-36.jpg',
  'plush-studio-astronaut': '/images/products/plush-studio-astronaut.jpg',
  'solar-stem-rover-kit': '/images/products/solar-stem-rover-kit.jpg',
  'wooden-architect-blocks': '/images/products/wooden-architect-blocks.jpg',
};

export function getFallbackProductImage(slug?: string | null): string | null {
  if (!slug) return null;
  return PRODUCT_IMAGE_MAP[slug] ?? null;
}

export function getFallbackCategoryImage(slug?: string | null): string | null {
  if (!slug) return null;
  return CATEGORY_IMAGE_MAP[slug] ?? null;
}
