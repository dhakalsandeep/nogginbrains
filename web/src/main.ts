/**
 * Entry point. Sets up the hash router, fetches the current user, and
 * dispatches to the right screen module.
 * Hash routes:
 *   #/                 intro
 *   #/login            login (default mode = login)
 *   #/register         login (default mode = register)
 *   #/dashboard        dashboard
 *   #/test             active test
 *   #/results          results
 *   #/review/:id       test review
 *   #/daily            daily
 *   #/challenges       inbox
 *   #/challenge/:id    challenge detail
 *   #/privacy          legal: privacy policy
 *   #/terms            legal: terms of service
 *   #/disclaimer       legal: "for fun and curiosity only"
 */

import { Auth } from './api.js';
import { setState, subscribe } from './state.js';
import { renderIntroScreen } from './screen-intro.js';
import { renderLoginScreen } from './screen-login.js';
import { renderTestScreen } from './screen-test.js';
import { renderResultsScreen } from './screen-results.js';
import { renderReviewScreen } from './screen-review.js';
import { renderDashboardScreen } from './screen-dashboard.js';
import { renderDailyScreen } from './screen-daily.js';
import { renderChallengesScreen } from './screen-challenges.js';
import { renderChallengeDetailScreen } from './screen-challenge-detail.js';
import { renderLegalScreen } from './screen-legal.js';

const root = document.getElementById('app')!;
if (!root) throw new Error('No #app root');

async function bootstrap(): Promise<void> {
  // Best-effort: try to load the current user so we know if we're signed in.
  try {
    const { user } = await Auth.me();
    setState({ user });
  } catch {
    setState({ user: null });
  }
  route();
}

function route(): void {
  const hash = location.hash.replace(/^#/, '') || '/';
  const parts = hash.split('/').filter(Boolean);
  const top = parts[0] ?? '';
  const arg = parts[1];

  if (top === 'login') return renderLoginScreen(root, 'login');
  if (top === 'register') return renderLoginScreen(root, 'register');
  if (top === 'dashboard') return void renderDashboardScreen(root);
  if (top === 'test') return renderTestScreen(root);
  if (top === 'results') return renderResultsScreen(root);
  if (top === 'review' && arg) return void renderReviewScreen(root, arg);
  if (top === 'daily') return void renderDailyScreen(root);
  if (top === 'challenges') return void renderChallengesScreen(root);
  if (top === 'challenge' && arg) return void renderChallengeDetailScreen(root, arg);
  if (top === 'privacy') return renderLegalScreen(root, 'privacy');
  if (top === 'terms') return renderLegalScreen(root, 'terms');
  if (top === 'disclaimer') return renderLegalScreen(root, 'disclaimer');
  renderIntroScreen(root);
}

window.addEventListener('hashchange', route);
subscribe(() => {
  // Re-render on user change so screens show the right signed-in state.
  if (!location.hash || location.hash === '#' || location.hash === '#/') {
    route();
  }
});

void bootstrap();
