/**
 * HMAC-SHA256 signing for question sets.
 *
 * When the server hands a client a list of question IDs, it signs them with
 * a timestamp and the run id. The client must echo the signature when
 * submitting answers, so the server can verify no one tampered with the
 * question set (e.g. dropped a hard question or duplicated an easy one).
 */

import { createHmac, timingSafeEqual } from 'node:crypto';
import { config } from './config.js';

export interface QuestionSetPayload {
  testId: string;
  ids: number[];
  // Mode is mixed into the signature so a daily set can't be replayed as a full set.
  mode: 'full' | 'daily' | 'challenge';
  // Optional challenge id, mixed in for the same reason.
  challengeId?: string;
}

function key(): Buffer {
  return Buffer.from(config.QUESTION_SIGNING_SECRET, 'utf8');
}

export function signQuestionSet(payload: QuestionSetPayload): string {
  const body = `${payload.testId}.${payload.mode}.${payload.challengeId ?? ''}.${payload.ids.join(',')}`;
  return createHmac('sha256', key()).update(body).digest('hex');
}

export function verifyQuestionSet(payload: QuestionSetPayload, signature: string): boolean {
  const expected = signQuestionSet(payload);
  if (expected.length !== signature.length) return false;
  return timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
}
