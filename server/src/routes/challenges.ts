/**
 * Challenge routes: create, list inbox, accept, get questions for an
 * accepted test. The actual scoring + resolution happens in /api/tests/:id/finalize.
 */

import { Router, type Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db/client.js';
import { BadRequestError, NotFoundError } from '../lib/errors.js';
import { type AuthedRequest, requireAuth } from '../middleware/auth.js';
import { acceptChallenge, createChallenge, listInbox } from '../services/challenge-service.js';
import { QUESTIONS, type PublicQuestion } from '@nogginbrains/shared';

export const challengesRouter: Router = Router();

const CreateBody = z.object({
  to: z.string().trim().min(1).max(80),
  message: z.string().trim().max(280).optional(),
});

challengesRouter.post('/', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const body = CreateBody.parse(req.body);
    const result = await createChallenge(req.user!.id, body.to, body.message);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

challengesRouter.get('/', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const items = await listInbox(req.user!.id);
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

/**
 * Accept a challenge: returns the question set so the client can run the test.
 * The server has already created a Test row bound to this challenge.
 */
challengesRouter.post('/:id/accept', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const id = String(req.params.id);
    if (!id) throw new BadRequestError('Missing challenge id');
    const { test_id, question_ids } = await acceptChallenge(req.user!.id, id);

    const byId = new Map(QUESTIONS.map((q) => [q.id, q] as const));
    const questions: PublicQuestion[] = question_ids.map((qid) => {
      const q = byId.get(qid)!;
      return { id: q.id, cat: q.cat, diff: q.diff, q: q.q, options: q.options };
    });
    res.json({ test_id, questions });
  } catch (err) {
    next(err);
  }
});

/** Fetch a single challenge's full state — used for the result comparison screen. */
challengesRouter.get('/:id', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const id = String(req.params.id);
    const c = await prisma.challenge.findUnique({
      where: { id },
      include: {
        fromUser: { select: { id: true, displayName: true, avatarUrl: true } },
        toUser: { select: { id: true, displayName: true, avatarUrl: true } },
        tests: { where: { finishedAt: { not: null } }, select: { userId: true, iq: true, finishedAt: true, id: true } },
      },
    });
    if (!c) throw new NotFoundError('Challenge not found');
    if (c.fromUserId !== req.user!.id && c.toUserId !== req.user!.id) {
      // Don't leak whether a challenge exists to a non-participant.
      throw new NotFoundError('Challenge not found');
    }
    res.json({
      id: c.id,
      from: c.fromUser,
      to: c.toUser,
      message: c.message,
      status: c.status,
      created_at: c.createdAt.toISOString(),
      expires_at: c.expiresAt.toISOString(),
      accepted_at: c.acceptedAt?.toISOString() ?? null,
      resolved_at: c.resolvedAt?.toISOString() ?? null,
      winner_id: c.winnerId,
      scores: c.tests.map((t) => ({
        test_id: t.id,
        user_id: t.userId,
        iq: t.iq,
        finished_at: t.finishedAt!.toISOString(),
      })),
    });
  } catch (err) {
    next(err);
  }
});
