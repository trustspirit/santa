/** Fixed event schedule: 2026-12-17..27, hourly slots 10:00–22:00 KST. */
const FIRST_DAY = '2026-12-17';
const DAY_COUNT = 11;
const KST_OFFSET = '+09:00';

const addDays = (day: string, n: number): string => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const EVENT_DAYS: readonly string[] = Array.from({ length: DAY_COUNT }, (_, i) => addDays(FIRST_DAY, i));
export const HOURS: readonly number[] = Array.from({ length: 12 }, (_, i) => 10 + i);

export const slotId = (day: string, hour: number): string => `${day}T${String(hour).padStart(2, '0')}`;

export const parseSlotId = (id: string): { day: string; hour: number } => {
  const [day, hour] = id.split('T');
  return { day, hour: Number(hour) };
};

export const slotStart = (id: string): Date => {
  const { day, hour } = parseSlotId(id);
  return new Date(`${day}T${String(hour).padStart(2, '0')}:00:00${KST_OFFSET}`);
};

export const isPast = (id: string, now: Date): boolean => slotStart(id).getTime() <= now.getTime();

export const ALL_SLOT_IDS: readonly string[] = EVENT_DAYS.flatMap(day => HOURS.map(h => slotId(day, h)));

/** Days that still have at least one slot that has not started. Past days are hidden from the UI. */
export const upcomingDays = (now: Date): string[] =>
  EVENT_DAYS.filter(day => !isPast(slotId(day, HOURS[HOURS.length - 1]), now));
