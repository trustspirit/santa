import { HOURS, isPast, slotId } from '../core/schedule';
import type { SlotStatus, StatusFn } from '../core/selection';

/** Status of a slot for this viewer. `booked` comes from the public feed; `mine` from my_slots. */
export const slotStatusOf = (booked: ReadonlyMap<string, boolean>, mine: ReadonlySet<string>, now: Date): StatusFn =>
  (id: string): SlotStatus => {
    if (isPast(id, now)) return 'past';
    if (mine.has(id)) return 'mine';
    return booked.get(id) ? 'booked' : 'free';
  };

export const freeCount = (day: string, status: StatusFn): number =>
  HOURS.filter(h => status(slotId(day, h)) === 'free').length;
