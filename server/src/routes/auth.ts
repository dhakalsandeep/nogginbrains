/**
 * Auth routes: register, login, logout, /me, OAuth start + callback.
 *
 * Cookie strategy: JWT in an httpOnly cookie. The cookie name is `nb_token`.
 * SameSite=Lax by default; Secure in production. The web client should
 * call /api/auth/me on load to know if it's signed in.
 */

import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import type { User } from '@prisma/client';
import { config, isProd } from '../lib/config.js';
import { BadRequestError, UnauthorizedError } from '../lib/errors.js';
import { parseTtlSeconds, signJwt } from '../lib/jwt.js';
import { exchangeGitHubCode, isGitHubConfigured } from '../lib/github.js';
import { exchangeGoogleCode, isGoogleConfigured } from '../lib/google.js';
import { consumeState, createState } from '../lib/oauth-state.js';
import { type AuthedRequest, requireAuth } from '../middleware/auth.js';
import {
  findOrCreateOAuthUser,
  login as loginSvc,
  signup as signupSvc,
  validateSignup,
} from '../services/auth-service.js';

export const authRouter: Router = Router();

// ===== Cookie helpers =====

const COOKIE_NAME = 'nb_token';
const COOKIE_MAX_AGE_MS = parseTtlSeconds(config.JWT_TTL) * 1000;

function setAuthCookie(res: Response, token: string): void {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: config.COOKIE_SAMESITE,
    domain: config.COOKIE_DOMAIN,
    path: '/',
    maxAge: COOKIE_MAX_AGE_MS,
  });
}

function clearAuthCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: config.COOKIE_SAMESITE,
    domain: config.COOKIE_DOMAIN,
    path: '/',
  });
}

function publicUser(u: Pick<User, 'id' | 'email' | 'displayName' | 'avatarUrl'>) {
  return {
    id: u.id,
    email: u.email,
    display_name: u.displayName,
    avatar_url: u.avatarUrl,
  };
}

function redirectWithCookie(
  res: Response,
  token: string,
  webPath: string,
  params: Record<string, string> = {},
): void {
  setAuthCookie(res, token);
  const url = new URL(webPath, config.WEB_ORIGIN);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  res.redirect(url.toString());
}

function pickIntent(req: Request): 'login' | 'register' {
  return req.query.intent === 'register' ? 'register' : 'login';
}

function buildGoogleAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: config.GOOGLE_CLIENT_ID,
    redirect_uri: config.GOOGLE_CALLBACK_URL,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    access_type: 'online',
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

function buildGitHubAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: config.GITHUB_CLIENT_ID,
    redirect_uri: config.GITHUB_CALLBACK_URL,
    scope: 'read:user user:email',
    state,
    allow_signup: 'true',
  });
  return `https://github.com/login/oauth/authorize?${params}`;
}

// ===== Routes =====

authRouter.get('/me', requireAuth, (req: AuthedRequest, res: Response) => {
  res.json({ user: publicUser(req.user!) });
});

authRouter.post('/register', async (req, res, next) => {
  try {
    const body = z
      .object({
        email: z.string().email(),
        password: z.string().min(8).max(200),
        display_name: z.string().trim().min(2).max(50),
      })
      .parse(req.body);

    const input = validateSignup({
      email: body.email,
      password: body.password,
      displayName: body.display_name,
    });
    const { user } = await signupSvc(input);
    const token = signJwt({ sub: user.id, email: user.email });
    setAuthCookie(res, token);
    res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const body = z
      .object({
        email: z.string().email(),
        password: z.string().min(1).max(200),
      })
      .parse(req.body);
    const { user } = await loginSvc(body);
    const token = signJwt({ sub: user.id, email: user.email });
    setAuthCookie(res, token);
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

// ===== Google OAuth =====

authRouter.get('/google', (req: Request, res, next) => {
  try {
    if (!isGoogleConfigured()) throw new BadRequestError('Google OAuth is not configured');
    const intent = pickIntent(req);
    const state = createState({ redirectAfter: '/dashboard', intent });
    res.redirect(buildGoogleAuthUrl(state));
  } catch (err) {
    next(err);
  }
});

authRouter.get('/google/callback', async (req, res, next) => {
  try {
    const code = String(req.query.code ?? '');
    const stateTok = String(req.query.state ?? '');
    if (!code) throw new BadRequestError('Missing code');
    const state = consumeState(stateTok);
    if (!state) throw new UnauthorizedError('Invalid or expired state');

    const profile = await exchangeGoogleCode(code);
    if (!profile.email) throw new BadRequestError('Google did not return an email');

    const { user, isNew } = await findOrCreateOAuthUser({
      provider: 'GOOGLE' as const,
      providerId: profile.sub,
      email: profile.email,
      emailVerified: profile.email_verified,
      displayName: profile.name ?? profile.email.split('@')[0] ?? 'Brain',
      avatarUrl: profile.picture ?? null,
    });
    const token = signJwt({ sub: user.id, email: user.email });
    const path = state.redirectAfter === '/dashboard' && isNew ? '/welcome' : state.redirectAfter;
    redirectWithCookie(res, token, path, isNew ? { welcome: '1' } : {});
  } catch (err) {
    next(err);
  }
});

// ===== GitHub OAuth =====

authRouter.get('/github', (req, res, next) => {
  try {
    if (!isGitHubConfigured()) throw new BadRequestError('GitHub OAuth is not configured');
    const intent = pickIntent(req);
    const state = createState({ redirectAfter: '/dashboard', intent });
    res.redirect(buildGitHubAuthUrl(state));
  } catch (err) {
    next(err);
  }
});

authRouter.get('/github/callback', async (req, res, next) => {
  try {
    const code = String(req.query.code ?? '');
    const stateTok = String(req.query.state ?? '');
    if (!code) throw new BadRequestError('Missing code');
    const state = consumeState(stateTok);
    if (!state) throw new UnauthorizedError('Invalid or expired state');

    const { profile, emails } = await exchangeGitHubCode(code);
    const primaryVerified = emails.find((e) => e.primary && e.verified);
    const fallbackVerified = emails.find((e) => e.verified);
    const email = profile.email ?? primaryVerified?.email ?? fallbackVerified?.email ?? null;
    const emailVerified = Boolean(primaryVerified ?? fallbackVerified);
    const displayName = profile.name ?? profile.login;

    const { user, isNew } = await findOrCreateOAuthUser({
      provider: 'GITHUB' as const,
      providerId: String(profile.id),
      email,
      emailVerified,
      displayName,
      avatarUrl: profile.avatar_url,
    });
    const token = signJwt({ sub: user.id, email: user.email });
    const path = state.redirectAfter === '/dashboard' && isNew ? '/welcome' : state.redirectAfter;
    redirectWithCookie(res, token, path, isNew ? { welcome: '1' } : {});
  } catch (err) {
    next(err);
  }
});
