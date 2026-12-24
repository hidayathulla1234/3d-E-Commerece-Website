import { useQuery } from '@tanstack/react-query';
import { fetchShippingRates } from '@/lib/api/shipping';

export const shippingKeys = {
  rates: ['shipping_rates'] as const,
};

export function useShippingRates() {
  return useQuery({
    queryKey: shippingKeys.rates,
    queryFn: fetchShippingRates,
    staleTime: 5 * 60 * 1000,
  });
}
