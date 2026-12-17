import { formatDay, formatHour, formatRange, getLang, t } from '../i18n';
import { HOURS, isPast, slotId } from '../core/schedule';
import { runs } from '../core/selection';
import { freeCount, slotStatusOf } from '../app/derive';
import type { AppStore } from '../app/state';
import { h, setText, toggleClass } from './dom';

interface Row { li: HTMLLIElement; time: HTMLElement; slot: HTMLButtonElement; label: HTMLElement }

/**
 * Twelve fixed rows that are reused for every day: switching day or language only
 * updates text/classes in place, so nothing moves.
 */
export function mountHourList(root: HTMLElement, store: AppStore, onTap: (id: string) => void): void {
  const headTitle = h('span');
  const headCount = h('span', { class: 'count' });
  const head = h('h2', { class: 'day-head' }, headTitle, headCount);
  const list = h('ol', { class: 'hours' });
  const main = h('main', {}, head, list);
  root.append(main);

  const rows: Row[] = HOURS.map(hour => {
    const time = h('span', { class: 't tnum' }, formatHour(hour));
    const label = h('span', { class: 'label' });
    const slot = h('button', { class: 'slot loading', type: 'button' }, label);
    const li = h('li', { class: 'row' }, time, slot);
    list.append(li);
    return { li, time, slot, label };
  });

  rows.forEach((r, i) => {
    r.slot.addEventListener('click', () => {
      onTap(slotId(store.get().day, HOURS[i]));
    });
  });

  const render = () => {
    const s = store.get();
    const lang = getLang();
    const status = slotStatusOf(s.booked ?? new Map(), s.mine, s.now);
    setText(headTitle, formatDay(s.day, lang).long);
    setText(headCount, s.booked === null ? '' : t('remaining', { n: freeCount(s.day, status) }));

    const selRuns = runs([...s.selected].filter(id => id.startsWith(s.day)));
    const mineRuns = runs([...s.mine].filter(id => id.startsWith(s.day)));
    const runOf = (id: string) => [...selRuns, ...mineRuns].find(r => r.ids.includes(id));

    rows.forEach((r, i) => {
      const id = slotId(s.day, HOURS[i]);
      const st = s.booked === null ? 'loading' : s.selected.has(id) ? 'sel' : status(id);
      const run = st === 'sel' || st === 'mine' ? runOf(id) : undefined;
      const first = run?.ids[0] === id;
      const last = run?.ids[run.ids.length - 1] === id;

      for (const c of ['loading', 'sel', 'mine', 'booked', 'past']) toggleClass(r.slot, c, st === c);
      toggleClass(r.slot, 'join', Boolean(run) && !first);
      toggleClass(r.slot, 'joinb', Boolean(run) && !last);
      toggleClass(r.li, 'is-past', st === 'past');
      r.slot.disabled = st === 'loading' || st === 'booked' || st === 'past' || st === 'mine';

      let text = '';
      if (st === 'free') text = t('slotFree');
      else if (st === 'booked') text = t('slotBooked');
      else if (st === 'past') text = t('slotPast');
      else if (run && first) {
        const range = t('runLabel', { range: formatRange(run.start, run.end), n: run.end - run.start });
        text = st === 'mine' ? `✓ ${t('slotMine')} · ${range}` : range;
      }
      setText(r.label, text);

      r.slot.setAttribute('aria-pressed', String(st === 'sel'));
      r.slot.setAttribute('aria-label', `${formatHour(HOURS[i])}, ${text || (st === 'sel' ? t('barSummary', { n: 1 }) : t('slotMine'))}`);
    });
  };

  /**
   * On opening a day, skip hours that are already over: the hour in progress sits at the
   * top (under the sticky day heading) so the list starts at "now". Other days start at the top.
   */
  let autoTop = -1; // scrollTop we last set; -1 once the user has scrolled on their own
  const scrollToNow = () => requestAnimationFrame(() => {
    const { day, now } = store.get();
    const next = HOURS.findIndex(hour => !isPast(slotId(day, hour), now));
    const i = next === -1 ? rows.length - 1 : Math.max(0, next - 1);
    const offset = i === 0 ? -main.scrollTop : rows[i].li.getBoundingClientRect().top - main.getBoundingClientRect().top - head.offsetHeight;
    main.scrollTop += offset;
    autoTop = main.scrollTop;
  });

  render();
  scrollToNow();
  // Web fonts change row heights after first paint: line up again unless the user already scrolled.
  void document.fonts?.ready.then(() => { if (main.scrollTop === autoTop) scrollToNow(); });
  store.subscribe((s, p) => {
    if (s.booked !== p.booked || s.mine !== p.mine || s.selected !== p.selected || s.day !== p.day || s.lang !== p.lang || s.now !== p.now) render();
    if (s.day !== p.day) scrollToNow();
  });

  // Horizontal swipe on the list moves between days.
  let x0 = 0, y0 = 0;
  list.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  list.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    root.dispatchEvent(new CustomEvent('swipe-day', { detail: dx < 0 ? 1 : -1 }));
  }, { passive: true });
}
