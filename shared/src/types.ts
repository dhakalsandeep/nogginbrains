/**
 * Shared types for NogginBrains.
 * Used by both the API (authoritative scorer) and the web client (preview).
 */

export type Category = 'P' | 'L' | 'M' | 'V' | 'S';

export const CATEGORY_NAMES: Record<Category, string> = {
  P: 'Pattern',
  L: 'Logic',
  M: 'Math',
  V: 'Verbal',
  S: 'Spatial',
};

export const CATEGORY_COLORS: Record<Category, string> = {
  P: '#fb7185', // pink
  L: '#a78bfa', // violet
  M: '#06b6d4', // teal
  V: '#fbbf24', // amber
  S: '#34d399', // emerald
};

export type Difficulty = 1 | 2 | 3;

export interface Question {
  id: number;
  cat: Category;
  diff: Difficulty;
  q: string;
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  weight: number;
  explanation: string;
}

/** A question stripped of its answer + explanation for client display. */
export interface PublicQuestion {
  id: number;
  cat: Category;
  diff: Difficulty;
  q: string;
  options: [string, string, string, string];
}

export interface AnswerInput {
  question_id: number;
  chosen: 0 | 1 | 2 | 3;
  response_time_ms: number;
}

export interface CategoryScore {
  cat: Category;
  correct: number;
  total: number;
  weighted_score: number;
  max_weighted: number;
  percent: number;
}

export interface TestResult {
  iq: number;
  label: string;
  percentile: number;
  raw_score: number;
  max_score: number;
  by_category: CategoryScore[];
}

export type TestMode = 'full' | 'daily' | 'challenge';
