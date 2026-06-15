/**
 * Test routes: create a test run, submit answers (batch), finalize.
 *
 * Flow:
 *   1. POST /api/tests → server picks 30 questions, signs them, returns
 *      { test_id, signature, questions: [{id, cat, diff, q, options}] }
 *   2. POST /api/tests/:id/answers (one or many) → store answers.
 *   3. POST /api/tests/:id/finalize → score, persist, return TestResult.
 *
 * Answers for full tests must include the runToken + signature on finalize.
 */

import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { TestMode, type Answer, type Test } from '@prisma/client';
import { QUESTIONS, scoreTest, type PublicQuestion } from '@nogginbrains/shared';
import { prisma } from '../db/client.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../lib/errors.js';
import { signQuestionSet, verifyQuestionSet } from '../lib/sign.js';
import { type AuthedRequest, requireAuth } from '../middleware/auth.js';
import { TEST_CONFIG, pickDailyTest, pickFullTest } from '../services/question-service.js';
import { updateStreakOnTestCompletion } from '../services/streak-service.js';
import { maybeResolveChallenge } from '../services/challenge-service.js';

export const testsRouter: Router = Router();

const StartBody = z.object({
  mode: z.enum(['full', 'daily']).default('full'),
});

const AnswerBody = z.object({
  question_id: z.number().int().positive(),
  chosen: z.number().int().min(0).max(3),
  response_time_ms: z.number().int().min(0).max(10 * 60 * 1000),
});

const AnswerBatchBody = z.object({
  answers: z.array(AnswerBody).min(1).max(60),
});

const FinalizeBody = z.object({
  // For full tests, the client must echo the signature from start.
  // Daily/challenge runs are bound server-side and don't need one.
  signature: z.string().optional(),
});

// ===== Helpers =====

function stripQuestion(q: (typeof QUESTIONS)[number]): PublicQuestion {
  return {
    id: q.id,
    cat: q.cat,
    diff: q.diff,
    q: q.q,
    options: q.options,
  };
}

function lookupQuestions(ids: number[]) {
  const byId = new Map(QUESTIONS.map((q) => [q.id, q] as const));
  return ids.map((id) => {
    const q = byId.get(id);
    if (!q) throw new BadRequestError(`Unknown question id: ${id}`);
    return q;
  });
}

function projectAnswer(a: Answer) {
  return {
    question_id: a.questionId,
    cat: a.cat,
    diff: a.diff,
    chosen: a.chosen,
    correct: a.correct,
    response_time_ms: a.responseTimeMs,
    answered_at: a.answeredAt.toISOString(),
  };
}

function projectTestSummary(t: Test & { _count?: { answers: number } }) {
  return {
    id: t.id,
    mode: t.mode,
    started_at: t.startedAt.toISOString(),
    finished_at: t.finishedAt?.toISOString() ?? null,
    duration_ms: t.durationMs,
    iq: t.iq,
    label: t.label,
    percentile: t.percentile,
    raw_score: t.rawScore,
    max_score: t.maxScore,
    answered_count: t._count?.answers ?? null,
  };
}

// ===== Routes =====

testsRouter.post('/', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const body = StartBody.parse(req.body);
    const userId = req.user!.id;

    if (body.mode === 'daily') {
      // Daily mode reuses today's run if one already exists.
      const today = startOfUtcDay(new Date());
      const existing = await prisma.dailyCompletion.findUnique({
        where: { userId_date: { userId, date: today } },
        include: { user: false },
      });
      if (existing) {
        res.status(200).json({ daily_already_completed: true, test_id: existing.testId });
        return;
      }
      const ids = pickDailyTest(userId, isoDate(today));
      const questions = lookupQuestions(ids);
      const test = await prisma.test.create({
        data: {
          userId,
          mode: TestMode.DAILY,
          questionSet: { core: ids },
        },
      });
      res.status(201).json({
        test_id: test.id,
        mode: 'daily',
        questions: questions.map(stripQuestion),
      });
      return;
    }

    // Full mode
    const seed = `${userId}:${Date.now()}:${Math.random()}`;
    const picked = pickFullTest(seed);
    const questions = lookupQuestions(picked.allIds);
    const test = await prisma.test.create({
      data: {
        userId,
        mode: TestMode.FULL,
        questionSet: { core: picked.core, tiebreaker: picked.tiebreaker },
      },
    });
    const signature = signQuestionSet({
      testId: test.id,
      ids: picked.allIds,
      mode: 'full',
    });
    res.status(201).json({
      test_id: test.id,
      mode: 'full',
      signature,
      questions: questions.map(stripQuestion),
    });
  } catch (err) {
    next(err);
  }
});

testsRouter.post('/:id/answers', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const test = await loadOwnedTest(req, /* mustBeOpen */ true);
    const body = AnswerBatchBody.parse(req.body);

    // Map to records
    const data = body.answers.map((a) => {
      const q = QUESTIONS.find((x) => x.id === a.question_id);
      if (!q) throw new BadRequestError(`Unknown question: ${a.question_id}`);
      const allowed = allowedIdsForTest(test);
      if (!allowed.includes(a.question_id)) {
        throw new BadRequestError(`Question ${a.question_id} is not part of this test`);
      }
      return {
        testId: test.id,
        questionId: a.question_id,
        cat: q.cat,
        diff: q.diff,
        chosen: a.chosen,
        correct: a.chosen === q.answer,
        responseTimeMs: a.response_time_ms,
      };
    });

    // Upsert so retries are idempotent.
    await prisma.$transaction(
      data.map((d) =>
        prisma.answer.upsert({
          where: { testId_questionId: { testId: d.testId, questionId: d.questionId } },
          create: d,
          update: {
            chosen: d.chosen,
            correct: d.correct,
            responseTimeMs: d.responseTimeMs,
            answeredAt: new Date(),
          },
        }),
      ),
    );

    res.json({ saved: data.length });
  } catch (err) {
    next(err);
  }
});

testsRouter.post('/:id/finalize', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const test = await loadOwnedTest(req, /* mustBeOpen */ false);
    if (test.finishedAt) {
      // Already finalized — return the stored result.
      res.json(await buildFinalResponse(test));
      return;
    }

    if (test.mode === TestMode.FULL) {
      const body = FinalizeBody.parse(req.body);
      if (!body.signature) throw new BadRequestError('Missing signature');
      const set = test.questionSet as { core?: number[]; tiebreaker?: number[] };
      const allIds = [...(set.core ?? []), ...(set.tiebreaker ?? [])];
      const ok = verifyQuestionSet(
        { testId: test.id, ids: allIds, mode: 'full' },
        body.signature,
      );
      if (!ok) throw new BadRequestError('Invalid signature — possible tampering');
    }

    const answers = await prisma.answer.findMany({ where: { testId: test.id } });
    const set = test.questionSet as { core?: number[]; tiebreaker?: number[] };
    const allIds = [...(set.core ?? []), ...(set.tiebreaker ?? [])];
    const questions = lookupQuestions(allIds);

    const result = scoreTest(
      questions,
      answers.map((a) => ({
        question_id: a.questionId,
        chosen: a.chosen as 0 | 1 | 2 | 3,
        response_time_ms: a.responseTimeMs,
      })),
    );

    const finishedAt = new Date();
    const durationMs = Math.round((finishedAt.getTime() - test.startedAt.getTime()));

    await prisma.$transaction([
      prisma.test.update({
        where: { id: test.id },
        data: {
          finishedAt,
          durationMs,
          iq: result.iq,
          label: result.label,
          percentile: result.percentile,
          rawScore: result.raw_score,
          maxScore: result.max_score,
          categoryBreakdown: result.by_category as unknown as object,
        },
      }),
      ...(test.mode === TestMode.DAILY
        ? [
            prisma.dailyCompletion.create({
              data: {
                userId: test.userId,
                date: startOfUtcDay(test.startedAt),
                testId: test.id,
              },
            }),
          ]
        : []),
    ]);

    // Streak update is best-effort; we don't fail the test on it.
    const streak = await updateStreakOnTestCompletion(test.userId, finishedAt).catch(() => null);

    // Challenge resolution is also best-effort.
    if (test.mode === TestMode.CHALLENGE) {
      await maybeResolveChallenge(test.id).catch(() => undefined);
    }

    res.json({
      test_id: test.id,
      iq: result.iq,
      label: result.label,
      percentile: result.percentile,
      raw_score: result.raw_score,
      max_score: result.max_score,
      by_category: result.by_category,
      duration_ms: durationMs,
      streak: streak
        ? {
            current: streak.current,
            longest: streak.longest,
            updated: true,
          }
        : null,
    });
  } catch (err) {
    next(err);
  }
});

testsRouter.get('/:id', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const test = await loadOwnedTest(req, false);
    const answers = await prisma.answer.findMany({
      where: { testId: test.id },
      orderBy: { answeredAt: 'asc' },
    });
    const set = test.questionSet as { core?: number[]; tiebreaker?: number[] };
    const allIds = [...(set.core ?? []), ...(set.tiebreaker ?? [])];
    const questions = lookupQuestions(allIds);
    const byId = new Map(questions.map((q) => [q.id, q] as const));
    res.json({
      test: projectTestSummary(test),
      questions: questions.map((q) => ({
        id: q.id,
        cat: q.cat,
        diff: q.diff,
        q: q.q,
        options: q.options,
        explanation: q.explanation,
      })),
      answers: answers.map((a) => ({
        ...projectAnswer(a),
        correct_answer: byId.get(a.questionId)?.answer ?? null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// ===== Internal helpers =====

async function loadOwnedTest(req: AuthedRequest, mustBeOpen: boolean): Promise<Test> {
  const id = String(req.params.id);
  if (!id) throw new BadRequestError('Missing test id');
  const test = await prisma.test.findUnique({ where: { id } });
  if (!test) throw new NotFoundError('Test not found');
  if (test.userId !== req.user!.id) throw new ForbiddenError();
  if (mustBeOpen && test.finishedAt) {
    throw new BadRequestError('Test is already finalized');
  }
  return test;
}

function allowedIdsForTest(test: Test): number[] {
  const set = test.questionSet as { core?: number[]; tiebreaker?: number[] };
  return [...(set.core ?? []), ...(set.tiebreaker ?? [])];
}

async function buildFinalResponse(test: Test) {
  return {
    test_id: test.id,
    iq: test.iq,
    label: test.label,
    percentile: test.percentile,
    raw_score: test.rawScore,
    max_score: test.maxScore,
    by_category: test.categoryBreakdown,
    duration_ms: test.durationMs,
    already_finalized: true,
  };
}

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export { TEST_CONFIG };
