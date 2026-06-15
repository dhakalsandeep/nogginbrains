import { clear, el, go, showToast } from './render.js';
import { Auth, Challenges } from './api.js';

export async function renderChallengeDetailScreen(root: HTMLElement, id: string): Promise<void> {
  clear(root);
  root.append(
    el(`
    <section class="screen active">
      <div class="paper-bg"></div>
      <div class="review-header">
        <button id="back-btn" class="btn-icon">← Back</button>
        <h2>⚔️ Challenge</h2>
      </div>
      <div id="chal-body" class="dashboard-body">
        <p class="loading-text">Loading…</p>
      </div>
    </section>
  `),
  );

  root.querySelector('#back-btn')?.addEventListener('click', () => go('/challenges'));

  try {
    const c = await Challenges.detail(id);
    const me = await Auth.me().catch(() => null);
    const myId = me?.user.id;
    const myScore = c.scores.find((s) => s.user_id === myId);
    const theirScore = c.scores.find((s) => s.user_id !== myId);
    const opponent = myId === c.from.id ? c.to : c.from;
    const opponentName = opponent?.displayName ?? 'Opponent';
    const body = root.querySelector('#chal-body')!;
    body.innerHTML = `
      <div class="result-card">
        <h3>${escapeHtml(c.from.displayName)} vs ${escapeHtml(c.to?.displayName ?? c.id)}</h3>
        <p>Status: <strong>${escapeHtml(c.status)}</strong></p>
        ${
          c.winner_id
            ? c.winner_id === myId
              ? `<p class="result-label">🎉 You won!</p>`
              : `<p class="result-label">${escapeHtml(opponentName)} won this one.</p>`
            : ''
        }
        <div class="score-comparison">
          <div class="score-card">
            <div class="score-name">You</div>
            <div class="score-num">${myScore?.iq ?? '—'}</div>
          </div>
          <div class="score-vs">vs</div>
          <div class="score-card">
            <div class="score-name">${escapeHtml(opponentName)}</div>
            <div class="score-num">${theirScore?.iq ?? '—'}</div>
          </div>
        </div>
      </div>
    `;
  } catch (err) {
    showToast((err as Error).message);
    go('/challenges');
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
