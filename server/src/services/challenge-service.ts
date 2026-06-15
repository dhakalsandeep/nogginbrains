/**
 * Challenges service: create, fetch for acceptance, accept, resolve.
 *
 * A challenge is just a frozen 15-question set with a 7-day expiry.
 * The recipient (must be a registered user; emails can come later) sees
 * it in their inbox. When they accept, a Test is created bound to the
 * challenge, and on finalize we mark the challenge resolved.
 */

import { ChallengeStatus, TestMode } from '@prisma/client';
import { prisma } from '../db/client.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../lib/errors.js';
import { pickChallengeSet } from './question-service.js';

const CHALLENGE_TTL_DAYS = 7;
const CHALLENGE_LEN = 15;

export async function createChallenge(
  fromUserId: string,
  toHandle: string,
  message: string | undefined,
): Promise<{ id: string; question_ids: number[]; expires_at: string }> {
  // Resolve recipient by display name (case-insensitive) or email.
  const handle = toHandle.trim();
  if (!handle) throw new ConflictError('Recipient is required');

  const recipient = await prisma.user.findFirst({
    where: {
      OR: [
        { email: handle.toLowerCase() },
        { displayName: { equals: handle, mode: 'insensitive' } },
      ],
    },
    select: { id: true, displayName: true, email: true },
  });
  if (!recipient) throw new NotFoundError('No user with that name or email');
  if (recipient.id === fromUserId) throw new ConflictError('You cannot challenge yourself');

  const challenge = await prisma.challenge.create({
    data: {
      fromUserId,
      toUserId: recipient.id,
      toHandle: recipient.displayName,
      message: message?.slice(0, 280) || null,
      questionSet: { core: [] as number[] },
      expiresAt: new Date(Date.now() + CHALLENGE_TTL_DAYS * 86_400_000),
    },
  });

  const ids = pickChallengeSet(challenge.id);
  await prisma.challenge.update({
    where: { id: challenge.id },
    data: { questionSet: { core: ids } },
  });

  return {
    id: challenge.id,
    question_ids: ids,
    expires_at: challenge.expiresAt.toISOString(),
  };
}

export async function listInbox(userId: string) {
  const rows = await prisma.challenge.findMany({
    where: {
      OR: [{ toUserId: userId }, { fromUserId: userId }],
      status: { in: [ChallengeStatus.PENDING, ChallengeStatus.ACCEPTED, ChallengeStatus.RESOLVED] },
    },
    orderBy: { createdAt: 'desc' },
    include: {
      fromUser: { select: { id: true, displayName: true, avatarUrl: true } },
      toUser: { select: { id: true, displayName: true, avatarUrl: true } },
    },
  });

  return rows.map((c) => {
    const fromScore = c.fromUserId === userId ? c.status : null;
    return {
      id: c.id,
      from: c.fromUser,
      to: c.toUser,
      to_handle: c.toHandle,
      message: c.message,
      status: c.status,
      created_at: c.createdAt.toISOString(),
      expires_at: c.expiresAt.toISOString(),
      accepted_at: c.acceptedAt?.toISOString() ?? null,
      resolved_at: c.resolvedAt?.toISOString() ?? null,
      winner_id: c.winnerId,
      direction: c.fromUserId === userId ? 'sent' : 'received',
    };
  });
}

/**
 * Get a challenge's question set and start a test bound to it.
 * The challenge must be addressed to the calling user and still pending.
 */
export async function acceptChallenge(userId: string, challengeId: string) {
  const c = await prisma.challenge.findUnique({ where: { id: challengeId } });
  if (!c) throw new NotFoundError('Challenge not found');
  if (c.toUserId !== userId) throw new ForbiddenError('This challenge is not for you');
  if (c.status === ChallengeStatus.RESOLVED) {
    throw new ConflictError('This challenge is already resolved');
  }
  if (c.expiresAt.getTime() < Date.now()) {
    await prisma.challenge.update({
      where: { id: c.id },
      data: { status: ChallengeStatus.EXPIRED },
    });
    throw new ConflictError('This challenge has expired');
  }

  const set = c.questionSet as { core?: number[] };
  const ids = set.core ?? [];
  if (ids.length !== CHALLENGE_LEN) {
    throw new ConflictError('Challenge is missing its question set');
  }

  const test = await prisma.$transaction(async (tx) => {
    const created = await tx.test.create({
      data: {
        userId,
        mode: TestMode.CHALLENGE,
        challengeId: c.id,
        questionSet: { core: ids },
      },
    });
    await tx.challenge.update({
      where: { id: c.id },
      data: { status: ChallengeStatus.ACCEPTED, acceptedAt: new Date() },
    });
    return created;
  });

  return { test_id: test.id, question_ids: ids };
}

/**
 * Called from the test finalize path. If the just-finalized test belongs
 * to a challenge, update the challenge accordingly.
 */
export async function maybeResolveChallenge(testId: string): Promise<void> {
  const t = await prisma.test.findUnique({
    where: { id: testId },
    include: { challenge: true },
  });
  if (!t || !t.challenge) return;

  const c = t.challenge;
  // Other side: the challenger also took a separate test bound to this challenge.
  const otherTests = await prisma.test.findMany({
    where: { challengeId: c.id, finishedAt: { not: null } },
  });
  if (otherTests.length < 2) return; // need both scores to resolve

  const challenger = otherTests.find((x) => x.userId === c.fromUserId);
  const acceptor = otherTests.find((x) => x.userId === c.toUserId);
  if (!challenger || !acceptor) return;

  let winnerId: string | null = null;
  const ciq = challenger.iq ?? 0;
  const aiq = acceptor.iq ?? 0;
  if (ciq > aiq) winnerId = c.fromUserId;
  else if (aiq > ciq) winnerId = c.toUserId;

  await prisma.challenge.update({
    where: { id: c.id },
    data: {
      status: ChallengeStatus.RESOLVED,
      resolvedAt: new Date(),
      winnerId,
    },
  });
}
