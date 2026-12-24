import type { Profile } from '../../../src/types/domain';
import { getSupabaseAdmin } from './supabaseAdmin';

export class AuthError extends Error {
  readonly status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

export interface AuthenticatedContext {
  userId: string;
  email: string;
  profile: Profile;
}

/**
 * Verifies the caller's Supabase Bearer JWT and loads their authoritative profile
 * (including role) directly from the database on the server side.
 */
export async function requireAuth(req: Request): Promise<AuthenticatedContext> {
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    throw new AuthError('Authentication required.', 401);
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data: userResult, error: userError } = await supabaseAdmin.auth.getUser(token);

  if (userError || !userResult.user) {
    throw new AuthError('Invalid or expired session.', 401);
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .eq('id', userResult.user.id)
    .single();

  if (profileError || !profile) {
    throw new AuthError('User profile not found.', 403);
  }

  return {
    userId: userResult.user.id,
    email: userResult.user.email || profile.email,
    profile,
  };
}

/**
 * Authoritative server-side Admin check for protected Netlify Functions.
 * Never trusts role claims from client bodies or user metadata.
 */
export async function requireAdmin(req: Request): Promise<AuthenticatedContext> {
  const ctx = await requireAuth(req);
  if (ctx.profile.role !== 'admin') {
    throw new AuthError('Admin access required.', 403);
  }
  return ctx;
}
