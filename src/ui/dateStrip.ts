import { formatDay, getLang, t } from '../i18n';
import { HOURS, slotId, upcomingDays } from '../core/schedule';
import { freeCount, slotStatusOf } from '../app/derive';
import type { AppStore } from '../app/state';
import { h, setText, toggleClass } from './dom';

const kstToday = (now: Date): string => new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);

export function mountDateStrip(root: HTMLElement, store: AppStore): void {
  const nav = h('div', { class: 'doors', role: 'tablist' });
  const prev = h('button', { class: 'doors-arrow prev', type: 'button', 'aria-hidden': 'true', tabindex: -1 }, '‹');
  const next = h('button', { class: 'doors-arrow next', type: 'button', 'aria-hidden': 'true', tabindex: -1 }, '›');
  root.append(h('div', { class: 'doors-wrap' }, nav, prev, next));

  // Desktop: vertical wheel scrolls the strip sideways; arrows page through it.
  nav.addEventListener('wheel', e => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || nav.scrollWidth <= nav.clientWidth) return;
    e.preventDefault();
    nav.scrollBy({ left: e.deltaY, behavior: 'auto' });
  }, { passive: false });
  const page = (dir: number) => nav.scrollBy({ left: dir * nav.clientWidth * 0.8, behavior: 'smooth' });
  prev.addEventListener('click', () => page(-1));
  next.addEventListener('click', () => page(1));
  const syncArrows = () => {
    prev.hidden = nav.scrollLeft <= 2;
    next.hidden = nav.scrollLeft + nav.clientWidth >= nav.scrollWidth - 2;
  };
  nav.addEventListener('scroll', syncArrows, { passive: true });
  window.addEventListener('resize', syncArrows);
  // Keyboard: left/right moves between days.
  nav.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const days = upcomingDays(store.get().now);
    const target = days[days.indexOf(store.get().day) + (e.key === 'ArrowRight' ? 1 : -1)];
    if (target) { e.preventDefault(); store.set({ day: target }); doors.get(target)?.el.focus(); }
  });
  const doors = new Map<string, { el: HTMLButtonElement; n: HTMLElement; w: HTMLElement; c: HTMLElement }>();

  const render = () => {
    const s = store.get();
    const days = upcomingDays(s.now);
    for (const [day, d] of doors) if (!days.includes(day)) { d.el.remove(); doors.delete(day); }
    const status = slotStatusOf(s.booked ?? new Map(), s.mine, s.now);
    const today = kstToday(s.now);
    for (const day of days) {
      let d = doors.get(day);
      if (!d) {
        const n = h('span', { class: 'n tnum' }); const w = h('span', { class: 'w' }); const c = h('span', { class: 'c' });
        const el = h('button', { class: 'door', role: 'tab', type: 'button', onclick: () => store.set({ day }) }, n, w, c);
        nav.append(el);
        d = { el, n, w, c };
        doors.set(day, d);
      }
      const f = formatDay(day, getLang());
      setText(d.n, f.num);
      setText(d.w, f.weekday);
      const open = freeCount(day, status);
      const hasMine = HOURS.some(hr => s.mine.has(slotId(day, hr)));
      setText(d.c, s.booked === null ? '' : open ? t('doorRemaining', { n: open }) : t('dayFull'));
      toggleClass(d.el, 'full', s.booked !== null && open === 0 && !hasMine);
      toggleClass(d.el, 'today', day === today);
      toggleClass(d.el, 'has-mine', hasMine);
      d.el.setAttribute('aria-selected', String(day === s.day));
      d.el.tabIndex = day === s.day ? 0 : -1;
      d.el.setAttribute('aria-label', `${f.long}${s.booked === null ? '' : `, ${open ? t('remaining', { n: open }) : t('dayFull')}`}`);
    }
  };

  render();
  requestAnimationFrame(syncArrows);
  store.subscribe((s, p) => {
    if (s.booked !== p.booked || s.mine !== p.mine || s.day !== p.day || s.lang !== p.lang || s.now !== p.now) render();
    if (s.day !== p.day) doors.get(s.day)?.el.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
  });
}
