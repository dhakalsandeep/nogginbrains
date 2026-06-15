/**
 * Tests for the HMAC question-set signing.
 */

import { describe, expect, it } from 'vitest';
import { signQuestionSet, verifyQuestionSet } from '../../src/lib/sign.js';

describe('sign/verify question sets', () => {
  it('round-trips a real payload', () => {
    const payload = { testId: 'abc', ids: [1, 2, 3, 4], mode: 'full' as const };
    const sig = signQuestionSet(payload);
    expect(verifyQuestionSet(payload, sig)).toBe(true);
  });

  it('rejects a tampered id list', () => {
    const payload = { testId: 'abc', ids: [1, 2, 3, 4], mode: 'full' as const };
    const sig = signQuestionSet(payload);
    expect(verifyQuestionSet({ ...payload, ids: [1, 2, 3, 5] }, sig)).toBe(false);
  });

  it('rejects when mode changes (replay protection)', () => {
    const payload = { testId: 'abc', ids: [1, 2, 3, 4], mode: 'full' as const };
    const sig = signQuestionSet(payload);
    expect(verifyQuestionSet({ ...payload, mode: 'daily' as const }, sig)).toBe(false);
  });

  it('rejects garbage signatures', () => {
    const payload = { testId: 'abc', ids: [1, 2, 3, 4], mode: 'full' as const };
    expect(verifyQuestionSet(payload, '00'.repeat(32))).toBe(false);
    expect(verifyQuestionSet(payload, 'not-a-hex-string-at-all')).toBe(false);
  });
});
