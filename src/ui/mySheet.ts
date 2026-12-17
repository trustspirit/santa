import { cancelSlots, mySlots } from '../api/volunteer';
import { clearIdentity, isCompleteIdentity, loadSavedIdentity, saveIdentity, type Identity } from '../core/identity';
import { slotStart } from '../core/schedule';
import { findUnit } from '../core/units';
import { formatDay, formatRange, getLang, t } from '../i18n';
import type { AppStore } from '../app/state';
import { h } from './dom';
import { createIdentityForm } from './identityForm';
import { openSheet, type SheetHandle } from './sheet';
import { toast } from './toast';

/** "My hours": list own bookings, cancel any hour before it starts, switch person. */
export function openMySheet(store: AppStore): void {
  showMine(openSheet(h('div'), { label: t('myTitle') }), store);
}

/** Render "My hours" into an already open sheet (also used right after booking). */
export function showMine(sheet: SheetHandle, store: AppStore): void {
  const saved = loadSavedIdentity();
  if (saved) void showList(sheet, store, saved);
  else showLookup(sheet, store);
}

function showLookup(sheet: SheetHandle, store: AppStore): void {
  const form = createIdentityForm(null);
  const error = h('p', { class: 'form-error', role: 'alert' });
  const submit = h('button', { class: 'cta', type: 'submit' }, t('myLookup'));
  const sync = () => { submit.disabled = !form.isValid(); };
  form.onChange(sync);
  sync();
  const el = h('form', { novalidate: true }, h('h2', {}, t('myTitle')), h('p', { class: 'lede' }, t('myLookupHint')), form.el, h('div', { class: 'actions' }, error, submit));
  el.addEventListener('submit', async e => {
    e.preventDefault();
    const identity = form.value();
    if (!isCompleteIdentity(identity)) return;
    submit.disabled = true;
    try {
      const mine = await mySlots(identity);
      saveIdentity(identity);
      store.set({ mine: new Set(mine) });
      await showList(sheet, store, identity, mine);
    } catch {
      error.textContent = t('networkError');
      submit.disabled = false;
    }
  });
  sheet.setContent(el);
}

async function showList(sheet: SheetHandle, store: AppStore, identity: Identity, known?: string[]): Promise<void> {
  let mine = known;
  if (!mine) {
    try {
      mine = await mySlots(identity);
      store.set({ mine: new Set(mine) });
    } catch {
      mine = [...store.get().mine];
    }
  }
  const lang = getLang();
  const unit = findUnit(identity.stakeId);
  const who = h('p', { class: 'who' }, `${identity.name} · ${unit ? unit[lang] : identity.stakeId} · ${identity.ward}`);
  const error = h('p', { class: 'form-error', role: 'alert' });
  const now = store.get().now;

  const items = [...mine].sort().filter(id => slotStart(id).getTime() > now.getTime()).map(id => {
    const day = id.slice(0, 10);
    const hour = Number(id.slice(11));
    const when = `${formatDay(day, lang).short} ${formatRange(hour, hour + 1)}`;
    const x = h('button', { class: 'x', type: 'button' }, t('cancel'));
    x.addEventListener('click', () => confirmCancel(sheet, store, identity, id, when));
    return h('li', {}, h('span', { class: 'when tnum' }, when), x);
  });

  const switchBtn = h('button', { class: 'link', type: 'button' }, t('switchPerson'));
  switchBtn.addEventListener('click', () => {
    clearIdentity();
    store.set({ mine: new Set() });
    showLookup(sheet, store);
  });

  sheet.setContent(h('div', {},
    h('h2', {}, t('myTitle')),
    who,
    ...(items.length ? [h('ul', { class: 'mine-list' }, ...items), h('p', { class: 'lede' }, t('myChangeHint'))] : [h('p', { class: 'lede' }, t('myEmpty'))]),
    error,
    h('div', { class: 'actions' },
      h('button', { class: 'cta', type: 'button', onclick: () => sheet.close() }, t('close')),
      switchBtn)));
}

function confirmCancel(sheet: SheetHandle, store: AppStore, identity: Identity, id: string, when: string): void {
  const error = h('p', { class: 'form-error', role: 'alert' });
  const yes = h('button', { class: 'cta', type: 'button' }, t('cancelConfirm'));
  const no = h('button', { class: 'btn', type: 'button', onclick: () => void showList(sheet, store, identity) }, t('cancelKeep'));
  yes.addEventListener('click', async () => {
    yes.disabled = true;
    yes.textContent = t('submitting');
    try {
      const res = await cancelSlots(identity, [id]);
      if (res.ok) {
        const s = store.get();
        const mine = new Set(s.mine); mine.delete(id);
        const booked = new Map(s.booked ?? []); booked.set(id, false);
        store.set({ mine, booked });
        toast(t('cancelled', { when }));
        await showList(sheet, store, identity, [...mine]);
      } else {
        error.textContent = res.error === 'too_late' ? t('tooLate') : t('invalidInput');
        yes.disabled = false;
        yes.textContent = t('cancelConfirm');
      }
    } catch {
      error.textContent = t('networkError');
      yes.disabled = false;
      yes.textContent = t('cancelConfirm');
    }
  });
  sheet.setContent(h('div', {}, h('h2', {}, t('cancelAsk', { when })), error, h('div', { class: 'actions' }, yes, no)));
}
