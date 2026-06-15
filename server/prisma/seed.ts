/**
 * Seed: create a demo user with a handful of test runs across the past
 * 30 days. Useful for development and for the dashboard timeline view.
 *
 * Run with: pnpm db:seed
 */

import { PrismaClient, TestMode } from '@prisma/client';
import { QUESTIONS, scoreTest, pickDailyTest, pickFullTest } from '@nogginbrains/shared';
import { hashPassword } from '../src/lib/password.js';
import { signQuestionSet } from '../src/lib/sign.js';

const prisma = new PrismaClient();

async function main() {
  const email = 'demo@nogginbrains.test';
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log('Demo user already exists, deleting and reseeding.');
    await prisma.user.delete({ where: { id: existing.id } });
  }

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword('demo1234!'),
      displayName: 'Demo Brain',
      emailVerified: true,
    },
  });
  console.log('Created demo user:', user.email, '(password: demo1234!)');

  // 10 full tests spread over the last 14 days
  for (let i = 0; i < 10; i++) {
    const finishedAt = new Date(Date.now() - i * 36 * 60 * 60 * 1000);
    const seed = `seed-${user.id}-${finishedAt.getTime()}`;
    const picked = pickFullTest(seed);
    const questions = picked.allIds.map((id) => QUESTIONS.find((q) => q.id === id)!);
    // Answer 50-80% correctly, biasing toward easy/medium.
    const answers = questions.map((q) => {
      const r = Math.random();
      const correct = q.diff === 1 ? r < 0.85 : q.diff === 2 ? r < 0.7 : r < 0.5;
      return {
        question_id: q.id,
        chosen: (correct ? q.answer : ((q.answer + 1) % 4)) as 0 | 1 | 2 | 3,
        response_time_ms: 1500 + q.diff * 1000,
      };
    });
    const result = scoreTest(questions, answers);

    const test = await prisma.test.create({
      data: {
        userId: user.id,
        mode: TestMode.FULL,
        startedAt: new Date(finishedAt.getTime() - 14 * 60 * 1000),
        finishedAt,
        durationMs: 14 * 60 * 1000,
        iq: result.iq,
        label: result.label,
        percentile: result.percentile,
        rawScore: result.raw_score,
        maxScore: result.max_score,
        categoryBreakdown: result.by_category as unknown as object,
        questionSet: { core: picked.core, tiebreaker: picked.tiebreaker },
      },
    });
    // Persist a signature so the route can verify (not strictly needed for seeded data).
    const _sig = signQuestionSet({ testId: test.id, ids: picked.allIds, mode: 'full' });
    void _sig;

    await prisma.answer.createMany({
      data: answers.map((a, idx) => {
        const q = questions[idx]!;
        return {
          testId: test.id,
          questionId: a.question_id,
          cat: q.cat,
          diff: q.diff,
          chosen: a.chosen,
          correct: a.chosen === q.answer,
          responseTimeMs: a.response_time_ms,
        };
      }),
    });
  }

  // 5 daily tests
  for (let i = 0; i < 5; i++) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - i);
    const dateIso = date.toISOString().slice(0, 10);
    const ids = pickDailyTest(user.id, dateIso);
    const questions = ids.map((id) => QUESTIONS.find((q) => q.id === id)!);
    const answers = questions.map((q) => {
      const correct = Math.random() < 0.7;
      return {
        question_id: q.id,
        chosen: (correct ? q.answer : 0) as 0 | 1 | 2 | 3,
        response_time_ms: 2000,
      };
    });
    const result = scoreTest(questions, answers);
    const finishedAt = new Date(date.getTime() + 12 * 60 * 60 * 1000);
    const test = await prisma.test.create({
      data: {
        userId: user.id,
        mode: TestMode.DAILY,
        startedAt: date,
        finishedAt,
        durationMs: 4 * 60 * 1000,
        iq: result.iq,
        label: result.label,
        percentile: result.percentile,
        rawScore: result.raw_score,
        maxScore: result.max_score,
        categoryBreakdown: result.by_category as unknown as object,
        questionSet: { core: ids },
      },
    });
    await prisma.dailyCompletion.create({
      data: { userId: user.id, date, testId: test.id },
    });
    await prisma.answer.createMany({
      data: answers.map((a, idx) => {
        const q = questions[idx]!;
        return {
          testId: test.id,
          questionId: a.question_id,
          cat: q.cat,
          diff: q.diff,
          chosen: a.chosen,
          correct: a.chosen === q.answer,
          responseTimeMs: a.response_time_ms,
        };
      }),
    });
  }

  // Build the streak from the test dates.
  const finishedDates = await prisma.test.findMany({
    where: { userId: user.id, finishedAt: { not: null } },
    select: { finishedAt: true },
    orderBy: { finishedAt: 'desc' },
  });
  const uniqueDates = Array.from(
    new Set(finishedDates.map((t) => t.finishedAt!.toISOString().slice(0, 10))),
  );
  if (uniqueDates.length) {
    let current = 0;
    let prev: Date | null = null;
    for (const dStr of uniqueDates) {
      const d = new Date(dStr + 'T00:00:00Z');
      if (!prev) {
        current = 1;
      } else {
        const diff = (prev.getTime() - d.getTime()) / 86_400_000;
        if (diff === 1) current += 1;
        else if (diff > 1) current = 1;
        // diff === 0 means same day; keep current.
      }
      prev = d;
    }
    await prisma.streak.create({
      data: {
        userId: user.id,
        current,
        longest: current,
        lastTestDate: new Date(uniqueDates[0]! + 'T00:00:00Z'),
        freezeTokens: 1,
      },
    });
  }

  console.log('Seeded 10 full tests, 5 daily tests, 1 demo user.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
