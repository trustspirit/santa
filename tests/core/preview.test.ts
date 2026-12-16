import { describe, expect, it } from 'vitest';
import { langFromQuery, previewFor } from '../../src/core/preview';

describe('langFromQuery', () => {
  it.each([
    ['?lang=en', 'en'], ['?lang=eng', 'en'], ['?lang=EN', 'en'],
    ['?lang=ko', 'ko'], ['?lang=kor', 'ko'], ['?lang=kr', 'ko'],
  ])('%s → %s', (q, lang) => expect(langFromQuery(q)).toBe(lang));
  it('ignores a missing or unknown lang', () => {
    expect(langFromQuery('')).toBeNull();
    expect(langFromQuery('?lang=fr')).toBeNull();
  });
});

describe('previewFor', () => {
  it('English is the default: plain url, default image', () => {
    const p = previewFor('en', 'https://santa.example');
    expect(p.title).toBe('Volunteer as Santa · Light the World Giving Machine');
    expect(p.image).toBe('https://santa.example/og-image.png');
    expect(p.url).toBe('https://santa.example/');
    expect(p.locale).toBe('en_US');
  });
  it('Korean keeps ?lang=kor in its url and uses the Korean image', () => {
    const p = previewFor('ko', 'https://santa.example');
    expect(p.title).toBe('산타 봉사 신청 · 세상을 비추라 기부 자판기');
    expect(p.image).toBe('https://santa.example/og-image-ko.png');
    expect(p.url).toBe('https://santa.example/?lang=kor');
  });
});
