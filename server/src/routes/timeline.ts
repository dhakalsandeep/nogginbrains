/**
 * Timeline route: aggregations for the dashboard.
 *
 *   GET /api/timeline → {
 *     iq_over_time: [{date, iq, test_id}],   // last 50 finished tests
 *     by_category: { P: {percent, ...}, ... } // career averages
 *     by_difficulty: { 1: {percent}, 2: ..., 3: ... }
 *     by_hour: [24 buckets]                  // hour-of-day distribution
 *     totals: { tests, best_iq, avg_iq, total_questions_answered }
 *   }
 *
 * All aggregates are computed on read; with a single user and the
 * expected < 1k tests in the first year, this is fine. When it isn't,
 * a materialized view + cron is the next step.
 */

import { Router, type Response } from 'express';
import { TestMode, type Test } from '@prisma/client';
import { CATEGORY_NAMES, type Category } from '@nogginbrains/shared';
import { prisma } from '../db/client.js';
import { type AuthedRequest, requireAuth } from '../middleware/auth.js';

export const timelineRouter: Router = Router();

const CATEGORIES: Category[] = Object.keys(CATEGORY_NAMES) as Category[];

timelineRouter.get('/', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const userId = req.user!.id;

    const tests = await prisma.test.findMany({
      where: { userId, finishedAt: { not: null } },
      include: { answers: { select: { cat: true, diff: true, correct: true } } },
      orderBy: { finishedAt: 'asc' },
    });

    const iq_over_time = tests
      .slice(-50)
      .map((t) => ({
        date: t.finishedAt!.toISOString(),
        iq: t.iq ?? 0,
        test_id: t.id,
        mode: t.mode,
      }));

    const byCategory: Record<
      string,
      { correct: number; total: number; percent: number }
    > = Object.fromEntries(
      CATEGORIES.map((c) => [c, { correct: 0, total: 0, percent: 0 }]),
    );
    const byDifficulty: Record<string, { correct: number; total: number; percent: number }> = {
      '1': { correct: 0, total: 0, percent: 0 },
      '2': { correct: 0, total: 0, percent: 0 },
      '3': { correct: 0, total: 0, percent: 0 },
    };
    const byHour: Array<{ hour: number; count: number }> = Array.from(
      { length: 24 },
      (_, h) => ({ hour: h, count: 0 }),
    );
    let totalAnswered = 0;

    for (const t of tests) {
      for (const a of t.answers) {
        byCategory[a.cat]!.total += 1;
        byDifficulty[String(a.diff)]!.total += 1;
        totalAnswered += 1;
        if (a.correct) {
          byCategory[a.cat]!.correct += 1;
          byDifficulty[String(a.diff)]!.correct += 1;
        }
      }
      if (t.finishedAt) {
        byHour[t.finishedAt.getUTCHours()]!.count += 1;
      }
    }

    for (const c of CATEGORIES) {
      const v = byCategory[c]!;
      v.percent = v.total > 0 ? Math.round((v.correct / v.total) * 1000) / 10 : 0;
    }
    for (const d of ['1', '2', '3'] as const) {
      const v = byDifficulty[d]!;
      v.percent = v.total > 0 ? Math.round((v.correct / v.total) * 1000) / 10 : 0;
    }

    const iqs = tests.map((t) => t.iq ?? 0).filter((n) => n > 0);
    const totals = {
      tests: tests.length,
      best_iq: iqs.length ? Math.max(...iqs) : null,
      avg_iq: iqs.length ? Math.round(iqs.reduce((s, n) => s + n, 0) / iqs.length) : null,
      total_questions_answered: totalAnswered,
    };

    res.json({
      iq_over_time,
      by_category: byCategory,
      by_difficulty: byDifficulty,
      by_hour: byHour,
      totals,
    });
  } catch (err) {
    next(err);
  }
});
