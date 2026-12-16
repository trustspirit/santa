import { getLang, setLang, t } from '../i18n';
import type { AppStore } from '../app/state';
import { h, setText } from './dom';

export function mountHeader(root: HTMLElement, store: AppStore, onMine: () => void): void {
  const title = h('h1');
  const line = h('p');
  const lang = h('button', { class: 'chip lang', type: 'button', onclick: () => setLang(getLang() === 'ko' ? 'en' : 'ko') });
  const mine = h('button', { class: 'chip mine', type: 'button', onclick: onMine });
  root.append(h('header', { class: 'top' }, h('div', { class: 'top-row' }, h('div', { class: 'top-actions' }, lang, mine)), title, line));

  const render = () => {
    setText(title, t('title'));
    setText(line, t('dateLine'));
    setText(lang, t('langToggle'));
    setText(mine, t('mySignups'));
  };
  render();
  store.subscribe((s, p) => { if (s.lang !== p.lang) render(); });
}
