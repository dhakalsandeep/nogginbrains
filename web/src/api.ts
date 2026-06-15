/**
 * Tiny API wrapper around fetch. Sends cookies, throws ApiError on non-2xx.
 */

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: unknown;
  signal?: AbortSignal;
}

export async function api<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
  const init: RequestInit = {
    method: opts.method ?? 'GET',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
  };
  if (opts.body !== undefined) init.body = JSON.stringify(opts.body);
  if (opts.signal) init.signal = opts.signal;

  const res = await fetch(path, init);

  if (res.status === 204) return undefined as T;

  let payload: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { error: { code: 'parse_error', message: text } };
    }
  }

  if (!res.ok) {
    const err = (payload as { error?: { code?: string; message?: string; details?: unknown } } | null)
      ?.error;
    throw new ApiError(
      res.status,
      err?.code ?? 'http_error',
      err?.message ?? `${res.status} ${res.statusText}`,
      err?.details,
    );
  }
  return payload as T;
}

// ===== Typed endpoint helpers =====

export interface User {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
}

export interface TestSummary {
  id: string;
  mode: 'FULL' | 'DAILY' | 'CHALLENGE';
  started_at: string;
  finished_at: string;
  duration_ms: number;
  iq: number;
  label: string;
  percentile: number;
  raw_score: number;
  max_score: number;
  answered_count: number;
  challenge_id: string | null;
}

export interface TestDetail {
  test: TestSummary & { by_category: CategoryScore[] | null };
  questions: Array<{
    id: number;
    cat: string;
    diff: number;
    q: string;
    options: string[];
    explanation: string;
    chosen: number | null;
    correct_answer: number;
    correct: boolean;
    response_time_ms: number | null;
  }>;
}

export interface CategoryScore {
  cat: string;
  correct: number;
  total: number;
  weighted_score: number;
  max_weighted: number;
  percent: number;
}

export interface HistoryResponse {
  items: TestSummary[];
  next_cursor: string | null;
}

export interface TimelineResponse {
  iq_over_time: Array<{ date: string; iq: number; test_id: string; mode: string }>;
  by_category: Record<string, { correct: number; total: number; percent: number }>;
  by_difficulty: Record<string, { correct: number; total: number; percent: number }>;
  by_hour: Array<{ hour: number; count: number }>;
  totals: {
    tests: number;
    best_iq: number | null;
    avg_iq: number | null;
    total_questions_answered: number;
  };
}

export interface StreakResponse {
  streak: {
    current: number;
    longest: number;
    lastDate: string | null;
    freezeTokens: number;
  };
  calendar: Array<{ date: string; count: number }>;
}

export interface DailyResponse {
  state: 'pending' | 'completed';
  date: string;
  questions?: Array<{ id: number; cat: string; diff: number; q: string; options: string[] }>;
  test_id?: string;
  iq?: number;
  label?: string;
  percentile?: number;
  by_category?: CategoryScore[];
}

export interface Challenge {
  id: string;
  from: { id: string; displayName: string; avatarUrl: string | null };
  to: { id: string; displayName: string; avatarUrl: string | null } | null;
  to_handle: string;
  message: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'RESOLVED' | 'EXPIRED' | 'CANCELLED';
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
  resolved_at: string | null;
  winner_id: string | null;
  direction: 'sent' | 'received';
}

// ===== Concrete endpoints =====

export const Auth = {
  me: () => api<{ user: User }>('/api/auth/me'),
  register: (body: { email: string; password: string; display_name: string }) =>
    api<{ user: User }>('/api/auth/register', { method: 'POST', body }),
  login: (body: { email: string; password: string }) =>
    api<{ user: User }>('/api/auth/login', { method: 'POST', body }),
  logout: () => api<{ ok: true }>('/api/auth/logout', { method: 'POST' }),
  googleUrl: () => '/api/auth/google',
  githubUrl: () => '/api/auth/github',
};

export const Tests = {
  start: (mode: 'full' | 'daily' = 'full') =>
    api<{
      test_id: string;
      mode: 'full' | 'daily';
      signature?: string;
      questions: Array<{ id: number; cat: string; diff: number; q: string; options: string[] }>;
      daily_already_completed?: boolean;
    }>('/api/tests', { method: 'POST', body: { mode } }),
  answer: (testId: string, answers: Array<{ question_id: number; chosen: number; response_time_ms: number }>) =>
    api<{ saved: number }>(`/api/tests/${testId}/answers`, { method: 'POST', body: { answers } }),
  finalize: (testId: string, signature?: string) =>
    api<{
      test_id: string;
      iq: number;
      label: string;
      percentile: number;
      raw_score: number;
      max_score: number;
      by_category: CategoryScore[];
      duration_ms: number;
      streak: { current: number; longest: number; updated: boolean } | null;
    }>(`/api/tests/${testId}/finalize`, { method: 'POST', body: signature ? { signature } : {} }),
};

export const History = {
  list: (limit = 20, cursor?: string) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (cursor) params.set('cursor', cursor);
    return api<HistoryResponse>(`/api/history?${params}`);
  },
  detail: (id: string) => api<TestDetail>(`/api/history/${id}`),
};

export const Timeline = {
  get: () => api<TimelineResponse>('/api/timeline'),
};

export const Streak = {
  get: () => api<StreakResponse>('/api/streak'),
  spendFreeze: () => api<{ ok: boolean; reason?: string; streak?: StreakResponse['streak'] }>(
    '/api/streak/freeze',
    { method: 'POST' },
  ),
};

export const Daily = {
  get: () => api<DailyResponse>('/api/daily'),
};

export const Challenges = {
  list: () => api<{ items: Challenge[] }>('/api/challenges'),
  create: (to: string, message?: string) =>
    api<{ id: string; question_ids: number[]; expires_at: string }>('/api/challenges', {
      method: 'POST',
      body: { to, message },
    }),
  accept: (id: string) =>
    api<{
      test_id: string;
      questions: Array<{ id: number; cat: string; diff: number; q: string; options: string[] }>;
    }>(`/api/challenges/${id}/accept`, { method: 'POST' }),
  detail: (id: string) =>
    api<{
      id: string;
      from: { id: string; displayName: string; avatarUrl: string | null };
      to: { id: string; displayName: string; avatarUrl: string | null } | null;
      status: string;
      scores: Array<{ test_id: string; user_id: string; iq: number; finished_at: string }>;
      winner_id: string | null;
      expires_at: string;
    }>(`/api/challenges/${id}`),
};
