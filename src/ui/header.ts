import { getLang, setLang, t } from '../i18n';
import type { AppStore } from '../app/state';
import logoSvg from '../../assets/lighttheworld-logo.svg?raw';
import { h, setText } from './dom';

export function mountHeader(root: HTMLElement, store: AppStore, onMine: () => void): void {
  const banner = h('div', { class: 'hero-art', 'aria-hidden': 'true' });
  const logo = h('span', { class: 'logo', role: 'img' });
  logo.innerHTML = logoSvg;
  const campaign = h('p', { class: 'campaign' });
  const title = h('h1');
  const line = h('p', { class: 'dates' });
  const lang = h('button', { class: 'chip lang', type: 'button', onclick: () => setLang(getLang() === 'ko' ? 'en' : 'ko') });
  const mine = h('button', { class: 'chip mine', type: 'button', onclick: onMine });
  root.append(
    banner,
    h('header', { class: 'top' },
      h('div', { class: 'top-row' }, logo, h('div', { class: 'top-actions' }, lang, mine)),
      campaign, title, line),
  );

  const render = () => {
    logo.setAttribute('aria-label', '#LightTheWorld');
    setText(campaign, t('campaign'));
    setText(title, t('title'));
    setText(line, t('dateLine'));
    setText(lang, t('langToggle'));
    setText(mine, t('mySignups'));
  };
  render();
  store.subscribe((s, p) => { if (s.lang !== p.lang) render(); });
}
