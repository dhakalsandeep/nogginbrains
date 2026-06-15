/**
 * Express app factory. Used by index.ts (real server) and by tests.
 */

import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config, isProd, isTest } from './lib/config.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { authRouter } from './routes/auth.js';
import { testsRouter } from './routes/tests.js';
import { historyRouter } from './routes/history.js';
import { timelineRouter } from './routes/timeline.js';
import { streakRouter } from './routes/streaks.js';
import { dailyRouter } from './routes/daily.js';
import { challengesRouter } from './routes/challenges.js';

export function buildApp(): Express {
  const app = express();
  app.disable('x-powered-by');

  // Security headers. Allow inline styles/scripts since the web client is
  // a single self-hosted page; CSP is enforced via the static host in prod.
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // CORS: allow the configured web origin with credentials (cookies).
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true); // curl, same-origin
        if (origin === config.WEB_ORIGIN) return cb(null, true);
        return cb(new Error('CORS: origin not allowed'));
      },
      credentials: true,
    }),
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '64kb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, env: config.NODE_ENV, version: '2.0.0' });
  });

  // Rate limit on auth to slow brute force. Skip in tests.
  if (!isTest) {
    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 30,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: { code: 'rate_limited', message: 'Too many requests' } },
    });
    app.use('/api/auth/login', authLimiter);
    app.use('/api/auth/register', authLimiter);
  }

  // Routes
  app.use('/api/auth', authRouter);
  app.use('/api/tests', testsRouter);
  app.use('/api/history', historyRouter);
  app.use('/api/timeline', timelineRouter);
  app.use('/api/streak', streakRouter);
  app.use('/api/daily', dailyRouter);
  app.use('/api/challenges', challengesRouter);

  app.use(notFoundHandler);
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    void req;
    void next;
    errorHandler(err, req, res, next);
  });

  return app;
}
