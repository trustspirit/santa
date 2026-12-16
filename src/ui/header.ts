import { getLang, setLang, t } from '../i18n';
import type { AppStore } from '../app/state';
import logoSvg from '../../assets/lighttheworld-logo.svg?raw';
import { h, setText } from './dom';

export function mountHeader(root: HTMLElement, store: AppStore, onMine: () => void): void {
  const logo = h('span', { class: 'logo', role: 'img' });
  logo.innerHTML = logoSvg;
  const title = h('h1');
  const campaign = h('span', { class: 'campaign' });
  const dates = h('span');
  const line = h('p', { class: 'dates' }, dates);
  const lang = h('button', { class: 'chip lang', type: 'button', onclick: () => setLang(getLang() === 'ko' ? 'en' : 'ko') });
  const mine = h('button', { class: 'chip mine', type: 'button', onclick: onMine });
  root.append(
    h('header', { class: 'top' },
      h('div', { class: 'top-row' }, h('div', { class: 'brand' }, logo, campaign), h('div', { class: 'top-actions' }, lang, mine)),
      title, line),
  );

  const render = () => {
    logo.setAttribute('aria-label', '#LightTheWorld');
    setText(title, t('title'));
    setText(campaign, t('campaign'));
    campaign.hidden = getLang() === 'en'; // the #LightTheWorld logo already says it in English
    setText(dates, t('dateLine'));
    setText(lang, t('langToggle'));
    setText(mine, t('mySignups'));
  };
  render();
  store.subscribe((s, p) => { if (s.lang !== p.lang) render(); });
}
