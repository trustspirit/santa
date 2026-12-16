import { afterAll, describe, expect, it } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { localSupabase } from './local-env';

const { url, anonKey, serviceKey } = localSupabase();
const SLOTS = ['2026-12-26T20', '2026-12-26T21'];
const people = Array.from({ length: 10 }, (_, i) => ({
  p_stake: 'seoul-south', p_ward: '강남1 와드', p_name: `동시성테스트${i}`, p_phone: `0109999${String(i).padStart(4, '0')}`,
}));

describe('concurrent booking', () => {
  afterAll(async () => {
    const admin = createClient(url, serviceKey);
    const { data } = await admin.from('volunteers').select('id').like('name', '동시성테스트%');
    const ids = (data ?? []).map(v => v.id);
    await admin.from('booking_events').delete().in('volunteer_id', ids);
    await admin.from('bookings').delete().in('volunteer_id', ids);
    await admin.from('slots').update({ is_booked: false }).in('id', SLOTS);
    await admin.from('volunteers').delete().in('id', ids);
  });

  it('lets exactly one of ten simultaneous requests win', async () => {
    const results = await Promise.all(
      people.map(p => createClient(url, anonKey).rpc('book_slots', { ...p, p_slot_ids: SLOTS })),
    );
    const bodies = results.map(r => r.data as { ok: boolean; conflicts?: string[] });
    expect(results.every(r => r.error === null)).toBe(true);
    expect(bodies.filter(b => b.ok)).toHaveLength(1);
    expect(bodies.filter(b => !b.ok && (b.conflicts?.length ?? 0) > 0)).toHaveLength(9);

    const admin = createClient(url, serviceKey);
    const { count } = await admin.from('bookings').select('*', { count: 'exact', head: true }).in('slot_id', SLOTS);
    expect(count).toBe(2);
  });

  it('never exposes volunteer data to anon', async () => {
    const { error } = await createClient(url, anonKey).from('volunteers').select('*');
    expect(error?.code).toBe('42501');
  });
});
