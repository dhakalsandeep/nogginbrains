/**
 * Minimal reactive store. Screens subscribe to changes and re-render.
 *
 * Why not a framework? The PWA is 8 screens with simple state; an extra
 * 30kb of framework is more cost than benefit. If the screen count
 * triples we can swap in Preact.
 */

import type { User } from './api.js';

export interface AppState {
  user: User | null;
  route: string;
  // When a test is running:
  activeTest?: {
    testId: string;
    mode: 'full' | 'daily' | 'challenge';
    signature?: string;
    questions: Array<{ id: number; cat: string; diff: number; q: string; options: string[] }>;
    currentIdx: number;
    answers: Array<{ question_id: number; chosen: number; response_time_ms: number }>;
    startedAt: number;
  };
  // After finalize, cached result for the results screen.
  lastResult?: {
    testId: string;
    iq: number;
    label: string;
    percentile: number;
    by_category: Array<{ cat: string; percent: number; correct: number; total: number }>;
    duration_ms: number;
  };
}

const initial: AppState = { user: null, route: '/' };

let state: AppState = initial;
const listeners = new Set<(s: AppState) => void>();

export function getState(): AppState {
  return state;
}

export function setState(patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)): void {
  const next = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...next };
  for (const fn of listeners) fn(state);
}

export function subscribe(fn: (s: AppState) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
