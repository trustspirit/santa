import { toRpcArgs, type Identity } from '../core/identity';
import { supabase } from './client';

export type BookResult =
  | { ok: true; booked: string[] }
  | { ok: false; conflicts?: string[]; error?: 'invalid' };
export type CancelResult =
  | { ok: true; cancelled: string[] }
  | { ok: false; error: 'not_owner' | 'too_late'; slots: string[] };

export async function bookSlots(i: Identity, ids: string[]): Promise<BookResult> {
  const { data, error } = await supabase.rpc('book_slots', { ...toRpcArgs(i), p_slot_ids: ids });
  if (error) throw error;
  return data as BookResult;
}

export async function cancelSlots(i: Identity, ids: string[]): Promise<CancelResult> {
  const { data, error } = await supabase.rpc('cancel_slots', { ...toRpcArgs(i), p_slot_ids: ids });
  if (error) throw error;
  return data as CancelResult;
}

export async function mySlots(i: Identity): Promise<string[]> {
  const { data, error } = await supabase.rpc('my_slots', toRpcArgs(i));
  if (error) throw error;
  return (data as string[]) ?? [];
}
