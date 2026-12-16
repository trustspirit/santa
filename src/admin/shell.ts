import { getLang, setLang, t } from '../i18n';
import logoSvg from '../../assets/lighttheworld-logo.svg?raw';
import { h } from '../ui/dom';
import { go } from './router';

/** Shared admin frame: logo, title, language toggle, optional extra actions. */
export function adminFrame(root: HTMLElement, title: string, actions: HTMLElement[] = []): HTMLElement {
  const logo = h('span', { class: 'logo', role: 'img', 'aria-label': '#LightTheWorld' });
  logo.innerHTML = logoSvg;
  const lang = h('button', { class: 'chip lang', type: 'button' }, t('langToggle'));
  lang.addEventListener('click', () => { setLang(getLang() === 'ko' ? 'en' : 'ko'); go(location.hash || '#/'); });
  const content = h('div', { class: 'admin-content' });
  root.append(h('div', { class: 'app admin' },
    h('header', { class: 'top' },
      h('div', { class: 'top-row' }, h('div', { class: 'brand' }, logo, h('span', { class: 'campaign' }, t('campaign'))), h('div', { class: 'top-actions' }, lang, ...actions)),
      h('h1', {}, title)),
    content));
  return content;
}

export function field(id: string, label: string, input: HTMLInputElement): HTMLElement {
  input.id = id;
  return h('div', { class: 'field' }, h('label', { for: id }, label), input);
}
