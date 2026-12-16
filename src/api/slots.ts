import { supabase } from './client';

export async function fetchSlotStatus(): Promise<Map<string, boolean>> {
  const { data, error } = await supabase.from('slots').select('id, is_booked');
  if (error) throw error;
  return new Map(data.map(r => [r.id as string, r.is_booked as boolean]));
}

/** Live slot updates. `onStatus('live')` after a reconnect means the caller should refetch. */
export function subscribeSlots(
  onChange: (id: string, booked: boolean) => void,
  onStatus: (s: 'live' | 'reconnecting') => void,
): () => void {
  const channel = supabase
    .channel('slots')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'slots' }, payload => {
      const row = payload.new as { id: string; is_booked: boolean };
      onChange(row.id, row.is_booked);
    })
    .subscribe(status => {
      if (status === 'SUBSCRIBED') onStatus('live');
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') onStatus('reconnecting');
    });
  return () => void supabase.removeChannel(channel);
}
