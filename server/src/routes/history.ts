/**
 * History routes: paginated test list, single test detail (for review).
 * The detailed review (with explanations) lives at /api/history/:id.
 */

import { Router, type Response } from 'express';
import { z } from 'zod';
import { TestMode, type Test } from '@prisma/client';
import { QUESTIONS } from '@nogginbrains/shared';
import { prisma } from '../db/client.js';
import { ForbiddenError, NotFoundError } from '../lib/errors.js';
import { type AuthedRequest, requireAuth } from '../middleware/auth.js';

export const historyRouter: Router = Router();

const ListQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
  mode: z.enum(['full', 'daily', 'challenge']).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

historyRouter.get('/', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const q = ListQuery.parse(req.query);
    const userId = req.user!.id;

    const where: Record<string, unknown> = { userId, finishedAt: { not: null } };
    if (q.mode) where.mode = q.mode === 'full' ? TestMode.FULL : q.mode === 'daily' ? TestMode.DAILY : TestMode.CHALLENGE;
    if (q.from || q.to) {
      const range: Record<string, Date> = {};
      if (q.from) range.gte = q.from;
      if (q.to) range.lte = q.to;
      where.finishedAt = { ...((where.finishedAt ?? {}) as Record<string, Date>), ...range };
    }

    const tests = await prisma.test.findMany({
      where,
      orderBy: { finishedAt: 'desc' },
      take: q.limit + 1,
      ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
      include: { _count: { select: { answers: true } } },
    });

    const hasMore = tests.length > q.limit;
    const items = tests.slice(0, q.limit).map((t) => ({
      id: t.id,
      mode: t.mode,
      started_at: t.startedAt.toISOString(),
      finished_at: t.finishedAt!.toISOString(),
      duration_ms: t.durationMs,
      iq: t.iq,
      label: t.label,
      percentile: t.percentile,
      raw_score: t.rawScore,
      max_score: t.maxScore,
      answered_count: t._count.answers,
      challenge_id: t.challengeId,
    }));

    res.json({
      items,
      next_cursor: hasMore ? items[items.length - 1]?.id ?? null : null,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Single test with full review: questions, user's answers, correct answer,
 * and the explanation. Mirrors the v1 review screen.
 */
historyRouter.get('/:id', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const id = String(req.params.id);
    const test = await prisma.test.findUnique({
      where: { id },
      include: { answers: { orderBy: { answeredAt: 'asc' } } },
    });
    if (!test) throw new NotFoundError('Test not found');
    if (test.userId !== req.user!.id) throw new ForbiddenError();

    const set = test.questionSet as { core?: number[]; tiebreaker?: number[] };
    const allIds = [...(set.core ?? []), ...(set.tiebreaker ?? [])];
    const byId = new Map(QUESTIONS.map((q) => [q.id, q] as const));
    const questions = allIds.map((qid) => byId.get(qid)).filter(Boolean);

    const answersByQid = new Map(test.answers.map((a) => [a.questionId, a] as const));

    res.json({
      test: {
        id: test.id,
        mode: test.mode,
        started_at: test.startedAt.toISOString(),
        finished_at: test.finishedAt?.toISOString() ?? null,
        duration_ms: test.durationMs,
        iq: test.iq,
        label: test.label,
        percentile: test.percentile,
        raw_score: test.rawScore,
        max_score: test.maxScore,
        by_category: test.categoryBreakdown,
        challenge_id: test.challengeId,
      },
      questions: questions.map((q) => {
        const a = answersByQid.get(q!.id);
        return {
          id: q!.id,
          cat: q!.cat,
          diff: q!.diff,
          q: q!.q,
          options: q!.options,
          explanation: q!.explanation,
          chosen: a?.chosen ?? null,
          correct_answer: q!.answer,
          correct: a?.correct ?? false,
          response_time_ms: a?.responseTimeMs ?? null,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});
