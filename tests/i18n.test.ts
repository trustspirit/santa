import { beforeEach, describe, expect, it } from 'vitest';
import { en, ko } from '../src/i18n/strings';
import { formatDay, formatRange, getLang, setLang, t } from '../src/i18n';

describe('strings', () => {
  it('ko and en have identical keys', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ko).sort());
  });
  it('has no empty values', () => {
    for (const v of [...Object.values(ko), ...Object.values(en)]) expect(v.trim()).not.toBe('');
  });
});

describe('t', () => {
  beforeEach(() => localStorage.clear());
  it('interpolates variables', () => {
    setLang('ko');
    expect(t('remaining', { n: 5 })).toBe('5칸 남음');
    setLang('en');
    expect(t('remaining', { n: 5 })).toBe('5 open');
  });
  it('persists the language choice', () => {
    setLang('en');
    expect(localStorage.getItem('santa.lang')).toBe('en');
    expect(getLang()).toBe('en');
  });
});

describe('formatDay', () => {
  it('formats Korean', () => {
    expect(formatDay('2026-12-19', 'ko')).toEqual({ num: '19', weekday: '토', long: '12월 19일 토요일', short: '12/19(토)' });
  });
  it('formats English', () => {
    expect(formatDay('2026-12-19', 'en')).toEqual({ num: '19', weekday: 'Sat', long: 'Saturday, Dec 19', short: 'Sat 12/19' });
  });
});

describe('formatRange', () => {
  it('uses an en dash and zero-padded hours', () => {
    expect(formatRange(12, 15)).toBe('12:00–15:00');
  });
});

import { pickInitialLang } from '../src/i18n';
describe('initial language', () => {
  it('query beats saved choice, saved beats the English default', () => {
    expect(pickInitialLang('?lang=kor', 'en')).toBe('ko');
    expect(pickInitialLang('?lang=en', 'ko')).toBe('en');
    expect(pickInitialLang('', 'ko')).toBe('ko');
    expect(pickInitialLang('', null)).toBe('en');
  });
});
