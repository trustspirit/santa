import type { Lang } from '../core/units';

export interface Store<S> { get(): S; set(patch: Partial<S>): void; subscribe(fn: (s: S, prev: S) => void): () => void }

export function createStore<S extends object>(initial: S): Store<S> {
  let state = initial;
  const subs = new Set<(s: S, prev: S) => void>();
  return {
    get: () => state,
    set(patch) {
      const prev = state;
      state = { ...state, ...patch };
      subs.forEach(fn => fn(state, prev));
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}

export interface AppState {
  lang: Lang;
  now: Date;
  day: string;
  booked: Map<string, boolean> | null; // null while loading
  mine: Set<string>;
  selected: Set<string>;
  connection: 'live' | 'reconnecting';
  notice: string | null;
}
export type AppStore = Store<AppState>;
