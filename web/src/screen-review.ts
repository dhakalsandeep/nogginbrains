import { clear, el, go, showToast } from './render.js';
import { History, type TestDetail } from './api.js';

export async function renderReviewScreen(root: HTMLElement, testId: string): Promise<void> {
  clear(root);
  root.append(
    el(`
    <section class="screen active">
      <div class="paper-bg"></div>
      <div class="review-header">
        <button id="back-btn" class="btn-icon">← Back</button>
        <h2>📝 The Rundown</h2>
      </div>
      <div id="review-list" class="review-list">
        <p class="loading-text">Loading…</p>
      </div>
    </section>
  `),
  );

  root.querySelector('#back-btn')?.addEventListener('click', () => go('/dashboard'));

  let detail: TestDetail;
  try {
    detail = await History.detail(testId);
  } catch (err) {
    showToast((err as Error).message);
    go('/dashboard');
    return;
  }

  const list = root.querySelector('#review-list')!;
  list.innerHTML = `
    <div class="result-card" style="margin-bottom: 1rem;">
      <h3>${escapeHtml(detail.test.label)}</h3>
      <div class="iq-number" style="font-size: 3rem;">${detail.test.iq}</div>
      <div class="iq-label">${detail.test.percentile}th percentile · ${Math.round((detail.test.duration_ms ?? 0) / 1000)}s</div>
    </div>
    ${detail.questions
      .map((q) => {
        const yourAnswer = q.chosen != null ? q.options[q.chosen] : '—';
        const correctAnswer = q.options[q.correct_answer];
        return `
          <div class="review-item ${q.correct ? 'correct' : 'incorrect'}">
            <div class="review-q">${escapeHtml(q.q)}</div>
            <div class="review-a ${q.correct ? 'user-right' : 'user-wrong'}">
              <span>Your answer:</span> ${escapeHtml(yourAnswer)}
            </div>
            ${
              q.correct
                ? ''
                : `<div class="review-a correct-answer">
                     <span>Correct:</span> ${escapeHtml(correctAnswer)}
                   </div>`
            }
            <div class="review-expl">${escapeHtml(q.explanation)}</div>
          </div>
        `;
      })
      .join('')}
  `;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
