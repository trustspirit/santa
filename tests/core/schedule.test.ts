import { describe, expect, it } from 'vitest';
import { ALL_SLOT_IDS, EVENT_DAYS, HOURS, isPast, parseSlotId, slotId, slotStart, upcomingDays } from '../../src/core/schedule';

describe('schedule', () => {
  it('covers 2026-12-17 through 2026-12-27', () => {
    expect(EVENT_DAYS).toHaveLength(11);
    expect(EVENT_DAYS[0]).toBe('2026-12-17');
    expect(EVENT_DAYS[10]).toBe('2026-12-27');
  });

  it('has hourly slots starting 10..21', () => {
    expect(HOURS).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]);
    expect(ALL_SLOT_IDS).toHaveLength(132);
    expect(ALL_SLOT_IDS[0]).toBe('2026-12-17T10');
    expect(ALL_SLOT_IDS[131]).toBe('2026-12-27T21');
  });

  it('builds and parses slot ids with zero-padded hours', () => {
    expect(slotId('2026-12-19', 9)).toBe('2026-12-19T09');
    expect(parseSlotId('2026-12-19T12')).toEqual({ day: '2026-12-19', hour: 12 });
  });

  it('interprets slot start in KST', () => {
    expect(slotStart('2026-12-19T12').toISOString()).toBe('2026-12-19T03:00:00.000Z');
  });

  it('marks a slot past once it has started', () => {
    expect(isPast('2026-12-17T10', new Date('2026-12-17T01:00:00Z'))).toBe(true);
    expect(isPast('2026-12-17T10', new Date('2026-12-17T00:59:59Z'))).toBe(false);
  });
});

describe('upcomingDays', () => {
  it('drops days whose every slot has started', () => {
    // 2026-12-19 22:00 KST: the 19th is over, 20th onward remain
    expect(upcomingDays(new Date('2026-12-19T13:00:00Z'))[0]).toBe('2026-12-20');
  });
  it('keeps today while its last slot has not started', () => {
    // 2026-12-19 20:30 KST: 21:00 still ahead
    expect(upcomingDays(new Date('2026-12-19T11:30:00Z'))[0]).toBe('2026-12-19');
  });
  it('returns all days before the event', () => {
    expect(upcomingDays(new Date('2026-12-16T00:00:00Z'))).toHaveLength(11);
  });
  it('returns nothing after the event', () => {
    expect(upcomingDays(new Date('2026-12-28T00:00:00Z'))).toEqual([]);
  });
});
