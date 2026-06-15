import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../lib/errors.js';
import { verifyJwt } from '../lib/jwt.js';
import { prisma } from '../db/client.js';

export interface AuthedRequest extends Request {
  user?: {
    id: string;
    email: string;
    displayName: string;
    avatarUrl: string | null;
  };
}

/**
 * Reads JWT from either the httpOnly cookie (preferred) or the Authorization
 * header (for API clients and tests). Attaches `req.user` on success.
 */
export async function requireAuth(
  req: AuthedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) throw new UnauthorizedError('Missing auth token');

    const payload = verifyJwt(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, displayName: true, avatarUrl: true },
    });
    if (!user) throw new UnauthorizedError('User no longer exists');

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof UnauthorizedError) return next(err);
    next(new UnauthorizedError('Invalid auth token'));
  }
}

/**
 * Like requireAuth, but doesn't 401 if no token is present.
 * Used to attach the user when available (for hybrid endpoints).
 */
export async function optionalAuth(
  req: AuthedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) return next();
    const payload = verifyJwt(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, displayName: true, avatarUrl: true },
    });
    if (user) req.user = user;
    next();
  } catch {
    // Silent: optional auth never errors.
    next();
  }
}

function extractToken(req: Request): string | null {
  const cookieToken = (req as Request & { cookies?: Record<string, string> }).cookies?.nb_token;
  if (cookieToken) return cookieToken;
  const auth = req.header('authorization');
  if (auth?.toLowerCase().startsWith('bearer ')) return auth.slice(7);
  return null;
}
