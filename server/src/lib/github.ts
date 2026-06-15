/**
 * GitHub OAuth helpers. Authorization-code flow.
 *
 * Docs: https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
 */

import { config } from './config.js';

const SCOPES = ['read:user', 'user:email'];

export interface GitHubProfile {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
}

export interface GitHubEmail {
  email: string;
  primary: boolean;
  verified: boolean;
  visibility: string | null;
}

export interface GitHubExchangeResult {
  accessToken: string;
  profile: GitHubProfile;
  emails: GitHubEmail[];
}

export function isGitHubConfigured(): boolean {
  return Boolean(config.GITHUB_CLIENT_ID && config.GITHUB_CLIENT_SECRET && config.GITHUB_CALLBACK_URL);
}

export function buildGitHubAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: config.GITHUB_CLIENT_ID,
    redirect_uri: config.GITHUB_CALLBACK_URL,
    scope: SCOPES.join(' '),
    state,
    allow_signup: 'true',
  });
  return `https://github.com/login/oauth/authorize?${params}`;
}

export async function exchangeGitHubCode(code: string): Promise<GitHubExchangeResult> {
  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({
      client_id: config.GITHUB_CLIENT_ID,
      client_secret: config.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: config.GITHUB_CALLBACK_URL,
    }),
  });
  if (!tokenRes.ok) throw new Error(`GitHub token exchange failed: ${tokenRes.status}`);
  const data = (await tokenRes.json()) as { access_token?: string; error?: string };
  if (!data.access_token) {
    throw new Error(`GitHub token exchange error: ${data.error ?? 'unknown'}`);
  }
  const accessToken = data.access_token;

  const headers = {
    authorization: `Bearer ${accessToken}`,
    accept: 'application/vnd.github+json',
  };

  const [profileRes, emailsRes] = await Promise.all([
    fetch('https://api.github.com/user', { headers }),
    fetch('https://api.github.com/user/emails', { headers }),
  ]);

  if (!profileRes.ok) throw new Error(`GitHub user fetch failed: ${profileRes.status}`);
  const profile = (await profileRes.json()) as GitHubProfile;

  const emails: GitHubEmail[] = emailsRes.ok ? ((await emailsRes.json()) as GitHubEmail[]) : [];

  return { accessToken, profile, emails };
}
