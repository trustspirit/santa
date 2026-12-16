import { formatDay, formatRange, getLang, t } from '../i18n';
import { runs } from '../core/selection';
import type { AppStore } from '../app/state';
import { h, setText, toggleClass } from './dom';

export function mountBottomBar(root: HTMLElement, store: AppStore, onSignUp: () => void): void {
  const title = h('b');
  const line = h('span', { class: 'line tnum' });
  const cta = h('button', { class: 'cta', type: 'button', onclick: onSignUp });
  const live = h('div', { class: 'sum', 'aria-live': 'polite' }, title, line);
  root.append(h('footer', { class: 'bar' }, h('div', { class: 'bar-inner' }, live, cta)));

  const render = () => {
    const s = store.get();
    const n = s.selected.size;
    const rs = runs(s.selected);
    setText(title, n ? t('barSummary', { n }) : t('barEmptyTitle'));
    let text = t('barEmptyHint');
    if (n) {
      const first = `${formatDay(rs[0].day, getLang()).short} ${formatRange(rs[0].start, rs[0].end)}`;
      text = rs.length > 1 ? `${first} +${rs.length - 1}` : first;
    }
    setText(line, s.notice ?? text);
    toggleClass(line, 'notice', Boolean(s.notice));
    setText(cta, t('signUp'));
    cta.disabled = n === 0;
  };
  render();
  store.subscribe((s, p) => { if (s.selected !== p.selected || s.notice !== p.notice || s.lang !== p.lang) render(); });
}
