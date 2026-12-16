// Serves the static site; for the volunteer page it rewrites link-preview meta to match ?lang=
// (crawlers such as KakaoTalk do not run JavaScript, so the HTML itself must carry the right language).
import { langFromQuery, previewFor } from '../src/core/preview';

interface Env { ASSETS: { fetch(req: Request): Promise<Response> } }

const content = (value: string) => ({ element(el: { setAttribute(n: string, v: string): void }) { el.setAttribute('content', value); } });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const res = await env.ASSETS.fetch(request);
    const lang = langFromQuery(url.search);
    if (lang !== 'ko' || !(res.headers.get('content-type') ?? '').includes('text/html')) return res;

    const p = previewFor(lang, url.origin);
    // @ts-expect-error HTMLRewriter is a Workers runtime global
    return new HTMLRewriter()
      .on('html', { element(el: { setAttribute(n: string, v: string): void }) { el.setAttribute('lang', 'ko'); } })
      .on('title', { element(el: { setInnerContent(v: string): void }) { el.setInnerContent(p.title); } })
      .on('meta[property="og:title"]', content(p.title))
      .on('meta[property="og:site_name"]', content(p.siteName))
      .on('meta[property="og:description"]', content(p.description))
      .on('meta[name="description"]', content(p.description))
      .on('meta[property="og:image"]', content(p.image))
      .on('meta[property="og:url"]', content(p.url))
      .on('meta[property="og:locale"]', content(p.locale))
      .transform(res);
  },
};
