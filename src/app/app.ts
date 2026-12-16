import { fetchSlotStatus, subscribeSlots } from '../api/slots';
import { mySlots } from '../api/volunteer';
import { loadSavedIdentity } from '../core/identity';
import { previewFor } from '../core/preview';
import { EVENT_DAYS, parseSlotId, upcomingDays } from '../core/schedule';
import { pruneUnavailable, toggleSlot } from '../core/selection';
import { formatHour, getLang, onLangChange, t } from '../i18n';
import { mountBottomBar } from '../ui/bottomBar';
import { mountDateStrip } from '../ui/dateStrip';
import { h } from '../ui/dom';
import { mountHeader } from '../ui/header';
import { mountHourList } from '../ui/hourList';
import { slotStatusOf } from './derive';
import { createStore, type AppState, type AppStore } from './state';

export interface AppHooks {
  openBooking(store: AppStore): void;
  openMine(store: AppStore): void;
}

const firstDay = (now: Date): string => upcomingDays(now)[0] ?? EVENT_DAYS[EVENT_DAYS.length - 1];

export function startApp(root: HTMLElement, hooks: AppHooks): AppStore {
  const now = new Date();
  const store = createStore<AppState>({
    lang: getLang(), now, day: firstDay(now), booked: null, mine: new Set(), selected: new Set(), connection: 'live', notice: null,
  });
  const syncTitle = (lang: AppState['lang']) => { document.title = previewFor(lang, location.origin).title; };
  document.documentElement.lang = store.get().lang;
  syncTitle(store.get().lang);
  onLangChange(lang => { syncTitle(lang); store.set({ lang }); });

  const app = h('div', { class: 'app shell' });
  root.append(app);
  mountHeader(app, store, () => hooks.openMine(store));
  mountDateStrip(app, store);
  mountHourList(app, store, id => tap(store, id));
  mountBottomBar(app, store, () => hooks.openBooking(store));
  const banner = h('div', { class: 'banner', role: 'status' });
  app.append(banner);

  app.addEventListener('swipe-day', e => {
    const days = upcomingDays(store.get().now);
    const next = days[days.indexOf(store.get().day) + (e as CustomEvent<number>).detail];
    if (next) store.set({ day: next });
  });

  store.subscribe((s, p) => {
    if (s.connection !== p.connection || s.lang !== p.lang) {
      banner.textContent = t('reconnecting');
      banner.classList.toggle('on', s.connection === 'reconnecting');
    }
  });

  void load(store);
  subscribeSlots(
    (id, booked) => applyRemote(store, id, booked),
    status => {
      store.set({ connection: status });
      // every (re)subscribe refetches: changes made before the socket was up are not replayed
      if (status === 'live') void load(store);
    },
  );
  setInterval(() => tick(store), 30_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(store); void load(store); } });
  return store;
}

function tap(store: AppStore, id: string): void {
  const s = store.get();
  const status = slotStatusOf(s.booked ?? new Map(), s.mine, s.now);
  store.set({ selected: toggleSlot(s.selected, id, status), notice: null });
}

let noticeTimer: ReturnType<typeof setTimeout> | undefined;
export function flashNotice(store: AppStore, text: string): void {
  store.set({ notice: text });
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => store.set({ notice: null }), 3500);
}

function applyRemote(store: AppStore, id: string, booked: boolean): void {
  const s = store.get();
  if (!s.booked) return;
  const map = new Map(s.booked).set(id, booked);
  const { kept, dropped } = pruneUnavailable(s.selected, slotStatusOf(map, s.mine, s.now));
  store.set({ booked: map, ...(dropped.length ? { selected: kept } : {}) });
  if (dropped.length) flashNotice(store, t('justTaken', { time: formatHour(parseSlotId(dropped[0]).hour) }));
}

function tick(store: AppStore): void {
  const now = new Date();
  const s = store.get();
  const days = upcomingDays(now);
  const { kept, dropped } = pruneUnavailable(s.selected, slotStatusOf(s.booked ?? new Map(), s.mine, now));
  store.set({ now, ...(days.includes(s.day) ? {} : { day: firstDay(now) }), ...(dropped.length ? { selected: kept } : {}) });
}

let loadSeq = 0;

/** Fetch slot status (and own hours). Only the newest request's result is applied. */
export async function load(store: AppStore): Promise<void> {
  const seq = ++loadSeq;
  try {
    const identity = loadSavedIdentity();
    const [booked, mine] = await Promise.all([
      fetchSlotStatus(),
      identity ? mySlots(identity).then(ids => new Set(ids), () => null) : Promise.resolve(new Set<string>()),
    ]);
    if (seq !== loadSeq) return;
    const s = store.get();
    const ownHours = mine ?? s.mine;
    const { kept, dropped } = pruneUnavailable(s.selected, slotStatusOf(booked, ownHours, s.now));
    store.set({ booked, mine: ownHours, ...(dropped.length ? { selected: kept } : {}) });
  } catch {
    if (seq === loadSeq) flashNotice(store, t('loadFailed'));
  }
}
