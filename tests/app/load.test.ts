import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  fetchSlotStatus: vi.fn(),
  subscribeSlots: vi.fn(),
  mySlots: vi.fn(),
}));
vi.mock('../../src/api/slots', () => ({ fetchSlotStatus: api.fetchSlotStatus, subscribeSlots: api.subscribeSlots }));
vi.mock('../../src/api/volunteer', () => ({ mySlots: api.mySlots }));
vi.mock('../../src/api/client', () => ({ supabase: {} }));

import { load, startApp } from '../../src/app/app';
import { saveIdentity } from '../../src/core/identity';

const A = '2026-12-19T12', B = '2026-12-19T13';
const deferred = <T>() => { let resolve!: (v: T) => void; const p = new Promise<T>(r => (resolve = r)); return { p, resolve }; };
const flush = () => new Promise(r => setTimeout(r, 0));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  document.body.innerHTML = '<div id="app"></div>';
  api.subscribeSlots.mockReturnValue(() => {});
  api.mySlots.mockResolvedValue([]);
  api.fetchSlotStatus.mockResolvedValue(new Map([[A, false], [B, false]]));
});

describe('slot status loading', () => {
  it('refetches when the live channel first connects, catching changes made before the socket was up', async () => {
    const store = startApp(document.getElementById('app')!, { openBooking() {}, openMine() {} });
    await flush();
    api.fetchSlotStatus.mockResolvedValue(new Map([[A, true], [B, false]]));
    const onStatus = api.subscribeSlots.mock.calls[0][1] as (s: 'live' | 'reconnecting') => void;
    onStatus('live');
    await flush();
    expect(store.get().booked?.get(A)).toBe(true);
  });

  it('ignores a response that arrives after a newer one', async () => {
    const store = startApp(document.getElementById('app')!, { openBooking() {}, openMine() {} });
    await flush();
    const older = deferred<Map<string, boolean>>(), newer = deferred<Map<string, boolean>>();
    api.fetchSlotStatus.mockReturnValueOnce(older.p).mockReturnValueOnce(newer.p);
    const first = load(store), second = load(store);
    newer.resolve(new Map([[A, true]]));
    await second;
    older.resolve(new Map([[A, false]]));
    await first;
    expect(store.get().booked?.get(A)).toBe(true);
  });

  it('drops selected hours that the fresh status shows as taken', async () => {
    const store = startApp(document.getElementById('app')!, { openBooking() {}, openMine() {} });
    await flush();
    store.set({ selected: new Set([A, B]) });
    api.fetchSlotStatus.mockResolvedValue(new Map([[A, true], [B, false]]));
    await load(store);
    expect([...store.get().selected]).toEqual([B]);
  });

  it('keeps known own hours when looking them up fails', async () => {
    saveIdentity({ stakeId: 'jeju', ward: '제주 지부', name: '산타', phone: '01012345678' });
    const store = startApp(document.getElementById('app')!, { openBooking() {}, openMine() {} });
    await flush();
    store.set({ mine: new Set([A]) });
    api.fetchSlotStatus.mockResolvedValue(new Map([[A, true], [B, false]]));
    api.mySlots.mockRejectedValue(new Error('offline'));
    await load(store);
    expect([...store.get().mine]).toEqual([A]);
  });
});
