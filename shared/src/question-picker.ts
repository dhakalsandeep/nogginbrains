/**
 * Deterministic question selection. Lives in @shared so it can be used
 * by both the server (authoritative) and the seed script.
 */

import type { Category, Question } from './types.js';
import { QUESTIONS } from './questions.js';
const CATEGORIES: Category[] = ['P', 'L', 'M', 'V', 'S'];

export const TEST_CONFIG = {
  coreQuestions: 30,
  tiebreakerCount: 3,
  totalQuestions: 33,
  optionsPerCategory: 6,
} as const;

/** Mulberry32 — small, fast, good enough for picking questions. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable string→u32 hash. FNV-1a. */
function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const ai = a[i] as T;
    const aj = a[j] as T;
    a[i] = aj;
    a[j] = ai;
  }
  return a;
}

function pickBalanced(questions: Question[], perCat: number, rng: () => number): Question[] {
  const byCat: Record<Category, Question[]> = Object.fromEntries(
    CATEGORIES.map((c) => [c, [] as Question[]]),
  ) as Record<Category, Question[]>;
  for (const q of questions) byCat[q.cat].push(q);

  const picked: Question[] = [];
  for (const cat of CATEGORIES) {
    const pool = byCat[cat];
    const easy = pool.filter((q) => q.diff === 1);
    const med = pool.filter((q) => q.diff === 2);
    const hard = pool.filter((q) => q.diff === 3);

    let chosen: Question[] = [];
    if (perCat <= 3) {
      chosen = [
        ...shuffle(easy, rng).slice(0, 1),
        ...shuffle(med, rng).slice(0, 1),
        ...shuffle(hard, rng).slice(0, 1),
      ];
    } else {
      const easyN = Math.ceil(perCat * 0.3);
      const medN = Math.ceil(perCat * 0.4);
      const hardN = perCat - easyN - medN;
      chosen = [
        ...shuffle(easy, rng).slice(0, easyN),
        ...shuffle(med, rng).slice(0, medN),
        ...shuffle(hard, rng).slice(0, hardN),
      ];
    }
    while (chosen.length < perCat) {
      const remaining = pool.filter((q) => !chosen.includes(q));
      if (remaining.length === 0) break;
      const next = remaining[Math.floor(rng() * remaining.length)];
      if (next) chosen.push(next);
    }
    picked.push(...shuffle(chosen.slice(0, perCat), rng));
  }
  return shuffle(picked, rng);
}

/** Pick tiebreakers: prefer the hardest questions not in the core set. */
function pickTiebreakers(core: Question[], rng: () => number): Question[] {
  const hardPool = QUESTIONS.filter((q) => q.diff === 3 && !core.includes(q));
  return shuffle(hardPool, rng).slice(0, TEST_CONFIG.tiebreakerCount);
}

export interface PickedTest {
  core: number[];
  tiebreaker: number[];
  allIds: number[];
}

export function pickFullTest(seed: string): PickedTest {
  const rng = mulberry32(fnv1a(seed));
  const core = pickBalanced(QUESTIONS, TEST_CONFIG.optionsPerCategory, rng);
  const tiebreaker = pickTiebreakers(core, rng);
  return {
    core: core.map((q) => q.id),
    tiebreaker: tiebreaker.map((q) => q.id),
    allIds: [...core.map((q) => q.id), ...tiebreaker.map((q) => q.id)],
  };
}

/**
 * Daily pick: 3 questions, one per category, deterministic per (user, date).
 * Picks from the first 3 of the 5 categories (Pattern, Logic, Math) so a
 * balanced 3-question mini-test, then shuffles the order.
 */
export function pickDailyTest(userId: string, isoDate: string): number[] {
  const rng = mulberry32(fnv1a(`daily:${userId}:${isoDate}`));
  const DAILY_CATS: Category[] = ['P', 'L', 'M'];
  const onePerCategory = DAILY_CATS.map((cat) => {
    const pool = QUESTIONS.filter((q) => q.cat === cat);
    const pick = pool[Math.floor(rng() * pool.length)];
    return pick as Question;
  });
  return shuffle(onePerCategory, rng).map((q) => q.id);
}

/**
 * Challenge pick: 15 questions, deterministic per challenge id. Mix of
 * difficulties, no tiebreakers.
 */
export function pickChallengeSet(challengeId: string): number[] {
  const rng = mulberry32(fnv1a(`challenge:${challengeId}`));
  const core = pickBalanced(QUESTIONS, 3, rng); // 3 per category = 15
  return core.map((q) => q.id);
}
