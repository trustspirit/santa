import { isValidPhone, phoneDigits } from './phone';
import { canonicalWard } from './units';

export interface Identity { stakeId: string; ward: string; name: string; phone: string }
export interface IdentityArgs { p_stake: string; p_ward: string; p_name: string; p_phone: string }

const KEY = 'santa.identity';

export const toRpcArgs = (i: Identity): IdentityArgs => ({
  p_stake: i.stakeId,
  p_ward: canonicalWard(i.stakeId, i.ward),
  p_name: i.name.trim().replace(/\s+/g, ' '),
  p_phone: phoneDigits(i.phone),
});

export const isCompleteIdentity = (i: Identity): boolean =>
  Boolean(i.stakeId && i.ward.trim() && i.name.trim()) && isValidPhone(i.phone);

export function loadSavedIdentity(): Identity | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return v && typeof v.stakeId === 'string' && typeof v.phone === 'string' ? (v as Identity) : null;
  } catch {
    return null;
  }
}

export const saveIdentity = (i: Identity): void => localStorage.setItem(KEY, JSON.stringify(i));
export const clearIdentity = (): void => localStorage.removeItem(KEY);
