import { describe, expect, it } from 'vitest';
import { canonicalWard, listUnits, searchWards } from '../../src/core/units';

describe('unit directory', () => {
  it('has 12 stakes and 5 districts with 102 wards and branches', () => {
    const units = listUnits();
    expect(units).toHaveLength(17);
    expect(units.filter(u => u.type === 'stake')).toHaveLength(12);
    expect(units.reduce((n, u) => n + u.wards.length, 0)).toBe(102);
  });
  it('includes the Seoul military district with 7 branches', () => {
    expect(listUnits().find(u => u.id === 'seoul-military')?.wards).toHaveLength(7);
  });
});

describe('searchWards', () => {
  it('matches Korean partial input', () => {
    expect(searchWards('seoul-south', '강남', 'ko').map(w => w.ko)).toEqual(['강남1 와드', '강남2 와드']);
  });
  it('matches English input case-insensitively', () => {
    expect(searchWards('seoul-south', 'gangnam', 'en')).toHaveLength(2);
  });
  it('ignores spaces', () => {
    expect(searchWards('seoul-south', '강남 1', 'ko').map(w => w.ko)).toEqual(['강남1 와드']);
  });
  it('ranks prefix matches first', () => {
    expect(searchWards('seoul-military', '군', 'ko')[0].ko).toBe('군산 군인 지부');
  });
  it('returns all wards of the unit for an empty query', () => {
    expect(searchWards('jeju', '', 'ko')).toHaveLength(2);
  });
});

describe('canonicalWard', () => {
  it('normalizes Korean spacing to the official name', () => {
    expect(canonicalWard('seoul-south', '강남1와드')).toBe('강남1 와드');
  });
  it('maps English names to the Korean official name', () => {
    expect(canonicalWard('seoul-south', 'Gangnam 1st Ward')).toBe('강남1 와드');
  });
  it('keeps free text as trimmed input', () => {
    expect(canonicalWard('seoul-south', '  새 와드 ')).toBe('새 와드');
  });
});
