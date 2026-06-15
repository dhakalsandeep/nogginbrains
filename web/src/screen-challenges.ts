import { clear, el, go, showToast } from './render.js';
import { Auth, Challenges, type Challenge } from './api.js';
import { setState } from './state.js';
import { startActiveTestForMode } from './screen-test.js';

export async function renderChallengesScreen(root: HTMLElement): Promise<void> {
  clear(root);
  try {
    await Auth.me();
  } catch {
    showToast('Sign in to challenge friends');
    go('/login');
    return;
  }

  root.append(
    el(`
    <section class="screen active">
      <div class="paper-bg"></div>
      <div class="dashboard-header">
        <button id="back-btn" class="btn-icon">← Home</button>
        <h1>⚔️ Challenges</h1>
      </div>
      <div id="chal-body" class="dashboard-body">
        <p class="loading-text">Loading…</p>
      </div>
    </section>
  `),
  );

  root.querySelector('#back-btn')?.addEventListener('click', () => go('/'));

  try {
    const { items } = await Challenges.list();
    draw(root, items);
  } catch (err) {
    showToast((err as Error).message);
  }
}

function draw(root: HTMLElement, items: Challenge[]): void {
  const body = root.querySelector('#chal-body')!;
  const pendingReceived = items.filter((c) => c.direction === 'received' && c.status === 'PENDING');
  const others = items.filter((c) => !(c.direction === 'received' && c.status === 'PENDING'));

  body.innerHTML = `
    <div class="result-card">
      <h3>📨 Challenge a friend</h3>
      <p>15 questions, same set for both of you. Highest IQ wins.</p>
      <form id="create-form" class="auth-form">
        <label>
          <span>Friend's display name or email</span>
          <input name="to" required maxlength="80" placeholder="Alice" />
        </label>
        <label>
          <span>Message (optional)</span>
          <input name="message" maxlength="280" placeholder="Bring it." />
        </label>
        <button type="submit" class="btn btn-primary">Send challenge</button>
      </form>
    </div>

    ${
      pendingReceived.length
        ? `<div class="result-card">
            <h3>🔥 Awaiting your response</h3>
            <div class="challenge-list">${pendingReceived.map(renderPending).join('')}</div>
          </div>`
        : ''
    }

    ${
      others.length
        ? `<div class="result-card">
            <h3>📜 History</h3>
            <div class="challenge-list">${others.map(renderHistory).join('')}</div>
          </div>`
        : `<p class="empty">No challenges yet. Send one above!</p>`
    }
  `;

  body.querySelector('#create-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    try {
      const r = await Challenges.create(
        String(data.get('to') ?? ''),
        String(data.get('message') ?? '') || undefined,
      );
      showToast(`Challenge sent (${r.question_ids.length} questions)`);
      void renderChallengesScreen(root);
    } catch (err) {
      showToast((err as Error).message);
    }
  });

  body.querySelectorAll<HTMLButtonElement>('[data-accept]').forEach((b) => {
    b.addEventListener('click', () => void acceptChallenge(root, b.dataset.accept!));
  });
}

function renderPending(c: Challenge): string {
  const expires = new Date(c.expires_at);
  const days = Math.max(0, Math.ceil((expires.getTime() - Date.now()) / 86_400_000));
  return `
    <div class="challenge-item">
      <div class="challenge-row">
        <div class="challenge-emoji">⚔️</div>
        <div class="challenge-info">
          <div class="challenge-title">From ${escapeHtml(c.from.displayName)}</div>
          <div class="challenge-subtitle">${c.message ? escapeHtml(c.message) : 'No message'} · expires in ${days}d</div>
        </div>
        <button class="btn btn-primary" data-accept="${c.id}">Accept</button>
      </div>
    </div>
  `;
}

function renderHistory(c: Challenge): string {
  const opponent = c.direction === 'sent' ? c.to?.displayName ?? c.to_handle : c.from.displayName;
  const statusLabel =
    c.status === 'RESOLVED'
      ? c.winner_id
        ? `🏆 ${escapeHtml(opponent)} won`
        : '🤝 Tie'
      : c.status === 'ACCEPTED'
        ? 'Accepted, awaiting scores'
        : c.status === 'EXPIRED'
          ? 'Expired'
          : c.status === 'CANCELLED'
            ? 'Cancelled'
            : 'Pending';
  return `
    <a class="history-item" href="#/challenge/${c.id}">
      <div class="history-iq">${c.direction === 'sent' ? '→' : '←'}</div>
      <div class="history-info">
        <div class="history-label">${escapeHtml(opponent)}</div>
        <div class="history-meta">${statusLabel} · ${new Date(c.created_at).toLocaleDateString()}</div>
      </div>
      <div class="history-arrow">→</div>
  `;
}

async function acceptChallenge(root: HTMLElement, id: string): Promise<void> {
  try {
    const r = await Challenges.accept(id);
    setState({
      activeTest: {
        testId: r.test_id,
        mode: 'challenge',
        questions: r.questions,
        currentIdx: 0,
        answers: [],
        startedAt: Date.now(),
      },
    });
    startActiveTestForMode('challenge', r.test_id, r.questions, undefined, root);
    go('/test');
  } catch (err) {
    showToast((err as Error).message);
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
