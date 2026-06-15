/**
 * Short-lived in-memory store for OAuth state tokens.
 *
 * Why not JWT for the state? The state cookie roundtrip is easier to reason
 * about, and a 10-minute TTL + cleanup is plenty. A future migration to
 * Redis is a 5-line change.
 */

interface StateEntry {
  redirectAfter: string; // e.g. "/dashboard" or "challenge/<id>"
  createdAt: number;
  // 'register' tells the callback to auto-create the account if no match.
  intent: 'login' | 'register' | 'challenge';
  challengeId?: string;
}

const STATE_TTL_MS = 10 * 60 * 1000;

const store = new Map<string, StateEntry>();

export function createState(entry: Omit<StateEntry, 'createdAt'>): string {
  cleanup();
  const token = cryptoRandom(32);
  store.set(token, { ...entry, createdAt: Date.now() });
  return token;
}

export function consumeState(token: string): StateEntry | null {
  cleanup();
  const entry = store.get(token);
  if (!entry) return null;
  store.delete(token);
  return entry;
}

function cleanup(): void {
  const cutoff = Date.now() - STATE_TTL_MS;
  for (const [k, v] of store) {
    if (v.createdAt < cutoff) store.delete(k);
  }
}

function cryptoRandom(bytes: number): string {
  // Node 22 has global crypto.webcrypto
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}
