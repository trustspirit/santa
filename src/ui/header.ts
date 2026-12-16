import { getLang, setLang, t } from '../i18n';
import type { AppStore } from '../app/state';
import starSvg from '../../assets/star.svg?raw';
import { h, setText } from './dom';

export function mountHeader(root: HTMLElement, store: AppStore, onMine: () => void): void {
  const title = h('h1');
  const campaignText = h('span');
  const mark = h('span', { class: 'mark', 'aria-hidden': 'true' });
  mark.innerHTML = starSvg;
  const campaign = h('p', { class: 'campaign' }, mark, campaignText);
  const line = h('p');
  const lang = h('button', { class: 'chip lang', type: 'button', onclick: () => setLang(getLang() === 'ko' ? 'en' : 'ko') });
  const mine = h('button', { class: 'chip mine', type: 'button', onclick: onMine });
  root.append(h('header', { class: 'top' }, h('div', { class: 'top-row' }, campaign, h('div', { class: 'top-actions' }, lang, mine)), title, line));

  const render = () => {
    setText(campaignText, t('campaign'));
    setText(title, t('title'));
    setText(line, t('dateLine'));
    setText(lang, t('langToggle'));
    setText(mine, t('mySignups'));
  };
  render();
  store.subscribe((s, p) => { if (s.lang !== p.lang) render(); });
}
