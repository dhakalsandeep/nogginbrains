/**
 * End-to-end integration: register → login → run a test → finalize → check
 * history and timeline.
 *
 * Requires a Postgres database reachable at DATABASE_URL. The setup file
 * runs migrations and truncates between tests.
 */

import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { buildApp } from '../../src/app.js';
import { truncateAll } from '../setup.js';

const app = buildApp();

async function registerAndLogin(email: string, displayName: string): Promise<string> {
  await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'sup3rsecret!', display_name: displayName })
    .expect(201);
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'sup3rsecret!' })
    .expect(200);
  return res.headers['set-cookie']![0]!.split(';')[0]!;
}

async function runFullTest(cookie: string): Promise<{ testId: string; iq: number }> {
  const start = await request(app)
    .post('/api/tests')
    .set('Cookie', cookie)
    .send({ mode: 'full' })
    .expect(201);
  const { test_id, questions, signature } = start.body as {
    test_id: string;
    questions: Array<{ id: number; options: string[] }>;
    signature: string;
  };
  // Answer everything with the first option (usually wrong, but score is computed honestly).
  const answers = questions.map((q, i) => ({
    question_id: q.id,
    chosen: ((i + 0) % 4) as 0 | 1 | 2 | 3,
    response_time_ms: 1500,
  }));
  await request(app)
    .post(`/api/tests/${test_id}/answers`)
    .set('Cookie', cookie)
    .send({ answers })
    .expect(200);
  const fin = await request(app)
    .post(`/api/tests/${test_id}/finalize`)
    .set('Cookie', cookie)
    .send({ signature })
    .expect(200);
  return { testId: test_id, iq: fin.body.iq as number };
}

describe('auth flow', () => {
  it('rejects bad password', async () => {
    await truncateAll();
    await request(app)
      .post('/api/auth/register')
      .send({ email: 'a@b.co', password: 'sup3rsecret!', display_name: 'A B' })
      .expect(201);
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@b.co', password: 'wrong' })
      .expect(401);
  });

  it('rejects invalid email format', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ email: 'notanemail', password: 'sup3rsecret!', display_name: 'A B' })
      .expect(400);
  });

  it('requires auth for /me', async () => {
    await request(app).get('/api/auth/me').expect(401);
  });

  it('returns user when authenticated', async () => {
    const cookie = await registerAndLogin('me@test.co', 'Me');
    const res = await request(app).get('/api/auth/me').set('Cookie', cookie).expect(200);
    expect(res.body.user.email).toBe('me@test.co');
  });
});

describe('test flow', () => {
  it('runs a full test, persists, and shows in history + timeline', async () => {
    await truncateAll();
    const cookie = await registerAndLogin('runner@test.co', 'Runner');
    const { testId, iq } = await runFullTest(cookie);
    expect(iq).toBeGreaterThanOrEqual(70);
    expect(iq).toBeLessThanOrEqual(145);

    const hist = await request(app)
      .get('/api/history?limit=10')
      .set('Cookie', cookie)
      .expect(200);
    expect(hist.body.items.length).toBe(1);
    expect(hist.body.items[0].id).toBe(testId);
    expect(hist.body.items[0].iq).toBe(iq);

    const detail = await request(app)
      .get(`/api/history/${testId}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(detail.body.questions.length).toBe(33); // 30 core + 3 tiebreakers
    const timeline = await request(app)
      .get('/api/timeline')
      .set('Cookie', cookie)
      .expect(200);
    expect(timeline.body.totals.tests).toBe(1);
    expect(timeline.body.iq_over_time.length).toBe(1);
  });

  it('rejects finalize with a tampered signature', async () => {
    await truncateAll();
    const cookie = await registerAndLogin('evil@test.co', 'Evil');
    const start = await request(app)
      .post('/api/tests')
      .set('Cookie', cookie)
      .send({ mode: 'full' })
      .expect(201);
    await request(app)
      .post(`/api/tests/${start.body.test_id}/answers`)
      .set('Cookie', cookie)
      .send({
        answers: start.body.questions.map((q: { id: number }) => ({
          question_id: q.id,
          chosen: 0,
          response_time_ms: 1000,
        })),
      })
      .expect(200);
    await request(app)
      .post(`/api/tests/${start.body.test_id}/finalize`)
      .set('Cookie', cookie)
      .send({ signature: 'a'.repeat(64) })
      .expect(400);
  });

  it('blocks other users from reading your test', async () => {
    await truncateAll();
    const cookieA = await registerAndLogin('a@x.co', 'Alice');
    const cookieB = await registerAndLogin('b@x.co', 'Bob');
    const { testId } = await runFullTest(cookieA);
    await request(app)
      .get(`/api/history/${testId}`)
      .set('Cookie', cookieB)
      .expect(403);
  });
});

describe('daily flow', () => {
  it('returns the same 3 questions for the same user on the same day', async () => {
    await truncateAll();
    const cookie = await registerAndLogin('daily@test.co', 'Daily');
    const a = await request(app).get('/api/daily').set('Cookie', cookie).expect(200);
    const b = await request(app).get('/api/daily').set('Cookie', cookie).expect(200);
    expect(a.body.state).toBe('pending');
    expect(b.body.state).toBe('pending');
    expect((a.body.questions as Array<{ id: number }>).map((q) => q.id)).toEqual(
      (b.body.questions as Array<{ id: number }>).map((q) => q.id),
    );
  });

  it('records a daily completion and prevents re-doing the same day', async () => {
    await truncateAll();
    const cookie = await registerAndLogin('daily2@test.co', 'Daily2');
    const start = await request(app)
      .post('/api/tests')
      .set('Cookie', cookie)
      .send({ mode: 'daily' })
      .expect(201);
    await request(app)
      .post(`/api/tests/${start.body.test_id}/answers`)
      .set('Cookie', cookie)
      .send({
        answers: start.body.questions.map((q: { id: number }) => ({
          question_id: q.id,
          chosen: 0,
          response_time_ms: 1000,
        })),
      })
      .expect(200);
    await request(app)
      .post(`/api/tests/${start.body.test_id}/finalize`)
      .set('Cookie', cookie)
      .send({})
      .expect(200);
    const after = await request(app).get('/api/daily').set('Cookie', cookie).expect(200);
    expect(after.body.state).toBe('completed');
  });
});

describe('streak', () => {
  it('starts at 1 after the first test', async () => {
    await truncateAll();
    const cookie = await registerAndLogin('streak@test.co', 'Streak');
    await runFullTest(cookie);
    const s = await request(app).get('/api/streak').set('Cookie', cookie).expect(200);
    expect(s.body.streak.current).toBe(1);
    expect(s.body.streak.longest).toBe(1);
    expect(s.body.calendar.length).toBe(365);
  });
});

describe('challenges', () => {
  it('creates and accepts a challenge', async () => {
    await truncateAll();
    const cookieA = await registerAndLogin('chA@test.co', 'Challenger');
    const cookieB = await registerAndLogin('chB@test.co', 'Acceptor');

    const created = await request(app)
      .post('/api/challenges')
      .set('Cookie', cookieA)
      .send({ to: 'Acceptor', message: 'bring it' })
      .expect(201);
    expect(created.body.question_ids.length).toBe(15);

    const inboxB = await request(app)
      .get('/api/challenges')
      .set('Cookie', cookieB)
      .expect(200);
    expect(inboxB.body.items.length).toBe(1);
    expect(inboxB.body.items[0].direction).toBe('received');
    expect(inboxB.body.items[0].status).toBe('PENDING');

    const accept = await request(app)
      .post(`/api/challenges/${created.body.id}/accept`)
      .set('Cookie', cookieB)
      .expect(200);
    expect(accept.body.questions.length).toBe(15);

    await request(app)
      .post(`/api/tests/${accept.body.test_id}/answers`)
      .set('Cookie', cookieB)
      .send({
        answers: accept.body.questions.map((q: { id: number }) => ({
          question_id: q.id,
          chosen: 0,
          response_time_ms: 1000,
        })),
      })
      .expect(200);
    await request(app)
      .post(`/api/tests/${accept.body.test_id}/finalize`)
      .set('Cookie', cookieB)
      .send({})
      .expect(200);
  });
});
