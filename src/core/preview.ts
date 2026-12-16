import type { Lang } from './units';

/** `?lang=en|eng` → en, `?lang=ko|kor|kr` → ko, anything else → null. */
export function langFromQuery(search: string): Lang | null {
  const v = new URLSearchParams(search).get('lang')?.toLowerCase();
  if (v === 'en' || v === 'eng') return 'en';
  if (v === 'ko' || v === 'kor' || v === 'kr') return 'ko';
  return null;
}

export interface Preview { lang: Lang; title: string; siteName: string; description: string; image: string; url: string; locale: string }

/** Link-preview (Open Graph) text per language (English is the default, Korean is ?lang=kor); the Worker writes these into index.html for crawlers. */
export function previewFor(lang: Lang, origin: string): Preview {
  if (lang === 'en') {
    return {
      lang, locale: 'en_US',
      title: 'Volunteer as Santa · Light the World Giving Machine',
      siteName: 'Light the World Giving Machine',
      description: 'Dec 17–27, daily 10 am–10 pm. Pick the hours you can serve as Santa.',
      image: `${origin}/og-image.png`,
      url: `${origin}/`,
    };
  }
  return {
    lang, locale: 'ko_KR',
    title: '산타 봉사 신청 · 세상을 비추라 기부 자판기',
    siteName: '세상을 비추라 기부 자판기',
    description: '12월 17일–27일, 매일 10시–22시. 원하는 시간을 골라 산타 봉사를 신청하세요.',
    image: `${origin}/og-image-ko.png`,
    url: `${origin}/?lang=kor`,
  };
}
