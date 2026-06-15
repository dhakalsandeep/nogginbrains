/**
 * Tests for the deterministic question picker.
 *
 * Critical invariants:
 *   - Same seed → same questions, every time.
 *   - Daily pick is per-(user,date).
 *   - Core + tiebreaker cover 5 categories with a difficulty mix.
 */

import { describe, expect, it } from 'vitest';
import { QUESTIONS, type Question } from '@nogginbrains/shared';
import {
  pickChallengeSet,
  pickDailyTest,
  pickFullTest,
  TEST_CONFIG,
} from '../../src/services/question-service.js';

describe('pickFullTest', () => {
  it('returns the documented number of questions', () => {
    const t = pickFullTest('seed-a');
    expect(t.core.length).toBe(TEST_CONFIG.coreQuestions);
    expect(t.tiebreaker.length).toBe(TEST_CONFIG.tiebreakerCount);
    expect(t.allIds.length).toBe(TEST_CONFIG.totalQuestions);
  });

  it('core covers all 5 categories', () => {
    const t = pickFullTest('coverage');
    const cats = new Set(t.core.map((id) => QUESTIONS.find((q) => q.id === id)!.cat));
    expect(cats.size).toBe(5);
  });
  it('is deterministic for the same seed', () => {
    const a = pickFullTest('seed-abc');
    const b = pickFullTest('seed-abc');
    expect(a.allIds).toEqual(b.allIds);
  });

  it('produces different sets for different seeds', () => {
    const a = pickFullTest('seed-1');
    const b = pickFullTest('seed-2');
    expect(a.allIds).not.toEqual(b.allIds);
  });


  it('tiebreakers are all hard (diff=3)', () => {
    const t = pickFullTest('tiebreak');
    for (const id of t.tiebreaker) {
      expect(QUESTIONS.find((q) => q.id === id)!.diff).toBe(3);
    }
  });
});

describe('pickDailyTest', () => {
  it('returns 3 questions, one per category, in shuffled order', () => {
    const ids = pickDailyTest('user-1', '2026-06-15');
    expect(ids.length).toBe(3);
    const qs: Question[] = ids.map((id) => QUESTIONS.find((q) => q.id === id)!);
    const cats = new Set(qs.map((q) => q.cat));
    expect(cats.size).toBe(3);
  });

  it('is deterministic per (user, date)', () => {
    const a = pickDailyTest('user-1', '2026-06-15');
    const b = pickDailyTest('user-1', '2026-06-15');
    expect(a).toEqual(b);
  });

  it('changes across dates for the same user', () => {
    const a = pickDailyTest('user-1', '2026-06-15');
    const b = pickDailyTest('user-1', '2026-06-16');
    expect(a).not.toEqual(b);
  });

  it('changes across users on the same date', () => {
    const a = pickDailyTest('alice', '2026-06-15');
    const b = pickDailyTest('bob', '2026-06-15');
    // Not strictly required to be different every time, but in practice it should be.
    // If a flake is reported, loosen this assertion.
    expect(a).not.toEqual(b);
  });
});

describe('pickChallengeSet', () => {
  it('returns 15 questions, deterministic per challenge id', () => {
    const a = pickChallengeSet('challenge-1');
    const b = pickChallengeSet('challenge-1');
    expect(a.length).toBe(15);
    expect(a).toEqual(b);
  });
});
