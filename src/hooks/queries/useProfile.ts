import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isSupabaseConfigured } from '@/lib/env';
import {
  createAddress,
  deleteAddress,
  fetchAddresses,
  fetchProfile,
  setDefaultAddress,
  updateAddress,
  updateProfile,
} from '@/lib/api/profile';
import type { AddressInsert, AddressUpdate } from '@/types/domain';

export const profileKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  addresses: (userId: string) => ['addresses', userId] as const,
};

export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: profileKeys.profile(userId ?? ''),
    queryFn: () => fetchProfile(userId!),
    enabled: isSupabaseConfigured && Boolean(userId),
    staleTime: 60 * 1000,
  });
}

export function useUpdateProfile(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { full_name: string; phone: string | null }) => {
      if (!userId) throw new Error('Sign in required.');
      return updateProfile(userId, input);
    },
    onSuccess: (updated) => {
      if (userId) {
        queryClient.setQueryData(profileKeys.profile(userId), updated);
      }
    },
  });
}

export function useAddresses(userId: string | undefined) {
  return useQuery({
    queryKey: profileKeys.addresses(userId ?? ''),
    queryFn: () => fetchAddresses(userId!),
    enabled: isSupabaseConfigured && Boolean(userId),
    staleTime: 60 * 1000,
  });
}

export function useCreateAddress(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<AddressInsert, 'user_id'>) => {
      if (!userId) throw new Error('Sign in required.');
      return createAddress({ ...input, user_id: userId });
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: profileKeys.addresses(userId) });
      }
    },
  });
}

export function useUpdateAddress(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: AddressUpdate }) => {
      if (!userId) throw new Error('Sign in required.');
      return updateAddress(id, userId, data);
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: profileKeys.addresses(userId) });
      }
    },
  });
}

export function useDeleteAddress(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => {
      if (!userId) throw new Error('Sign in required.');
      return deleteAddress(id, userId);
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: profileKeys.addresses(userId) });
      }
    },
  });
}

export function useSetDefaultAddress(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => {
      if (!userId) throw new Error('Sign in required.');
      return setDefaultAddress(id, userId);
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: profileKeys.addresses(userId) });
      }
    },
  });
}
