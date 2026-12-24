export interface ModelVariantOption {
  id: string;
  label: string;
  hex: string;
  /** Exact glTF KHR_materials_variants name when supported natively by the .glb */
  materialVariantName?: string;
  /** Subtle PBR tint applied only when the .glb lacks KHR_materials_variants */
  tintHex?: string;
  priceDeltaPaise?: number;
}

export interface ModelAssetConfig {
  id: string;
  productSlug: string;
  name: string;
  subtitle: string;
  category: string;
  glbUrl: string;
  posterUrl?: string;
  license: string;
  author: string;
  creditUrl: string;
  hasNativeVariants: boolean;
  /** Target largest dimension in normalized studio units */
  targetSize: number;
  initialRotationY: number;
  cameraPosition: [number, number, number];
  orbitTargetY: number;
  variants: ModelVariantOption[];
}

/**
 * Verified, license-safe self-hosted 3D catalog assets under public/models/.
 * Variant names match each model's embedded KHR_materials_variants directly.
 */
export const MODEL_ASSETS: Record<string, ModelAssetConfig> = {
  'sheen-lounge-chair': {
    id: 'sheen-chair',
    productSlug: 'sheen-lounge-chair',
    name: 'Sheen Lounge Chair',
    subtitle: 'Velvet-upholstered lounge chair with tapered solid-wood legs',
    category: 'Seating',
    glbUrl: '/models/SheenChair.glb',
    license: 'CC0 1.0 (Public Domain)',
    author: '© 2020 Wayfair, LLC (Eric Chadwick)',
    creditUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets',
    hasNativeVariants: true,
    targetSize: 2.0,
    initialRotationY: -0.5,
    cameraPosition: [0, 1.15, 3.85],
    orbitTargetY: 0.88,
    variants: [
      { id: 'mango', label: 'Mango Velvet', hex: '#C87D20', materialVariantName: 'Mango Velvet' },
      { id: 'peacock', label: 'Peacock Velvet', hex: '#1E5A68', materialVariantName: 'Peacock Velvet' },
    ],
  },
  'glam-velvet-sofa': {
    id: 'glam-velvet-sofa',
    productSlug: 'glam-velvet-sofa',
    name: 'Glam Velvet Sofa',
    subtitle: 'Low-profile two-seater sofa with sculpted rounded bolsters',
    category: 'Seating',
    glbUrl: '/models/GlamVelvetSofa.glb',
    license: 'CC BY 4.0',
    author: '© 2021 Wayfair, LLC (Eric Chadwick)',
    creditUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets',
    hasNativeVariants: true,
    targetSize: 2.45,
    initialRotationY: -0.32,
    cameraPosition: [0, 0.95, 3.05],
    orbitTargetY: 0.48,
    variants: [
      { id: 'champagne', label: 'Champagne', hex: '#BFA888', materialVariantName: 'Champagne' },
      { id: 'navy', label: 'Navy', hex: '#1D2B44', materialVariantName: 'Navy' },
      { id: 'gray', label: 'Gray', hex: '#7A7E85', materialVariantName: 'Gray' },
      { id: 'black', label: 'Black', hex: '#232428', materialVariantName: 'Black' },
      { id: 'pale-pink', label: 'Pale Pink', hex: '#D8B4BC', materialVariantName: 'Pale Pink' },
    ],
  },
  'iridescence-table-lamp': {
    id: 'iridescence-lamp',
    productSlug: 'iridescence-table-lamp',
    name: 'Iridescence Table Lamp',
    subtitle: 'Cylindrical matte shade over a sculpted iridescent chrome base',
    category: 'Lighting',
    glbUrl: '/models/IridescenceLamp.glb',
    license: 'CC BY 4.0',
    author: '© 2022 Wayfair, LLC (Eric Chadwick)',
    creditUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets',
    hasNativeVariants: false,
    targetSize: 2.05,
    initialRotationY: 0.25,
    cameraPosition: [0, 1.15, 3.0],
    orbitTargetY: 0.92,
    variants: [
      { id: 'iridescent', label: 'Iridescent Chrome', hex: '#D0D5DE' },
      { id: 'obsidian', label: 'Obsidian Chrome', hex: '#2E3138', tintHex: '#5A606D', priceDeltaPaise: 100000 },
      { id: 'bronze', label: 'Warm Bronze', hex: '#7A543E', tintHex: '#A6785A', priceDeltaPaise: 100000 },
    ],
  },
  'variant-studio-runner': {
    id: 'materials-variants-shoe',
    productSlug: 'variant-studio-runner',
    name: 'Variant Studio Runner',
    subtitle: 'Low-top minimalist runner with native glTF material variants',
    category: 'Footwear',
    glbUrl: '/models/MaterialsVariantsShoe.glb',
    license: 'CC BY 4.0',
    author: '© 2021 Shopify',
    creditUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets',
    hasNativeVariants: true,
    targetSize: 2.1,
    initialRotationY: -0.68,
    cameraPosition: [0, 0.72, 2.25],
    orbitTargetY: 0.34,
    variants: [
      { id: 'beach', label: 'Beach', hex: '#D8C7AE', materialVariantName: 'beach' },
      { id: 'midnight', label: 'Midnight', hex: '#24262E', materialVariantName: 'midnight' },
      { id: 'street', label: 'Street', hex: '#6B7A72', materialVariantName: 'street' },
    ],
  },
};

export const HERO_MODEL_ASSET = MODEL_ASSETS['sheen-lounge-chair'];

export const MODEL_ASSET_LIST: ModelAssetConfig[] = Object.values(MODEL_ASSETS);

export function getModelAssetBySlug(slug?: string | null): ModelAssetConfig | null {
  if (!slug) return null;
  return MODEL_ASSETS[slug] ?? null;
}
