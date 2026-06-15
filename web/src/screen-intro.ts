import { clear, el, go, showToast } from './render.js';
import { getState, setState } from './state.js';
import { Auth } from './api.js';

export function renderIntroScreen(root: HTMLElement): void {
  clear(root);
  const { user } = getState();
  const greeting = user
    ? `<h2 class="intro-greeting">Welcome back, ${escapeHtml(user.display_name)}</h2>`
    : '';

  root.append(
    el(`
    <section class="screen active">
      <div class="paper-bg"></div>
      <div class="bg-shapes">
        <div class="shape shape-1"></div>
        <div class="shape shape-2"></div>
        <div class="shape shape-3"></div>
        <div class="doodle d-1">★</div>
        <div class="doodle d-2">~</div>
        <div class="doodle d-3">✦</div>
        <div class="doodle d-4">?</div>
        <div class="doodle d-5">!</div>
      </div>
      <div class="content intro-content">
        <div class="mascot-row">
          <img src="/mascot-celebrate.png" alt="Nog the pink brain" class="mascot mascot-nog" />
          <img src="/mascot-thinking.png" alt="Brains the teal brain" class="mascot mascot-brains" />
        </div>
        <h1 class="title">NogginBrains</h1>
        <p class="tagline">Two little brains. One big test.</p>
        <p class="subtitle">A free brain-teaser from <strong>Nog</strong> and <strong>Brains</strong>.<br/>30 questions, ~15 min, zero judgment.</p>
        ${greeting}
        <div class="feature-grid">
          <div class="feature">
            <div class="feature-icon">⚡</div>
            <div class="feature-text">30 questions<br/>~15 min</div>
          </div>
          <div class="feature">
            <div class="feature-icon">🎯</div>
            <div class="feature-text">Adaptive<br/>tiebreakers</div>
          </div>
          <div class="feature">
            <div class="feature-icon">📈</div>
            <div class="feature-text">Track progress<br/>over time</div>
          </div>
        </div>
        <button id="start-btn" class="btn btn-primary">Let's Go <span class="arrow">→</span></button>
        ${
          user
            ? `<button id="dashboard-btn" class="btn btn-secondary">📊 My Dashboard</button>
               <button id="daily-btn" class="btn btn-secondary">🧠 Today's Brain</button>
               <button id="challenges-btn" class="btn btn-secondary">⚔️ Challenges</button>
               <button id="logout-btn" class="btn btn-ghost">Sign out</button>`
            : `<button id="login-btn" class="btn btn-secondary">Sign in / Sign up</button>`
        }
        <p class="disclaimer">For fun and curiosity only. Not a clinical assessment.</p>
      </div>
    </section>
  `),
  );

  root.querySelector('#start-btn')?.addEventListener('click', () => go('/test'));
  root.querySelector('#login-btn')?.addEventListener('click', () => go('/login'));
  root.querySelector('#dashboard-btn')?.addEventListener('click', () => go('/dashboard'));
  root.querySelector('#daily-btn')?.addEventListener('click', () => go('/daily'));
  root.querySelector('#challenges-btn')?.addEventListener('click', () => go('/challenges'));
  root.querySelector('#logout-btn')?.addEventListener('click', async () => {
    await Auth.logout().catch(() => undefined);
    setState({ user: null });
    showToast('Signed out');
    go('/');
  });
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
