import data from '../data/units.json';

export type Lang = 'ko' | 'en';
export interface Ward { ko: string; en: string }
export interface Unit { id: string; type: 'stake' | 'district'; ko: string; en: string; wards: Ward[] }

const UNITS = data as Unit[];
const squash = (s: string): string => s.replace(/\s+/g, '').toLowerCase();

export const listUnits = (): Unit[] => UNITS;
export const findUnit = (id: string): Unit | undefined => UNITS.find(u => u.id === id);

/** Substring match on both languages, whitespace/case-insensitive; prefix matches (in `lang`) first. */
export function searchWards(unitId: string, query: string, lang: Lang, limit = 5): Ward[] {
  const wards = findUnit(unitId)?.wards ?? [];
  const q = squash(query);
  if (!q) return wards.slice(0, Math.max(limit, wards.length));
  const hits = wards.filter(w => squash(w.ko).includes(q) || squash(w.en).includes(q));
  const isPrefix = (w: Ward) => squash(w[lang]).startsWith(q) || squash(w.ko).startsWith(q);
  return [...hits.filter(isPrefix), ...hits.filter(w => !isPrefix(w))].slice(0, limit);
}

/** Official Korean ward name when the input matches one (either language), else trimmed free text. */
export function canonicalWard(unitId: string, input: string): string {
  const q = squash(input);
  const match = findUnit(unitId)?.wards.find(w => squash(w.ko) === q || squash(w.en) === q);
  return match ? match.ko : input.trim().replace(/\s+/g, ' ');
}
