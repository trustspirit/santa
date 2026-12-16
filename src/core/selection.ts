import { HOURS, parseSlotId, slotId } from './schedule';

export type SlotStatus = 'free' | 'booked' | 'mine' | 'past';
export type StatusFn = (id: string) => SlotStatus;
export interface Run { day: string; start: number; end: number; ids: string[] }

const LAST_HOUR = HOURS[HOURS.length - 1];

/** Tap behavior: deselect a selected hour; on a day with nothing selected, pick this hour + the next free one. */
export function toggleSlot(selected: ReadonlySet<string>, id: string, status: StatusFn): Set<string> {
  const next = new Set(selected);
  if (next.has(id)) {
    next.delete(id);
    return next;
  }
  if (status(id) !== 'free') return next;

  const { day, hour } = parseSlotId(id);
  const dayHasSelection = [...next].some(s => parseSlotId(s).day === day);
  next.add(id);
  if (!dayHasSelection && hour < LAST_HOUR) {
    const following = slotId(day, hour + 1);
    if (status(following) === 'free') next.add(following);
  }
  return next;
}

/** Contiguous same-day hour runs, chronological; `end` is exclusive. */
export function runs(ids: Iterable<string>): Run[] {
  const sorted = [...ids].sort();
  const result: Run[] = [];
  for (const id of sorted) {
    const { day, hour } = parseSlotId(id);
    const last = result[result.length - 1];
    if (last && last.day === day && last.end === hour) {
      last.end = hour + 1;
      last.ids.push(id);
    } else {
      result.push({ day, start: hour, end: hour + 1, ids: [id] });
    }
  }
  return result;
}

export function pruneUnavailable(selected: ReadonlySet<string>, status: StatusFn): { kept: Set<string>; dropped: string[] } {
  const kept = new Set<string>();
  const dropped: string[] = [];
  for (const id of selected) (status(id) === 'free' ? kept.add(id) : dropped.push(id));
  return { kept, dropped };
}
