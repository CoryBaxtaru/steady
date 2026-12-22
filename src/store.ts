import { useSyncExternalStore } from 'react';
import { hasExercise } from './data/exercises';
import { dateKey } from './logic/dates';
import { closeStaleWorkout, ensureChains, initialState } from './logic/engine';
import type { AppState } from './types';

/** Everything the app remembers lives under this one localStorage key. */
const KEY = 'steady.v1';

/** Accepts saved or imported data and repairs anything that no longer fits. */
function sanitize(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Partial<AppState>;
  if (data.version !== 1) return null;

  const base = initialState();
  const list = <T>(v: T[] | undefined): T[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);

  const p = data.profile;
  const profile =
    p && typeof p.weightKg === 'number' && typeof p.heightCm === 'number' && Array.isArray(p.equipment) && p.test
      ? p
      : null;

  // A half-saved workout is dropped rather than allowed to break the app.
  const a = data.active;
  const active =
    a && Array.isArray(a.items) && typeof a.index === 'number' && a.items.every((i) => hasExercise(i.exerciseId) && Array.isArray(i.done))
      ? { ...a, events: list(a.events) }
      : null;

  const state: AppState = {
    ...base,
    profile,
    settings: { ...base.settings, ...data.settings },
    chains: profile ? { ...data.chains } : {},
    sessions: list(data.sessions)
      .filter((s) => typeof s.date === 'string' && Array.isArray(s.items))
      .map((s) => ({
        ...s,
        items: s.items.filter((i) => hasExercise(i.exerciseId) && Array.isArray(i.sets)),
        events: list(s.events).filter((e) => hasExercise(e.exerciseId)),
      })),
    weights: list(data.weights).filter((w) => typeof w.date === 'string' && typeof w.kg === 'number'),
    notices: list(data.notices),
    active,
    ...(typeof data.lastBackup === 'string' ? { lastBackup: data.lastBackup } : {}),
  };
  // Exercises may have been renamed or removed since the data was saved.
  if (state.profile) state.chains = ensureChains(state.chains, state.profile).chains;
  return state;
}

function load(): AppState {
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
    const state = text ? sanitize(JSON.parse(text)) : null;
    if (state) return closeStaleWorkout(state, dateKey(), Date.now());
  } catch {
    // Fall through: start fresh rather than crash.
  }
  if (text) {
    // The saved data could not be read. Keep a copy so it is not overwritten for good.
    try {
      localStorage.setItem(`${KEY}.unreadable`, text);
    } catch {
      // ignore
    }
  }
  return initialState();
}

let state: AppState = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked (private mode). The app keeps working in memory.
  }
}

export function getState(): AppState {
  return state;
}

export function update(fn: (s: AppState) => AppState): void {
  const next = fn(state);
  if (next === state) return;
  state = next;
  persist();
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState);
}

/** The backup records its own date, so a restored app doesn't ask for a new one right away. */
export function exportJson(today: string): string {
  return JSON.stringify({ ...state, lastBackup: today }, null, 2);
}

export function importJson(text: string): boolean {
  try {
    const next = sanitize(JSON.parse(text));
    if (!next) return false;
    update(() => next);
    return true;
  } catch {
    return false;
  }
}

export function resetAll(): void {
  update(() => initialState());
}
