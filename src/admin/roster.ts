import {
  adminAssign, adminCancel, adminCreateInvite, adminLogout, adminRecentCancellations, adminRoster, clearToken,
  type CancellationRow, type RosterRow,
} from '../api/admin';
import { toCsv } from '../core/csv';
import { formatPhone } from '../core/phone';
import { EVENT_DAYS, parseSlotId } from '../core/schedule';
import { runs } from '../core/selection';
import { findUnit } from '../core/units';
import { formatDay, formatHour, formatRange, getLang, t } from '../i18n';
import { h } from '../ui/dom';
import { createIdentityForm } from '../ui/identityForm';
import { openSheet } from '../ui/sheet';
import { toast } from '../ui/toast';
import { go } from './router';
import { adminFrame } from './shell';

const kstToday = (): string => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

export async function showRoster(root: HTMLElement, username: string): Promise<void> {
  const logout = h('button', { class: 'chip', type: 'button' }, t('adminLogout'));
  logout.addEventListener('click', async () => { await adminLogout().catch(() => {}); clearToken(); go('#/login'); });
  const content = adminFrame(root, t('adminRoster'), [logout]);
  content.append(h('p', { class: 'lede' }, username));

  let rows: RosterRow[] = [];
  let cancels: CancellationRow[] = [];
  let day = EVENT_DAYS.includes(kstToday()) ? kstToday() : EVENT_DAYS[0];
  const selected = new Set<string>();

  const tools = h('div', { class: 'admin-tools' });
  const doors = h('div', { class: 'doors', role: 'tablist' });
  const list = h('ol', { class: 'admin-hours' });
  const recent = h('section', { class: 'admin-recent' });
  const bar = h('div', { class: 'bar-inner' });
  content.append(tools, h('div', { class: 'doors-wrap' }, doors), list, recent);
  root.querySelector('.app')!.append(h('footer', { class: 'bar' }, bar));

  const csv = h('button', { class: 'btn small', type: 'button' }, t('adminCsv'));
  csv.addEventListener('click', () => {
    const blob = new Blob([toCsv(rows, getLang())], { type: 'text/csv;charset=utf-8' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `santa-roster-${kstToday()}.csv` });
    document.body.append(a); a.click(); a.remove();
  });
  const invite = h('button', { class: 'btn small', type: 'button' }, t('adminInvite'));
  invite.addEventListener('click', async () => {
    invite.disabled = true;
    try { await openInvite(); } finally { invite.disabled = false; }
  });
  tools.append(csv, invite);

  async function load(): Promise<void> {
    [rows, cancels] = await Promise.all([adminRoster(), adminRecentCancellations(30)]);
    render();
  }

  function render(): void {
    const lang = getLang();
    doors.replaceChildren(...EVENT_DAYS.map(d => {
      const dayRows = rows.filter(r => r.slot_id.startsWith(d));
      const filled = dayRows.filter(r => r.name).length;
      const f = formatDay(d, lang);
      const b = h('button', { class: `door${d === kstToday() ? ' today' : ''}`, role: 'tab', type: 'button', 'aria-selected': String(d === day) },
        h('span', { class: 'n tnum' }, f.num), h('span', { class: 'w' }, f.weekday), h('span', { class: 'c tnum' }, `${filled}/12`));
      b.addEventListener('click', () => { day = d; selected.clear(); render(); });
      return b;
    }));

    list.replaceChildren(...rows.filter(r => r.slot_id.startsWith(day)).map(r => {
      const hour = parseSlotId(r.slot_id).hour;
      const check = h('input', { type: 'checkbox', 'aria-label': formatHour(hour) }) as HTMLInputElement;
      check.checked = selected.has(r.slot_id);
      check.addEventListener('change', () => { if (check.checked) selected.add(r.slot_id); else selected.delete(r.slot_id); renderBar(); });
      const unit = r.stake_id ? findUnit(r.stake_id) : undefined;
      const who = r.name
        ? h('div', { class: 'who-cell' },
            h('b', {}, r.name),
            h('span', {}, `${r.ward_name} · ${unit ? unit[lang] : r.stake_id}`),
            h('a', { href: `tel:${r.phone}`, class: 'tnum' }, formatPhone(r.phone ?? '')))
        : h('div', { class: 'who-cell empty' }, t('adminEmptySlot'));
      return h('li', { class: r.name ? 'filled' : '' }, h('label', { class: 'pick' }, check, h('span', { class: 't tnum' }, formatHour(hour))), who);
    }));

    recent.replaceChildren(h('h2', {}, t('adminRecentCancels')),
      cancels.length
        ? h('ul', {}, ...cancels.map(c => {
            const { day: d, hour } = parseSlotId(c.slot_id);
            return h('li', {}, h('span', { class: 'tnum' }, `${formatDay(d, lang).short} ${formatRange(hour, hour + 1)}`),
              h('span', {}, `${c.name} · ${c.ward_name}`),
              h('span', { class: 'muted' }, c.actor === 'admin' ? t('adminByAdmin') : t('adminBySelf')));
          }))
        : h('p', { class: 'lede' }, t('adminNoCancels')));
    renderBar();
  }

  function renderBar(): void {
    const ids = [...selected];
    const booked = ids.filter(id => rows.find(r => r.slot_id === id)?.name);
    const open = ids.filter(id => !booked.includes(id));
    const cancelBtn = h('button', { class: 'btn', type: 'button', disabled: !booked.length }, t('adminCancelSelected'));
    const assignBtn = h('button', { class: 'cta', type: 'button', disabled: !open.length || booked.length > 0 }, t('adminAssign'));
    cancelBtn.addEventListener('click', () => openCancel(booked));
    assignBtn.addEventListener('click', () => openAssign(open));
    bar.replaceChildren(h('div', { class: 'sum' }, h('b', {}, t('adminSelectedCount', { n: ids.length }))), cancelBtn, assignBtn);
  }

  function openAssign(ids: string[]): void {
    const form = createIdentityForm(null);
    const error = h('p', { class: 'form-error', role: 'alert' });
    const submit = h('button', { class: 'cta', type: 'submit' }, t('adminAssign'));
    const sync = () => { submit.disabled = !form.isValid(); };
    form.onChange(sync); sync();
    const el = h('form', { novalidate: true }, h('h2', {}, t('adminAssignTitle')),
      h('ul', { class: 'picked' }, ...runs(ids).map(r => h('li', { class: 'tnum' }, `${formatDay(r.day, getLang()).short} ${formatRange(r.start, r.end)}`))),
      form.el, h('div', { class: 'actions' }, error, submit));
    const sheet = openSheet(el, { label: t('adminAssignTitle') });
    el.addEventListener('submit', async e => {
      e.preventDefault();
      submit.disabled = true;
      try {
        const res = await adminAssign(form.value(), ids);
        if (res.ok) { selected.clear(); sheet.close(); toast(t('adminAssigned', { n: ids.length })); await load(); return; }
        error.textContent = res.conflicts?.length ? t('conflictTitle') : t('invalidInput');
      } catch { error.textContent = t('networkError'); }
      submit.disabled = false;
    });
  }

  function openCancel(ids: string[]): void {
    const when = runs(ids).map(r => `${formatDay(r.day, getLang()).short} ${formatRange(r.start, r.end)}`).join(', ');
    const error = h('p', { class: 'form-error', role: 'alert' });
    const yes = h('button', { class: 'cta', type: 'button' }, t('cancelConfirm'));
    const no = h('button', { class: 'btn', type: 'button' }, t('cancelKeep'));
    const sheet = openSheet(h('div', {}, h('h2', {}, t('cancelAsk', { when })), h('div', { class: 'actions' }, error, yes, no)));
    no.addEventListener('click', () => sheet.close());
    yes.addEventListener('click', async () => {
      yes.disabled = true;
      try { await adminCancel(ids); selected.clear(); sheet.close(); toast(t('adminCancelled', { n: ids.length })); await load(); }
      catch { error.textContent = t('networkError'); yes.disabled = false; }
    });
  }

  async function openInvite(): Promise<void> {
    const token = await adminCreateInvite();
    const url = `${location.origin}${location.pathname}#/invite/${token}`;
    const box = h('input', { readonly: true, value: url, class: 'invite-url' }) as HTMLInputElement;
    const copy = h('button', { class: 'cta', type: 'button' }, t('adminCopy'));
    copy.addEventListener('click', async () => { await navigator.clipboard.writeText(url); copy.textContent = t('adminCopied'); });
    const actions = h('div', { class: 'actions' }, copy);
    if (navigator.share) {
      const share = h('button', { class: 'btn', type: 'button' }, t('adminShare'));
      share.addEventListener('click', () => void navigator.share({ title: t('adminRedeemTitle'), url }).catch(() => {}));
      actions.append(share);
    }
    openSheet(h('div', {}, h('h2', {}, t('adminInvite')), h('p', { class: 'lede' }, t('adminInviteReady')), h('div', { class: 'field' }, box), actions));
  }

  try { await load(); } catch { /* auth errors re-route via main */ go('#/login'); }
}
