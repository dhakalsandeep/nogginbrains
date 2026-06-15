/**
 * Test setup. Loaded by vitest before any test file.
 *
 * Integration tests expect a Postgres database at DATABASE_URL. The runner
 * (pnpm test:integration) applies migrations first; this file just ensures
 * env is set, prisma is connected, and tables are truncated.
 */

import { afterAll, beforeAll } from 'vitest';
import { prisma } from '../src/db/client.js';

const REQUIRED_ENV = ['DATABASE_URL', 'JWT_SECRET', 'QUESTION_SIGNING_SECRET'];

export function ensureTestEnv(): void {
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL ??= 'postgresql://nogginbrains:nogginbrains@localhost:5432/nogginbrains_test';
  process.env.JWT_SECRET ??= 'integration-test-jwt-secret-32chars';
  process.env.QUESTION_SIGNING_SECRET ??= 'integration-test-signing-secret-32';
  process.env.WEB_ORIGIN ??= 'http://localhost:5173';
  for (const k of REQUIRED_ENV) {
    if (!process.env[k]) throw new Error(`Missing env var for tests: ${k}`);
  }
}

beforeAll(async () => {
  ensureTestEnv();
  await truncateAll();
});

afterAll(async () => {
  await prisma.$disconnect();
});

export async function truncateAll(): Promise<void> {
  // Order matters because of FKs.
  await prisma.answer.deleteMany();
  await prisma.test.deleteMany();
  await prisma.dailyCompletion.deleteMany();
  await prisma.streak.deleteMany();
  await prisma.challenge.deleteMany();
  await prisma.userIdentity.deleteMany();
  await prisma.user.deleteMany();
}
