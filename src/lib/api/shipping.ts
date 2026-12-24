import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type WeightSlab = 'under_500g' | '500g_1kg' | '1kg_2kg';
export type ShippingRateRow = Database['public']['Tables']['shipping_rates']['Row'];

export const DEFAULT_SHIPPING_RATES: ShippingRateRow[] = [
  {
    slab: 'under_500g',
    label: 'Under 500g',
    rate_paise: 4900,
    free_above_paise: 149900,
    sort_order: 1,
    updated_at: '',
  },
  {
    slab: '500g_1kg',
    label: '500g – 1kg',
    rate_paise: 7900,
    free_above_paise: 149900,
    sort_order: 2,
    updated_at: '',
  },
  {
    slab: '1kg_2kg',
    label: '1kg – 2kg',
    rate_paise: 11900,
    free_above_paise: 149900,
    sort_order: 3,
    updated_at: '',
  },
];

const SLAB_WEIGHT_RANK: Record<WeightSlab, number> = {
  under_500g: 1,
  '500g_1kg': 2,
  '1kg_2kg': 3,
};

export function formatWeightSlabLabel(slab?: string | null): string {
  switch (slab) {
    case 'under_500g':
      return 'Under 500g';
    case '1kg_2kg':
      return '1kg – 2kg';
    case '500g_1kg':
    default:
      return '500g – 1kg';
  }
}

export async function fetchShippingRates(): Promise<ShippingRateRow[]> {
  if (!supabase) return DEFAULT_SHIPPING_RATES;
  const { data, error } = await supabase
    .from('shipping_rates')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error || !data || data.length === 0) {
    return DEFAULT_SHIPPING_RATES;
  }
  return data;
}

export function calculateWeightShippingEstimate(params: {
  items: { weightSlab?: WeightSlab | null }[];
  subtotalPaise: number;
  rates: ShippingRateRow[];
}): {
  slab: WeightSlab;
  slabLabel: string;
  shippingPaise: number;
  freeAbovePaise: number | null;
  remainingForFreePaise: number;
  isFree: boolean;
} {
  const activeRates = params.rates.length > 0 ? params.rates : DEFAULT_SHIPPING_RATES;
  let heaviest: WeightSlab = 'under_500g';

  for (const item of params.items) {
    const slab: WeightSlab = item.weightSlab ?? '500g_1kg';
    if (SLAB_WEIGHT_RANK[slab] > SLAB_WEIGHT_RANK[heaviest]) {
      heaviest = slab;
    }
  }

  const matched =
    activeRates.find((r) => r.slab === heaviest) ??
    activeRates[0] ??
    DEFAULT_SHIPPING_RATES[1];

  const freeAbovePaise = matched.free_above_paise;
  const isFree =
    params.items.length === 0 ||
    (freeAbovePaise !== null && params.subtotalPaise >= freeAbovePaise);

  const remainingForFreePaise =
    freeAbovePaise !== null && params.subtotalPaise < freeAbovePaise
      ? freeAbovePaise - params.subtotalPaise
      : 0;

  return {
    slab: heaviest,
    slabLabel: matched.label,
    shippingPaise: isFree ? 0 : matched.rate_paise,
    freeAbovePaise,
    remainingForFreePaise,
    isFree,
  };
}
