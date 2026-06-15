import { clear, el, go, showToast } from './render.js';
import { getState } from './state.js';
import { ApiError, History } from './api.js';
import { CATEGORY_COLORS, CATEGORY_NAMES, type Category } from '@nogginbrains/shared';
import { renderShareCard } from './share-card.js';

export function renderResultsScreen(root: HTMLElement): void {
  clear(root);
  const result = getState().lastResult;
  if (!result) {
    go('/');
    return;
  }

  const iq = result.iq;
  const label = result.label;
  const percentile = result.percentile;
  const markerPct = Math.max(0, Math.min(100, ((iq - 70) / 75) * 100));
  const emoji = iq >= 130 ? '🌟' : iq >= 110 ? '✨' : iq >= 90 ? '🙂' : '🤔';

  const breakdown = result.by_category
    .map((c) => {
      const cat = c.cat as Category;
      const color = CATEGORY_COLORS[cat] ?? '#a78bfa';
      return `
        <div class="cat-row">
          <div class="cat-name">${CATEGORY_NAMES[cat] ?? c.cat}</div>
          <div class="cat-bar"><div class="cat-fill" style="width:${c.percent}%; background:${color}"></div></div>
          <div class="cat-score">${c.correct}/${c.total}</div>
        </div>`;
    })
    .join('');

  root.append(
    el(`
    <section class="screen active">
      <div class="paper-bg"></div>
      <div class="result-header">
        <div class="result-emoji-row">
          <img src="/mascot-celebrate.png" alt="Nog" class="mascot-small mascot-nog-small" />
          <span class="result-emoji">${emoji}</span>
          <img src="/mascot-celebrate.png" alt="Brains" class="mascot-small mascot-brains-small" />
        </div>
        <h1 class="result-label">${escapeHtml(label)}</h1>
        <div class="iq-display">
          <div class="iq-number">${iq}</div>
          <div class="iq-label">your noggin score</div>
        </div>
        <div class="percentile">${percentile}th percentile</div>
        <p class="inline-disclaimer">For fun and curiosity only. Not a clinical assessment. <a href="#/disclaimer">Read more</a></p>
      </div>
      <div class="result-body">
        <div class="result-card">
          <h3>📊 Where your brains shone</h3>
          <div class="category-breakdown">${breakdown}</div>
        </div>
        <div class="result-card">
          <h3>📈 Where you stand</h3>
          <div class="scale-container">
            <div class="scale">
              <div class="scale-tick" style="left:0%"><span>70</span></div>
              <div class="scale-tick" style="left:33%"><span>95</span></div>
              <div class="scale-tick" style="left:67%"><span>120</span></div>
              <div class="scale-tick" style="left:100%"><span>145</span></div>
              <div class="scale-marker" style="left:${markerPct}%"></div>
            </div>
          </div>
        </div>
        <div class="actions">
          <button id="share-btn" class="btn btn-primary">📸 Share Result Card</button>
          <button id="review-btn" class="btn btn-secondary">📝 See What I Got Wrong</button>
          <button id="dashboard-btn" class="btn btn-secondary">📊 My Dashboard</button>
          <button id="restart-btn" class="btn btn-secondary">🔄 Try Again</button>
        </div>
        <p class="final-disclaimer">Real IQ tests are long, expensive, and administered by a bored-looking psychologist. This is a free 15-min snapshot for fun. Use it to start conversations, settle bets, or fuel a friendly rivalry — not to make life decisions.</p>
      </div>
    </section>
  `),
  );

  root.querySelector('#share-btn')?.addEventListener('click', () => void doShare(result.testId, iq, label, emoji, result.by_category));
  root.querySelector('#review-btn')?.addEventListener('click', () => go(`/review/${result.testId}`));
  root.querySelector('#dashboard-btn')?.addEventListener('click', () => go('/dashboard'));
  root.querySelector('#restart-btn')?.addEventListener('click', () => go('/test'));
}

async function doShare(testId: string, iq: number, label: string, emoji: string, breakdown: Array<{ cat: string; percent: number; correct: number; total: number }>): Promise<void> {
  try {
    // Pull explanations for the share card from the history detail.
    let top: { q: string; correct: boolean } | null = null;
    try {
      const detail = await History.detail(testId);
      const answered = detail.questions.filter((q) => q.chosen != null);
      const correct = answered.find((q) => q.correct);
      top = correct ? { q: correct.q, correct: true } : null;
    } catch (err) {
      if (!(err instanceof ApiError)) throw err;
    }
    await renderShareCard({ iq, label, emoji, byCategory: breakdown, topQuestion: top?.q ?? null });
    showToast('Saved! Share away 🧠');
  } catch (err) {
    showToast((err as Error).message);
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
