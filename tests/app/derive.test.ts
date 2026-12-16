import { describe, expect, it } from 'vitest';
import { freeCount, slotStatusOf } from '../../src/app/derive';

const now = new Date('2026-12-19T03:30:00Z'); // 12/19 12:30 KST
const status = new Map([['2026-12-19T14', true], ['2026-12-19T15', true], ['2026-12-19T16', false]]);
const mine = new Set(['2026-12-19T15']);

describe('slotStatusOf', () => {
  const s = slotStatusOf(status, mine, now);
  it('past wins over everything', () => expect(s('2026-12-19T12')).toBe('past'));
  it('mine before booked', () => expect(s('2026-12-19T15')).toBe('mine'));
  it('booked by others', () => expect(s('2026-12-19T14')).toBe('booked'));
  it('free', () => expect(s('2026-12-19T16')).toBe('free'));
  it('unknown status counts as free (server decides on submit)', () => expect(s('2026-12-19T20')).toBe('free'));
});

describe('freeCount', () => {
  it('counts open hours that have not started', () => {
    // 12/19: hours 13..21 not started = 9, minus booked 14 and 15 = 7
    expect(freeCount('2026-12-19', slotStatusOf(status, mine, now))).toBe(7);
  });
});
