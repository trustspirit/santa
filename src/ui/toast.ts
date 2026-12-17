import { h } from './dom';

let el: HTMLElement | null = null;
let msg: HTMLElement;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Brief confirmation card above everything (sheets included), announced to screen readers. */
export function toast(text: string, ms = 3500): void {
  if (!el) {
    msg = h('span');
    el = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' }, h('span', { class: 'ic', 'aria-hidden': 'true' }, '✓'), msg);
    document.body.append(el);
  }
  msg.textContent = text;
  el.classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => el?.classList.remove('on'), ms);
}
