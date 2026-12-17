import { h } from './dom';

let el: HTMLElement | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Brief confirmation pill above everything (sheets included), announced to screen readers. */
export function toast(text: string, ms = 3000): void {
  if (!el) {
    el = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' });
    document.body.append(el);
  }
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => el?.classList.remove('on'), ms);
}
