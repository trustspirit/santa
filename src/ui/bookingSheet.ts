import { bookSlots } from '../api/volunteer';
import { isCompleteIdentity, loadSavedIdentity, saveIdentity, type Identity } from '../core/identity';
import { buildIcs } from '../core/ics';
import { runs, type Run } from '../core/selection';
import { formatDay, formatRange, getLang, t } from '../i18n';
import type { AppStore } from '../app/state';
import { h } from './dom';
import { createIdentityForm } from './identityForm';
import { showMine } from './mySheet';
import { openSheet, type SheetHandle } from './sheet';

const runText = (r: Run): string => `${formatDay(r.day, getLang()).short} ${formatRange(r.start, r.end)}`;
const runList = (rs: Run[], cls = 'picked') => h('ul', { class: cls }, ...rs.map(r => h('li', { class: 'tnum' }, runText(r))));

/** Booking flow inside one bottom sheet: form → (conflict ↔ retry) → success. */
export function openBookingSheet(store: AppStore): void {
  const ids = [...store.get().selected];
  if (!ids.length) return;
  const sheet = openSheet(h('div'), { label: t('sheetTitle') });
  showForm(sheet, store, ids);
}

function showForm(sheet: SheetHandle, store: AppStore, ids: string[]): void {
  const form = createIdentityForm(loadSavedIdentity());
  const error = h('p', { class: 'form-error', role: 'alert' });
  const submit = h('button', { class: 'cta', type: 'submit' }, t('confirm'));
  const sync = () => { submit.disabled = !form.isValid(); };
  form.onChange(sync);
  sync();

  const el = h('form', { novalidate: true },
    h('h2', {}, t('sheetTitle')),
    runList(runs(ids)),
    form.el,
    h('div', { class: 'actions' }, error, submit));

  el.addEventListener('submit', async e => {
    e.preventDefault();
    const identity = form.value();
    if (!isCompleteIdentity(identity)) return;
    submit.disabled = true;
    submit.textContent = t('submitting');
    error.textContent = '';
    await submitBooking(sheet, store, identity, ids, msg => {
      error.textContent = msg;
      submit.disabled = false;
      submit.textContent = t('confirm');
    });
  });
  sheet.setContent(el);
}

async function submitBooking(sheet: SheetHandle, store: AppStore, identity: Identity, ids: string[], fail: (msg: string) => void): Promise<void> {
  try {
    const res = await bookSlots(identity, ids);
    if (res.ok) {
      saveIdentity(identity);
      const s = store.get();
      const booked = new Map(s.booked ?? []);
      res.booked.forEach(id => booked.set(id, true));
      store.set({ mine: new Set([...s.mine, ...res.booked]), booked, selected: new Set() });
      showSuccess(sheet, store, runs(res.booked));
    } else if (res.conflicts?.length) {
      const s = store.get();
      const booked = new Map(s.booked ?? []);
      res.conflicts.forEach(id => booked.set(id, true));
      store.set({ booked });
      showConflict(sheet, store, identity, ids, res.conflicts);
    } else {
      fail(t('invalidInput'));
    }
  } catch {
    fail(t('networkError'));
  }
}

function showConflict(sheet: SheetHandle, store: AppStore, identity: Identity, ids: string[], conflicts: string[]): void {
  const remaining = ids.filter(id => !conflicts.includes(id));
  const error = h('p', { class: 'form-error', role: 'alert' });
  const retry = h('button', { class: 'cta', type: 'button' }, t('conflictBookRemaining'));
  const reselect = h('button', { class: 'btn', type: 'button' }, t('conflictReselect'));

  retry.addEventListener('click', async () => {
    retry.disabled = true;
    retry.textContent = t('submitting');
    await submitBooking(sheet, store, identity, remaining, msg => {
      error.textContent = msg;
      retry.disabled = false;
      retry.textContent = t('conflictBookRemaining');
    });
  });
  reselect.addEventListener('click', () => {
    store.set({ selected: new Set(remaining) });
    sheet.close();
  });

  sheet.setContent(h('div', {},
    h('h2', {}, t('conflictTitle')),
    h('p', { class: 'lede' }, t('conflictTaken')),
    runList(runs(conflicts), 'picked taken'),
    ...(remaining.length ? [h('p', { class: 'lede' }, t('conflictRemaining')), runList(runs(remaining))] : []),
    h('div', { class: 'actions' }, error, ...(remaining.length ? [retry] : []), reselect)));
}

function showSuccess(sheet: SheetHandle, store: AppStore, booked: Run[]): void {
  const done = h('button', { class: 'cta', type: 'button', onclick: () => sheet.close() }, t('done'));
  const cal = h('button', { class: 'btn', type: 'button' }, t('addToCalendar'));
  cal.addEventListener('click', () => {
    const blob = new Blob([buildIcs(booked, t('calendarSummary'))], { type: 'text/calendar;charset=utf-8' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'santa-volunteer.ics' });
    document.body.append(a);
    a.click();
    a.remove();
  });
  const art = h('img', { class: 'success-art', src: '/img/family.webp', alt: '', width: 1200, height: 400 });
  sheet.setContent(h('div', {},
    art,
    h('h2', {}, t('successTitle')),
    runList(booked),
    h('p', { class: 'lede' }, t('successBody')),
    h('div', { class: 'actions' }, done, cal,
      h('button', { class: 'link', type: 'button', onclick: () => showMine(sheet, store) }, t('manageSignups')))));
  setTimeout(() => done.focus({ preventScroll: true }), 50);
}
