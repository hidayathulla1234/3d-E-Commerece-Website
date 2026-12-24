import { requireSupabase } from '@/lib/supabase';
import type { Address, AddressInsert, AddressUpdate, Profile } from '@/types/domain';

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateProfile(
  userId: string,
  input: { full_name: string; phone: string | null },
): Promise<Profile> {
  const supabase = requireSupabase();
  // Explicitly only sends non-role fields; role is protected by RLS & DB trigger.
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: input.full_name,
      phone: input.phone,
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function fetchAddresses(userId: string): Promise<Address[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('addresses')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data;
}

export async function createAddress(input: AddressInsert): Promise<Address> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('addresses')
    .insert(input)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateAddress(
  id: string,
  userId: string,
  input: AddressUpdate,
): Promise<Address> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('addresses')
    .update(input)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteAddress(id: string, userId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('addresses')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
}

export async function setDefaultAddress(id: string, userId: string): Promise<Address> {
  return updateAddress(id, userId, { is_default: true });
}
