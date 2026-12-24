export interface AssetCredit {
  name: string;
  author: string;
  license: string;
  sourceLabel: string;
  sourceUrl: string;
  note: string;
}

export const ASSET_CREDITS: AssetCredit[] = [
  {
    name: 'Sheen Chair',
    author: '© 2020 Wayfair, LLC (Eric Chadwick)',
    license: 'CC0 1.0 (Public Domain)',
    sourceLabel: 'KhronosGroup/glTF-Sample-Assets',
    sourceUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets',
    note: 'Self-hosted compressed .glb (public/models/SheenChair.glb) used for the Hero stage and Sheen Lounge Chair viewer with native Mango & Peacock Velvet variants. No attribution required.',
  },
  {
    name: 'Glam Velvet Sofa',
    author: '© 2021 Wayfair, LLC (Eric Chadwick)',
    license: 'CC BY 4.0',
    sourceLabel: 'KhronosGroup/glTF-Sample-Assets',
    sourceUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets',
    note: 'Self-hosted compressed .glb (public/models/GlamVelvetSofa.glb) powering the Glam Velvet Sofa interactive viewer with 5 native KHR_materials_variants finishes.',
  },
  {
    name: 'Iridescence Lamp',
    author: '© 2022 Wayfair, LLC (Eric Chadwick)',
    license: 'CC BY 4.0',
    sourceLabel: 'KhronosGroup/glTF-Sample-Assets',
    sourceUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets',
    note: 'Self-hosted compressed .glb (public/models/IridescenceLamp.glb) powering the Iridescence Table Lamp interactive viewer (transmission, volume & iridescence PBR).',
  },
  {
    name: 'Materials Variants Shoe',
    author: '© 2021 Shopify',
    license: 'CC BY 4.0',
    sourceLabel: 'KhronosGroup/glTF-Sample-Assets',
    sourceUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets',
    note: 'Self-hosted compressed .glb (public/models/MaterialsVariantsShoe.glb) powering the Variant Studio Runner viewer with native beach, midnight & street material variants.',
  },
  {
    name: 'Studio Props & Seating',
    author: 'Poly Haven Contributors',
    license: 'CC0 1.0 (Public Domain)',
    sourceLabel: 'polyhaven.com/models',
    sourceUrl: 'https://polyhaven.com/models',
    note: 'Photorealistic public-domain 3D assets planned for supplemental catalog items.',
  },
];

export interface FAQEntry {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export const FAQ_ENTRIES: FAQEntry[] = [
  {
    id: 'faq-3d-viewer',
    category: '3D Experience',
    question: 'Why does the 3D viewer load only on certain products?',
    answer:
      'Interactive 3D inspection is enabled for products that ship with a compressed, license-safe .glb model. All other pieces present a curated high-resolution studio image gallery so pages stay fast and lightweight.',
  },
  {
    id: 'faq-3d-mobile',
    category: '3D Experience',
    question: 'Will 3D scenes slow down older phones or drain battery?',
    answer:
      'No. We detect hardware capabilities, WebGL support, and reduced-motion preferences automatically. On constrained devices you get an instant high-resolution studio image with an optional tap-to-launch 3D toggle.',
  },
  {
    id: 'faq-payments',
    category: 'Orders & Payments',
    question: 'How are prices, coupons, and Razorpay payments secured?',
    answer:
      'Every price, GST calculation, shipping fee, coupon discount, and Razorpay order is calculated strictly on our Netlify serverless backend. Payment signatures and webhooks are verified server-side with HMAC-SHA256 before an order is confirmed.',
  },
  {
    id: 'faq-test-mode',
    category: 'Orders & Payments',
    question: 'Is payment currently running in live or test mode?',
    answer:
      'This storefront is configured for Razorpay Test Mode during development so you can safely test successful, cancelled, and failed payment flows without real charges.',
  },
  {
    id: 'faq-shipping',
    category: 'Shipping & Returns',
    question: 'How can I track an order after checkout?',
    answer:
      'Signed-in customers can view full milestone history under Order History. You can also check delivery status on the Track Order page using your order number and checkout email address.',
  },
  {
    id: 'faq-stock',
    category: 'Shipping & Returns',
    question: 'What happens if I cancel payment mid-checkout?',
    answer:
      'Stock is reserved temporarily during checkout and released automatically if you cancel, dismiss the payment sheet, or if a payment session expires. Your bag stays intact so you can retry whenever you are ready.',
  },
];

export const STUDIO_CATEGORIES = [
  {
    slug: 'seating',
    title: 'Seating',
    subtitle: 'Sculptural chairs & velvet silhouettes',
    countLabel: 'Live 3D models',
  },
  {
    slug: 'lighting',
    title: 'Lighting',
    subtitle: 'Iridescent glass & architectural glow',
    countLabel: 'Live 3D model',
  },
  {
    slug: 'footwear',
    title: 'Footwear',
    subtitle: 'Material-variant runners & minimal forms',
    countLabel: 'Native 3D variants',
  },
  {
    slug: 'studio-objects',
    title: 'Studio Objects',
    subtitle: 'Cameras, desk tools & refined essentials',
    countLabel: 'Gallery & 3D planned',
  },
] as const;
