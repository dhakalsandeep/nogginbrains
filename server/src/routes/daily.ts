/**
 * Daily route: returns today's 3 questions, or the already-completed run.
 *
 *  GET /api/daily
 *    → { state: 'pending', date, questions: [...] }
 *    → { state: 'completed', date, test_id, iq, label }
 */

import { Router, type Response } from 'express';
import { QUESTIONS, type PublicQuestion } from '@nogginbrains/shared';
import { prisma } from '../db/client.js';
import { NotFoundError } from '../lib/errors.js';
import { type AuthedRequest, requireAuth } from '../middleware/auth.js';
import { isoDate, startOfUtcDay } from '../services/streak-service.js';
import { pickDailyTest } from '../services/question-service.js';

export const dailyRouter: Router = Router();

dailyRouter.get('/', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const userId = req.user!.id;
    const today = startOfUtcDay(new Date());
    const todayIso = isoDate(today);

    const existing = await prisma.dailyCompletion.findUnique({
      where: { userId_date: { userId, date: today } },
      include: { user: false },
    });

    if (existing) {
      const t = await prisma.test.findUnique({ where: { id: existing.testId } });
      if (!t) throw new NotFoundError('Daily run is missing its test record');
      res.json({
        state: 'completed',
        date: todayIso,
        test_id: t.id,
        iq: t.iq,
        label: t.label,
        percentile: t.percentile,
        by_category: t.categoryBreakdown,
      });
      return;
    }

    const ids = pickDailyTest(userId, todayIso);
    const byId = new Map(QUESTIONS.map((q) => [q.id, q] as const));
    const questions: PublicQuestion[] = ids.map((id) => {
      const q = byId.get(id)!;
      return { id: q.id, cat: q.cat, diff: q.diff, q: q.q, options: q.options };
    });
    res.json({ state: 'pending', date: todayIso, questions });
  } catch (err) {
    next(err);
  }
});
