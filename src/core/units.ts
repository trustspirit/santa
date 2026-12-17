import data from '../data/units.json';

export type Lang = 'ko' | 'en';
export interface Ward { ko: string; en: string }
export interface Unit { id: string; type: 'stake' | 'district'; ko: string; en: string; wards: Ward[] }

const UNITS = data as Unit[];
const squash = (s: string): string => s.replace(/\s+/g, '').toLowerCase();

export const listUnits = (): Unit[] => UNITS;
export const findUnit = (id: string): Unit | undefined => UNITS.find(u => u.id === id);

/** Official Korean ward name when the input matches one (either language), else trimmed free text. */
export function canonicalWard(unitId: string, input: string): string {
  const q = squash(input);
  const match = findUnit(unitId)?.wards.find(w => squash(w.ko) === q || squash(w.en) === q);
  return match ? match.ko : input.trim().replace(/\s+/g, ' ');
}
