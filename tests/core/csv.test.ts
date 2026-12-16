import { describe, expect, it } from 'vitest';
import { toCsv } from '../../src/core/csv';

const row = (over = {}) => ({
  slot_id: '2026-12-19T12', starts_at: '2026-12-19T03:00:00+00:00', stake_id: 'seoul-south', ward_name: '강남1 와드',
  name: '김철수', phone: '01012345678', booked_at: '2026-12-16T10:00:00+00:00', ...over,
});

describe('toCsv', () => {
  it('starts with a UTF-8 BOM and a header', () => {
    const csv = toCsv([row()], 'ko');
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.split('\r\n')[0].slice(1)).toBe('시간,스테이크·지방부,와드·지부,이름,휴대폰 번호,신청 시각');
  });
  it('quotes fields with commas or quotes', () => {
    const line = toCsv([row({ name: '김, "철수"' })], 'ko').split('\r\n')[1];
    expect(line).toContain('"김, ""철수"""');
  });
  it('shows stake names, formatted time and phone, and blanks for open slots', () => {
    const lines = toCsv([row(), row({ slot_id: '2026-12-19T13', stake_id: null, ward_name: null, name: null, phone: null, booked_at: null })], 'ko').split('\r\n');
    expect(lines[1]).toBe('12/19(토) 12:00–13:00,서울 남 스테이크,강남1 와드,김철수,010-1234-5678,12/16 19:00');
    expect(lines[2]).toBe('12/19(토) 13:00–14:00,,,,,');
  });
  it('neutralizes spreadsheet formulas in user input', () => {
    const line = toCsv([row({ name: '=HYPERLINK("x")', ward_name: '+1 와드' })], 'ko').split('\r\n')[1];
    expect(line).toContain(`"'=HYPERLINK(""x"")"`);
    expect(line).toContain(`'+1 와드`);
  });
});
