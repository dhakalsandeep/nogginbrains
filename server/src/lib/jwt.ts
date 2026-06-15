import jwt from 'jsonwebtoken';
import { config } from './config.js';

export interface JwtPayload {
  sub: string; // user id
  email: string;
  iat?: number;
  exp?: number;
}

export function signJwt(payload: { sub: string; email: string }): string {
  return jwt.sign(payload, config.JWT_SECRET, {
    expiresIn: config.JWT_TTL as jwt.SignOptions['expiresIn'],
  });
}

export function verifyJwt(token: string): JwtPayload {
  return jwt.verify(token, config.JWT_SECRET) as JwtPayload;
}

export function parseTtlSeconds(ttl: string): number {
  // Supports "30d", "12h", "60s", "60" (seconds).
  const m = /^(\d+)([smhd])?$/.exec(ttl.trim());
  if (!m) return 60 * 60 * 24 * 30;
  const n = Number(m[1]);
  const unit = m[2] ?? 's';
  const mul = { s: 1, m: 60, h: 3600, d: 86400 }[unit as 's' | 'm' | 'h' | 'd'] ?? 1;
  return n * mul;
}
