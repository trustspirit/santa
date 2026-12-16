import { describe, expect, it } from 'vitest';
import { pruneUnavailable, runs, toggleSlot, type SlotStatus } from '../../src/core/selection';

const D = '2026-12-19';
const statusOf = (booked: string[] = [], past: string[] = []) => (id: string): SlotStatus =>
  past.includes(id) ? 'past' : booked.includes(id) ? 'booked' : 'free';

describe('toggleSlot', () => {
  it('selects the tapped hour and the next one by default', () => {
    expect([...toggleSlot(new Set(), `${D}T12`, statusOf())].sort()).toEqual([`${D}T12`, `${D}T13`]);
  });
  it('selects only the last hour of the day', () => {
    expect([...toggleSlot(new Set(), `${D}T21`, statusOf())]).toEqual([`${D}T21`]);
  });
  it('does not extend into a booked hour', () => {
    expect([...toggleSlot(new Set(), `${D}T12`, statusOf([`${D}T13`]))]).toEqual([`${D}T12`]);
  });
  it('adds a single hour when the day already has a selection', () => {
    const sel = new Set([`${D}T12`, `${D}T13`]);
    expect([...toggleSlot(sel, `${D}T14`, statusOf())].sort()).toEqual([`${D}T12`, `${D}T13`, `${D}T14`]);
  });
  it('removes only the tapped hour from a run', () => {
    const sel = new Set([`${D}T12`, `${D}T13`, `${D}T14`]);
    expect([...toggleSlot(sel, `${D}T13`, statusOf())].sort()).toEqual([`${D}T12`, `${D}T14`]);
  });
  it('ignores past and booked hours', () => {
    expect(toggleSlot(new Set(), `${D}T10`, statusOf([], [`${D}T10`])).size).toBe(0);
    expect(toggleSlot(new Set(), `${D}T11`, statusOf([`${D}T11`])).size).toBe(0);
  });
  it('does not mutate the input set', () => {
    const sel = new Set<string>();
    toggleSlot(sel, `${D}T12`, statusOf());
    expect(sel.size).toBe(0);
  });
});

describe('runs', () => {
  it('groups contiguous same-day hours', () => {
    const r = runs([`${D}T12`, `${D}T13`, `${D}T15`, '2026-12-20T10']);
    expect(r.map(x => [x.day, x.start, x.end])).toEqual([[D, 12, 14], [D, 15, 16], ['2026-12-20', 10, 11]]);
    expect(r[0].ids).toEqual([`${D}T12`, `${D}T13`]);
  });
});

describe('pruneUnavailable', () => {
  it('drops slots that became booked', () => {
    const { kept, dropped } = pruneUnavailable(new Set([`${D}T12`, `${D}T13`]), statusOf([`${D}T13`]));
    expect([...kept]).toEqual([`${D}T12`]);
    expect(dropped).toEqual([`${D}T13`]);
  });
});
