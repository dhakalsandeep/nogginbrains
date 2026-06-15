import { clear, el, go, showToast } from './render.js';
import { Auth, Daily, Tests, type DailyResponse } from './api.js';
import { setState } from './state.js';
import { startActiveTestForMode } from './screen-test.js';

export async function renderDailyScreen(root: HTMLElement): Promise<void> {
  clear(root);
  try {
    await Auth.me();
  } catch {
    showToast("Sign in to play today's brain");
    go('/login');
    return;
  }

  root.append(
    el(`
    <section class="screen active">
      <div class="paper-bg"></div>
      <div class="dashboard-header">
        <button id="back-btn" class="btn-icon">← Home</button>
        <h1>🧠 Today's Brain</h1>
      </div>
      <div id="daily-body" class="dashboard-body">
        <p class="loading-text">Loading…</p>
      </div>
    </section>
  `),
  );

  root.querySelector('#back-btn')?.addEventListener('click', () => go('/'));

  let state: DailyResponse;
  try {
    state = await Daily.get();
  } catch (err) {
    showToast((err as Error).message);
    return;
  }

  if (state.state === 'completed') {
    drawCompleted(root, state);
  } else {
    drawPending(root);
  }
}

function drawCompleted(root: HTMLElement, s: DailyResponse & { state: 'completed' }): void {
  const body = root.querySelector('#daily-body')!;
  body.innerHTML = `
    <div class="result-card">
      <h2 class="result-label">${escapeHtml(s.label ?? 'Done!')}</h2>
      <div class="iq-display">
        <div class="iq-number">${s.iq ?? '—'}</div>
        <div class="iq-label">today's score</div>
      </div>
      <p>Come back tomorrow for a new daily set.</p>
      <button id="back-home" class="btn btn-secondary">← Back to home</button>
    </div>
  `;
  body.querySelector('#back-home')?.addEventListener('click', () => go('/'));
}

function drawPending(root: HTMLElement): void {
  const body = root.querySelector('#daily-body')!;
  body.innerHTML = `
    <div class="result-card">
      <h3>Ready when you are</h3>
      <p>3 questions, one per category. Same set all day.</p>
      <button id="start-daily" class="btn btn-primary">Start daily →</button>
    </div>
  `;
  body.querySelector('#start-daily')?.addEventListener('click', async () => {
    try {
      const start = await Tests.start('daily');
      if (start.daily_already_completed) {
        showToast("You already finished today's brain!");
        void renderDailyScreen(root);
        return;
      }
      setState({
        activeTest: {
          testId: start.test_id,
          mode: 'daily',
          questions: start.questions,
          currentIdx: 0,
          answers: [],
          startedAt: Date.now(),
        },
      });
      startActiveTestForMode('daily', start.test_id, start.questions, undefined, root);
      go('/test');
    } catch (err) {
      showToast((err as Error).message);
    }
  });
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
