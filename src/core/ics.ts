import type { Run } from './selection';

const stamp = (day: string, hour: number): string => `${day.replace(/-/g, '')}T${String(hour).padStart(2, '0')}0000`;

/** iCalendar file with one event per contiguous run (Asia/Seoul wall time). */
export function buildIcs(runs: Run[], summary: string): string {
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const events = runs.flatMap(r => [
    'BEGIN:VEVENT',
    `UID:santa-${r.day}-${r.start}-${r.end}@santa`,
    `DTSTAMP:${now}`,
    `DTSTART;TZID=Asia/Seoul:${stamp(r.day, r.start)}`,
    `DTEND;TZID=Asia/Seoul:${stamp(r.day, r.end)}`,
    `SUMMARY:${summary}`,
    'END:VEVENT',
  ]);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//santa//signup//KO', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR', ''].join('\r\n');
}
