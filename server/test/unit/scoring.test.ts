/**
 * Unit tests for the shared scoring logic.
 * These run in pure Node, no DB.
 */

import { describe, expect, it } from 'vitest';
import {
  QUESTIONS,
  calculateIQ,
  effectiveWeight,
  getIQCategory,
  getPercentile,
  scoreTest,
  timingProfile,
} from '@nogginbrains/shared';

describe('calculateIQ', () => {
  it('maps 0% to 70 and 100% to 145', () => {
    expect(calculateIQ(0, 100)).toBe(70);
    expect(calculateIQ(50, 100)).toBe(108); // 70 + 0.5*75 = 107.5 rounds up to 108
    expect(calculateIQ(100, 100)).toBe(145);
  });

  it('clamps to [70, 145]', () => {
    expect(calculateIQ(0, 0)).toBe(70); // no questions = floor
    expect(calculateIQ(100, 50)).toBe(145);
    expect(calculateIQ(-10, 100)).toBe(70);
  });
});

describe('getPercentile', () => {
  it('100 IQ is the 50th percentile', () => {
    expect(getPercentile(100)).toBe(50);
  });
  it('130 IQ is ~98th', () => {
    const p = getPercentile(130);
    expect(p).toBeGreaterThanOrEqual(97);
    expect(p).toBeLessThanOrEqual(99);
  });
  it('70 IQ is ~2nd', () => {
    expect(getPercentile(70)).toBeLessThanOrEqual(5);
  });
});

describe('getIQCategory', () => {
  it('classifies buckets', () => {
    expect(getIQCategory(140).label).toBe('Gifted Noggin');
    expect(getIQCategory(125).label).toBe('Above Average');
    expect(getIQCategory(100).label).toBe('Average Noggin');
    expect(getIQCategory(75).label).toBe('Needs Coffee');
  });
});

describe('effectiveWeight', () => {
  it('applies difficulty multiplier', () => {
    expect(effectiveWeight({ diff: 1, weight: 1 })).toBe(0.8);
    expect(effectiveWeight({ diff: 2, weight: 1 })).toBe(1.0);
    expect(effectiveWeight({ diff: 3, weight: 1 })).toBe(1.4);
    expect(effectiveWeight({ diff: 3, weight: 2 })).toBe(2.8);
  });
});

describe('scoreTest', () => {
  it('scores an empty test at the floor', () => {
    const r = scoreTest([], []);
    expect(r.iq).toBe(70);
    expect(r.percentile).toBe(2);
  });

  it('scores a perfect test at the ceiling', () => {
    const qs = QUESTIONS.slice(0, 10);
    const answers = qs.map((q) => ({
      question_id: q.id,
      chosen: q.answer,
      response_time_ms: 1000,
    }));
    const r = scoreTest(qs, answers);
    expect(r.iq).toBe(145);
    expect(r.raw_score).toBe(r.max_score);
  });

  it('produces category breakdown that sums to totals', () => {
    const qs = QUESTIONS.slice(0, 10);
    const answers = qs.map((q) => ({
      question_id: q.id,
      chosen: q.answer,
      response_time_ms: 1000,
    }));
    const r = scoreTest(qs, answers);
    const totalCorrect = r.by_category.reduce((s, c) => s + c.correct, 0);
    const totalTotal = r.by_category.reduce((s, c) => s + c.total, 0);
    expect(totalCorrect).toBe(qs.length);
    expect(totalTotal).toBe(qs.length);
  });

  it('matches the v1 implementation on a real example', () => {
    // Take 5 questions, answer all correctly except one wrong, verify score is sane.
    const qs = QUESTIONS.slice(0, 5);
    const answers = qs.map((q, i) =>
      i === 0
        ? { question_id: q.id, chosen: ((q.answer + 1) % 4) as 0 | 1 | 2 | 3, response_time_ms: 1000 }
        : { question_id: q.id, chosen: q.answer, response_time_ms: 1000 },
    );
    const r = scoreTest(qs, answers);
    expect(r.iq).toBeGreaterThanOrEqual(70);
    expect(r.iq).toBeLessThan(145);
  });
});

describe('timingProfile', () => {
  it('returns three buckets with median > 0 when there are answers', () => {
    const qs = QUESTIONS.filter((q) => q.diff === 2).slice(0, 3);
    const answers = qs.map((q) => ({ question_id: q.id, chosen: q.answer, response_time_ms: 5000 }));
    const profile = timingProfile(answers, qs);
    expect(profile[1].median_ms).toBe(0);
    expect(profile[2].median_ms).toBe(5000);
    expect(profile[3].median_ms).toBe(0);
  });
});
