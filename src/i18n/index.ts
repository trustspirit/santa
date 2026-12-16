import { langFromQuery } from '../core/preview';
import type { Lang } from '../core/units';
import { en, ko, type StringKey } from './strings';

const STORAGE_KEY = 'santa.lang';
const DICTS: Record<Lang, Record<StringKey, string>> = { ko, en };
const listeners = new Set<(l: Lang) => void>();

/** `?lang=` wins, then the visitor's saved choice, then English. */
export function pickInitialLang(search: string, saved: string | null): Lang {
  const fromQuery = langFromQuery(search);
  if (fromQuery) return fromQuery;
  if (saved === 'ko' || saved === 'en') return saved;
  return 'en';
}

function initialLang(): Lang {
  if (typeof location === 'undefined' || typeof localStorage === 'undefined') return 'en';
  const lang = pickInitialLang(location.search, localStorage.getItem(STORAGE_KEY));
  if (langFromQuery(location.search)) localStorage.setItem(STORAGE_KEY, lang);
  return lang;
}

let current: Lang = initialLang();

export const getLang = (): Lang => current;

export function setLang(lang: Lang): void {
  current = lang;
  localStorage.setItem(STORAGE_KEY, lang);
  document.documentElement.lang = lang;
  // keep the address shareable: Korean is ?lang=kor, English is the plain url
  const url = new URL(location.href);
  if (lang === 'ko') url.searchParams.set('lang', 'kor');
  else url.searchParams.delete('lang');
  history.replaceState(history.state, '', url);
  listeners.forEach(fn => fn(lang));
}

export function onLangChange(fn: (l: Lang) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function t(key: StringKey, vars: Record<string, string | number> = {}): string {
  return DICTS[current][key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}

const WEEK_KO = ['일', '월', '화', '수', '목', '금', '토'];
const WEEK_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEK_EN_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDay(day: string, lang: Lang = current): { num: string; weekday: string; long: string; short: string } {
  const d = new Date(`${day}T00:00:00Z`);
  const wd = d.getUTCDay();
  const m = d.getUTCMonth() + 1;
  const num = String(d.getUTCDate());
  if (lang === 'ko') return { num, weekday: WEEK_KO[wd], long: `${m}월 ${num}일 ${WEEK_KO[wd]}요일`, short: `${m}/${num}(${WEEK_KO[wd]})` };
  return { num, weekday: WEEK_EN[wd], long: `${WEEK_EN_LONG[wd]}, ${MONTH_EN[m - 1]} ${num}`, short: `${WEEK_EN[wd]} ${m}/${num}` };
}

const hh = (h: number): string => `${String(h).padStart(2, '0')}:00`;
export const formatRange = (start: number, end: number): string => `${hh(start)}–${hh(end)}`;
export const formatHour = hh;
