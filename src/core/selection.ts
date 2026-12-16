import { parseSlotId } from './schedule';

export type SlotStatus = 'free' | 'booked' | 'mine' | 'past';
export type StatusFn = (id: string) => SlotStatus;
export interface Run { day: string; start: number; end: number; ids: string[] }

/** Tap behavior: each tap toggles exactly one free hour. */
export function toggleSlot(selected: ReadonlySet<string>, id: string, status: StatusFn): Set<string> {
  const next = new Set(selected);
  if (next.has(id)) next.delete(id);
  else if (status(id) === 'free') next.add(id);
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
