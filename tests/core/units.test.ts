import { describe, expect, it } from 'vitest';
import { canonicalWard, listUnits } from '../../src/core/units';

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
