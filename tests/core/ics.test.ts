import { describe, expect, it } from 'vitest';
import { buildIcs } from '../../src/core/ics';

describe('buildIcs', () => {
  const ics = buildIcs([{ day: '2026-12-19', start: 12, end: 15, ids: [] }, { day: '2026-12-20', start: 10, end: 11, ids: [] }], '산타 봉사');
  it('has one event per run in Seoul time', () => {
    expect(ics).toContain('DTSTART;TZID=Asia/Seoul:20261219T120000');
    expect(ics).toContain('DTEND;TZID=Asia/Seoul:20261219T150000');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  });
  it('uses CRLF line endings and the summary', () => {
    expect(ics).toContain('SUMMARY:산타 봉사\r\n');
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
  });
});
