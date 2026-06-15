import { clear, el, go, showToast } from './render.js';
import { Auth, History, Streak, Timeline, type TestSummary, type TimelineResponse } from './api.js';
import { CATEGORY_COLORS, CATEGORY_NAMES } from '@nogginbrains/shared';
import { renderCalendar, renderCategoryBars, renderLineChart } from './timeline.js';
export async function renderDashboardScreen(root: HTMLElement): Promise<void> {
  clear(root);
  // Auth gate
  try {
    await Auth.me();
  } catch {
    go('/login');
    return;
  }

  root.append(
    el(`
    <section class="screen active">
      <div class="paper-bg"></div>
      <div class="dashboard-header">
        <button id="back-btn" class="btn-icon">← Home</button>
        <h1>📊 Your Brain Dashboard</h1>
      </div>
      <div id="dashboard-body" class="dashboard-body">
        <p class="loading-text">Loading your noggin history…</p>
      </div>
    </section>
  `),
  );

  root.querySelector('#back-btn')?.addEventListener('click', () => go('/'));

  try {
    const [history, timeline, streak] = await Promise.all([
      History.list(20),
      Timeline.get(),
      Streak.get(),
    ]);
    draw(root, history.items, timeline, streak.streak, streak.calendar);
  } catch (err) {
    const body = root.querySelector('#dashboard-body');
    if (body) body.innerHTML = `<p class="error">${(err as Error).message}</p>`;
  }
}

function draw(
  root: HTMLElement,
  tests: TestSummary[],
  timeline: TimelineResponse,
  streak: { current: number; longest: number; lastDate: string | null; freezeTokens: number },
  calendar: Array<{ date: string; count: number }>,
): void {
  const body = root.querySelector('#dashboard-body');
  if (!body) return;

  const iqPoints = timeline.iq_over_time.map((p) => ({ date: p.date, iq: p.iq }));

  body.innerHTML = `
    <div class="stats-row">
      <div class="stat-card"><div class="stat-num">${timeline.totals.tests}</div><div class="stat-label">Tests taken</div></div>
      <div class="stat-card"><div class="stat-num">${timeline.totals.best_iq ?? '—'}</div><div class="stat-label">Best IQ</div></div>
      <div class="stat-card"><div class="stat-num">${timeline.totals.avg_iq ?? '—'}</div><div class="stat-label">Average IQ</div></div>
      <div class="stat-card streak-card">
        <div class="stat-num">${streak.current} 🔥</div>
        <div class="stat-label">Day streak</div>
        <div class="stat-sub">Best: ${streak.longest}</div>
      </div>
    </div>

    <div class="result-card">
      <h3>📈 IQ over time</h3>
      <div id="iq-chart" class="chart"></div>
    </div>

    <div class="result-card">
      <h3>🧠 Strongest categories</h3>
      <div id="cat-bars" class="category-breakdown"></div>
    </div>

    <div class="result-card">
      <h3>📅 Activity</h3>
      <div id="calendar" class="calendar"></div>
      <div class="calendar-legend">
        <span>Less</span>
        <span class="calendar-cell" data-level="0"></span>
        <span class="calendar-cell" data-level="1"></span>
        <span class="calendar-cell" data-level="2"></span>
        <span class="calendar-cell" data-level="3"></span>
        <span class="calendar-cell" data-level="4"></span>
        <span>More</span>
      </div>
    </div>

    <div class="result-card">
      <h3>📜 Recent tests</h3>
      <div class="history-list" id="history-list"></div>
      <div class="dashboard-actions">
        <button id="freeze-btn" class="btn btn-secondary" ${streak.freezeTokens > 0 ? '' : 'disabled'}>
          ❄️ Spend freeze token (${streak.freezeTokens})
        </button>
      </div>
    </div>
  `;

  renderLineChart(body.querySelector('#iq-chart')!, iqPoints);
  renderCategoryBars(body.querySelector('#cat-bars')!, timeline.by_category, CATEGORY_COLORS, CATEGORY_NAMES);
  renderCalendar(body.querySelector('#calendar')!, calendar);

  const list = body.querySelector('#history-list')!;
  if (tests.length === 0) {
    list.innerHTML = `<p class="empty">No tests yet. Take your first one!</p>`;
  } else {
    list.innerHTML = tests
      .map((t) => {
        const date = new Date(t.finished_at);
        const dateStr = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        return `
          <a class="history-item" href="#/review/${t.id}">
            <div class="history-iq">${t.iq}</div>
            <div class="history-info">
              <div class="history-label">${escapeHtml(t.label)}</div>
              <div class="history-meta">${dateStr} · ${t.mode.toLowerCase()}</div>
            </div>
            <div class="history-arrow">→</div>
          </a>`;
      })
      .join('');
  }

  body.querySelector('#freeze-btn')?.addEventListener('click', async () => {
    try {
      const r = await Streak.spendFreeze();
      if (!r.ok) {
        showToast(r.reason ?? 'Could not spend freeze token');
        return;
      }
      showToast('Freeze token spent. Streak saved!');
      void renderDashboardScreen(root);
    } catch (err) {
      showToast((err as Error).message);
    }
  });
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
