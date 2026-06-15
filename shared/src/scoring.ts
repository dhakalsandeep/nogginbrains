/**
 * Pure scoring logic. Mirrors the original questions.js implementation but in TypeScript.
 * The server is the authoritative scorer — never trust the client's IQ.
 */

import type {
  AnswerInput,
  Category,
  CategoryScore,
  Difficulty,
  Question,
  TestResult,
} from './types.js';

const CATEGORIES: Category[] = ['P', 'L', 'M', 'V', 'S'];

/**
 * Effective weight of a question: its base weight scaled by difficulty.
 * diff 1 = 0.8x, diff 2 = 1.0x, diff 3 = 1.4x.
 */
export function effectiveWeight(q: Pick<Question, 'diff' | 'weight'>): number {
  const diffScale = q.diff === 1 ? 0.8 : q.diff === 2 ? 1.0 : 1.4;
  return q.weight * diffScale;
}

/**
 * Map raw score → IQ. 0% → 70, 100% → 145.
 */
export function calculateIQ(rawScore: number, maxScore: number): number {
  if (maxScore <= 0) return 70;
  const pct = rawScore / maxScore;
  const iq = Math.round(70 + pct * 75);
  return Math.max(70, Math.min(145, iq));
}

/**
 * Percentile via normal distribution approximation.
 * Mean 100, SD 15. Returns integer 0-99.
 */
export function getPercentile(iq: number): number {
  const z = (iq - 100) / 15;
  // Approximation of standard normal CDF (Abramowitz & Stegun 7.1.26)
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804 * Math.exp(-(z * z) / 2);
  const p =
    d *
    t *
    (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  const cdf = z > 0 ? 1 - p : p;
  return Math.round(cdf * 100);
}

export function getIQCategory(iq: number): { label: string; emoji: string } {
  if (iq >= 130) return { label: 'Gifted Noggin', emoji: '🌟' };
  if (iq >= 120) return { label: 'Above Average', emoji: '🧠' };
  if (iq >= 110) return { label: 'High Average', emoji: '✨' };
  if (iq >= 90) return { label: 'Average Noggin', emoji: '🙂' };
  if (iq >= 80) return { label: 'Low Average', emoji: '🤔' };
  return { label: 'Needs Coffee', emoji: '☕' };
}

/**
 * Score a completed test.
 *
 * @param questions  The questions that were in the test (with answers).
 * @param answers    The user's answers, in question order. Missing entries are
 *                   treated as unanswered (counted as wrong with 0 time).
 * @param categories Optional list of categories to break down. Defaults to all 5.
 */
export function scoreTest(
  questions: Question[],
  answers: AnswerInput[],
  categories: Category[] = CATEGORIES,
): TestResult {
  const byId = new Map(questions.map((q) => [q.id, q] as const));

  const byCat: Record<Category, { correct: number; total: number; weighted: number; maxW: number }> =
    Object.fromEntries(
      CATEGORIES.map((c) => [
        c,
        { correct: 0, total: 0, weighted: 0, maxW: 0 },
      ]),
    ) as Record<Category, { correct: number; total: number; weighted: number; maxW: number }>;

  let rawScore = 0;
  let maxScore = 0;

  for (const q of questions) {
    const w = effectiveWeight(q);
    const cat = byCat[q.cat];
    cat.total += 1;
    cat.maxW += w;
    maxScore += w;
  }

  for (const a of answers) {
    const q = byId.get(a.question_id);
    if (!q) continue;
    const w = effectiveWeight(q);
    const cat = byCat[q.cat];
    if (a.chosen === q.answer) {
      cat.correct += 1;
      cat.weighted += w;
      rawScore += w;
    }
  }

  const iq = calculateIQ(rawScore, maxScore);
  const percentile = getPercentile(iq);
  const { label } = getIQCategory(iq);

  const by_category: CategoryScore[] = categories.map((cat) => {
    const s = byCat[cat];
    return {
      cat,
      correct: s.correct,
      total: s.total,
      weighted_score: round2(s.weighted),
      max_weighted: round2(s.maxW),
      percent: s.maxW > 0 ? round2((s.weighted / s.maxW) * 100) : 0,
    };
  });

  return {
    iq,
    label,
    percentile,
    raw_score: round2(rawScore),
    max_score: round2(maxScore),
    by_category,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Bucket total response time for a test into a difficulty profile.
 * Returns 0..1 per difficulty tier (1/2/3) representing what fraction of
 * allotted time was used. Used for "time pressure" analytics later.
 */
export function timingProfile(
  answers: AnswerInput[],
  questions: Question[],
): Record<Difficulty, { used_pct: number; median_ms: number }> {
  const out: Record<Difficulty, { used_ms: number; n: number; max_ms: number }> = {
    1: { used_ms: 0, n: 0, max_ms: 0 },
    2: { used_ms: 0, n: 0, max_ms: 0 },
    3: { used_ms: 0, n: 0, max_ms: 0 },
  };

  const byId = new Map(questions.map((q) => [q.id, q] as const));
  // Generous per-question time budget: easy=45s, med=60s, hard=90s.
  const budget: Record<Difficulty, number> = { 1: 45_000, 2: 60_000, 3: 90_000 };

  for (const a of answers) {
    const q = byId.get(a.question_id);
    if (!q) continue;
    const t = Math.min(a.response_time_ms, budget[q.diff] * 2); // cap outliers
    out[q.diff].used_ms += t;
    out[q.diff].n += 1;
    out[q.diff].max_ms += budget[q.diff] * 2;
  }

  const result = {} as Record<Difficulty, { used_pct: number; median_ms: number }>;
  (Object.keys(out) as unknown as Difficulty[]).forEach((d) => {
    const o = out[d];
    result[d] = {
      used_pct: o.max_ms > 0 ? o.used_ms / o.max_ms : 0,
      median_ms: o.n > 0 ? o.used_ms / o.n : 0,
    };
  });
  return result;
}
