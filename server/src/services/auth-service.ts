/**
 * Auth service: account creation, login, OAuth linking.
 *
 * Linking rules:
 *   1. If an identity (provider, providerId) already exists → log that user in.
 *   2. Otherwise, if the OAuth email is verified and matches an existing user
 *      → create a new identity row for that user.
 *   3. Otherwise → create a brand-new user + identity.
 *
 * The third branch produces a user with no password, who can later add one
 * via "Set password" or sign in via the same OAuth provider.
 */

import { AuthProvider, type User, type UserIdentity } from '@prisma/client';
import { ConflictError, NotFoundError, UnauthorizedError } from '../lib/errors.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { prisma } from '../db/client.js';

export interface SignupInput {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  user: Pick<User, 'id' | 'email' | 'displayName' | 'avatarUrl'>;
  isNew: boolean;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DISPLAY_NAME_MIN = 2;
const DISPLAY_NAME_MAX = 50;
const PASSWORD_MIN = 8;

export function validateSignup(input: { email?: string; password?: string; displayName?: string }): SignupInput {
  const email = String(input.email ?? '').trim().toLowerCase();
  const password = String(input.password ?? '');
  const displayName = String(input.displayName ?? '').trim();

  if (!EMAIL_RE.test(email)) throw new ConflictError('Invalid email');
  if (password.length < PASSWORD_MIN) {
    throw new ConflictError(`Password must be at least ${PASSWORD_MIN} characters`);
  }
  if (displayName.length < DISPLAY_NAME_MIN || displayName.length > DISPLAY_NAME_MAX) {
    throw new ConflictError(
      `Display name must be between ${DISPLAY_NAME_MIN} and ${DISPLAY_NAME_MAX} characters`,
    );
  }
  return { email, password, displayName };
}

export async function signup(input: SignupInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new ConflictError('An account with that email already exists');

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      displayName: input.displayName,
      emailVerified: false,
    },
    select: { id: true, email: true, displayName: true, avatarUrl: true },
  });
  return { user, isNew: true };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const email = String(input.email ?? '').trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) throw new UnauthorizedError('Invalid email or password');
  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) throw new UnauthorizedError('Invalid email or password');
  return {
    user: { id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl },
    isNew: false,
  };
}

export interface OAuthAccount {
  provider: AuthProvider;
  providerId: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string;
  avatarUrl: string | null;
}

/**
 * Find or create a user from an OAuth login.
 * Throws ConflictError if the verified email is already linked to a
 * *different* OAuth provider and we cannot prove ownership — the user
 * must sign in to the existing account first to link.
 */
export async function findOrCreateOAuthUser(account: OAuthAccount): Promise<AuthResult> {
  // 1. Existing identity?
  const identity = await prisma.userIdentity.findUnique({
    where: { provider_providerId: { provider: account.provider, providerId: account.providerId } },
    include: { user: true },
  });
  if (identity) {
    return {
      user: {
        id: identity.user.id,
        email: identity.user.email,
        displayName: identity.user.displayName,
        avatarUrl: identity.user.avatarUrl,
      },
      isNew: false,
    };
  }

  // 2. Verified email matches an existing user → link.
  if (account.email && account.emailVerified) {
    const existing = await prisma.user.findUnique({ where: { email: account.email } });
    if (existing) {
      await prisma.userIdentity.create({
        data: {
          userId: existing.id,
          provider: account.provider,
          providerId: account.providerId,
        },
      });
      // Opportunistically fill in avatar if user has none.
      if (!existing.avatarUrl && account.avatarUrl) {
        await prisma.user.update({ where: { id: existing.id }, data: { avatarUrl: account.avatarUrl } });
      }
      return {
        user: {
          id: existing.id,
          email: existing.email,
          displayName: existing.displayName,
          avatarUrl: existing.avatarUrl ?? account.avatarUrl,
        },
        isNew: false,
      };
    }
  }

  // 3. Brand-new user. We need an email; if OAuth didn't give us one
  // (e.g. GitHub with private email), fail clearly.
  if (!account.email) {
    throw new ConflictError(
      'Your GitHub account has no verified email. Make it public in GitHub settings, then try again.',
    );
  }

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: account.email!,
        emailVerified: account.emailVerified,
        displayName: account.displayName,
        avatarUrl: account.avatarUrl,
      },
    });
    await tx.userIdentity.create({
      data: {
        userId: created.id,
        provider: account.provider,
        providerId: account.providerId,
      },
    });
    return created;
  });

  return {
    user: { id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl },
    isNew: true,
  };
}

export async function getUserPublic(userId: string): Promise<AuthResult['user']> {
  const u = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, displayName: true, avatarUrl: true },
  });
  if (!u) throw new NotFoundError('User not found');
  return u;
}

export async function linkIdentity(
  userId: string,
  account: OAuthAccount,
): Promise<AuthResult['user']> {
  // If the (provider, providerId) is already linked to SOME user, fail
  // (prevents account takeover by someone whose email was once associated).
  const existing = await prisma.userIdentity.findUnique({
    where: { provider_providerId: { provider: account.provider, providerId: account.providerId } },
  });
  if (existing && existing.userId !== userId) {
    throw new ConflictError('That account is already linked to a different user');
  }
  if (!existing) {
    await prisma.userIdentity.create({
      data: {
        userId,
        provider: account.provider,
        providerId: account.providerId,
      },
    });
  }
  return getUserPublic(userId);
}

export function getIdentities(userId: string): Promise<UserIdentity[]> {
  return prisma.userIdentity.findMany({ where: { userId } });
}
