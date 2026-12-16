import { toRpcArgs, type Identity } from '../core/identity';
import { supabase } from './client';

const KEY = 'santa.admin';
export const getToken = (): string | null => localStorage.getItem(KEY);
export const setToken = (t: string): void => localStorage.setItem(KEY, t);
export const clearToken = (): void => localStorage.removeItem(KEY);

export class AuthError extends Error {
  constructor(readonly reason: 'unauthorized' | 'must_change_credentials') { super(reason); }
}

async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    if (error.code === '28000') {
      const reason = error.message.includes('must_change') ? 'must_change_credentials' : 'unauthorized';
      if (reason === 'unauthorized') clearToken();
      throw new AuthError(reason);
    }
    throw error;
  }
  return data as T;
}
const tok = () => getToken() ?? '';

export interface RosterRow {
  slot_id: string; starts_at: string; stake_id: string | null; ward_name: string | null;
  name: string | null; phone: string | null; booked_at: string | null;
}
export interface CancellationRow {
  slot_id: string; at: string; actor: 'self' | 'admin'; stake_id: string; ward_name: string; name: string; phone: string;
}
type LoginResult = { token: string; must_change: boolean } | { error: 'invalid' | 'locked' | 'username_taken' | 'invite_invalid' };

export const adminLogin = (username: string, password: string) =>
  call<LoginResult>('admin_login', { p_username: username, p_password: password });
export const adminMe = () => call<{ username: string; must_change: boolean }>('admin_me', { p_token: tok() });
export const adminChangeCredentials = (username: string, password: string) =>
  call<{ ok: true } | { error: 'invalid' | 'username_taken' }>('admin_change_credentials', { p_token: tok(), p_username: username, p_password: password });
export const adminLogout = () => call<void>('admin_logout', { p_token: tok() });
export const adminRoster = () => call<RosterRow[]>('admin_roster', { p_token: tok() });
export const adminRecentCancellations = (limit = 50) =>
  call<CancellationRow[]>('admin_recent_cancellations', { p_token: tok(), p_limit: limit });
export const adminAssign = (i: Identity, ids: string[]) =>
  call<{ ok: boolean; conflicts?: string[]; error?: string }>('admin_assign', { p_token: tok(), ...toRpcArgs(i), p_slot_ids: ids });
export const adminCancel = (ids: string[]) => call<{ ok: boolean }>('admin_cancel', { p_token: tok(), p_slot_ids: ids });
export const adminCreateInvite = () => call<string>('admin_create_invite', { p_token: tok() });
export const adminRedeemInvite = (invite: string, username: string, password: string) =>
  call<LoginResult>('admin_redeem_invite', { p_invite: invite, p_username: username, p_password: password });
