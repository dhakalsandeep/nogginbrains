import { clear, el, go, showToast } from './render.js';
import { setState } from './state.js';
import { Tests } from './api.js';
import { CATEGORY_NAMES } from '@nogginbrains/shared';

const CATEGORY_LABELS: Record<string, string> = {
  P: 'Pattern',
  L: 'Logic',
  M: 'Math',
  V: 'Verbal',
  S: 'Spatial',
  ...CATEGORY_NAMES,
};

interface Question {
  id: number;
  cat: string;
  diff: number;
  q: string;
  options: string[];
}

interface ActiveTest {
  testId: string;
  mode: 'full' | 'daily' | 'challenge';
  signature?: string;
  questions: Question[];
  currentIdx: number;
  answers: Array<{ question_id: number; chosen: number; response_time_ms: number }>;
  startedAt: number;
  questionShownAt: number;
}

let active: ActiveTest | null = null;
let timerInterval: number | null = null;

export function renderTestScreen(root: HTMLElement): void {
  clear(root);
  if (!active) {
    root.append(
      el(`
      <section class="screen active">
        <div class="paper-bg paper-bg-light"></div>
        <div class="content loading-content">
          <h2>Setting up your test…</h2>
          <p>Picking fresh questions from the brain bank.</p>
        </div>
      </section>
    `),
    );
    void startFullTest(root);
    return;
  }
  draw(root);
}

/**
 * Seeds the in-memory active test with a question set the caller already
 * fetched (e.g. from the daily endpoint or a challenge accept response).
 * Goes straight into the test flow without an extra API roundtrip.
 */
export function startActiveTestForMode(
  mode: 'full' | 'daily' | 'challenge',
  testId: string,
  questions: Question[],
  signature: string | undefined,
  _root: HTMLElement,
): void {
  active = {
    testId,
    mode,
    signature,
    questions,
    currentIdx: 0,
    answers: [],
    startedAt: Date.now(),
    questionShownAt: Date.now(),
  };
}

async function startFullTest(root: HTMLElement): Promise<void> {
  try {
    const start = await Tests.start('full');
    if (start.daily_already_completed) {
      go('/');
      showToast('Daily already done — try a full test instead.');
      return;
    }
    active = {
      testId: start.test_id,
      mode: start.mode,
      signature: start.signature,
      questions: start.questions,
      currentIdx: 0,
      answers: [],
      startedAt: Date.now(),
      questionShownAt: Date.now(),
    };
    setState({ activeTest: { ...active } });
    draw(root);
  } catch (err) {
    showToast((err as Error).message);
    go('/');
  }
}

function draw(root: HTMLElement): void {
  if (!active) return;
  clear(root);
  const q = active.questions[active.currentIdx]!;
  const total = active.questions.length;
  const idx = active.currentIdx;
  const phaseLabel = active.mode !== 'full' ? ' 🎯' : '';
  const dots = '●'.repeat(q.diff) + '○'.repeat(3 - q.diff);
  const letters = ['A', 'B', 'C', 'D'];
  const isLast = idx === total - 1;

  root.append(
    el(`
    <section class="screen active">
      <div class="paper-bg paper-bg-light"></div>
      <div class="test-header">
        <div class="progress-info">
          <div class="brand-mini">
            <span class="brand-mini-dot brand-mini-dot-1"></span>
            <span class="brand-mini-dot brand-mini-dot-2"></span>
            <span class="brand-mini-text">NogginBrains</span>
          </div>
          <span id="q-counter">${idx + 1} / ${total}${phaseLabel}</span>
        </div>
        <div class="progress-bar">
          <div id="progress-fill" class="progress-fill" style="width: ${((idx + 1) / total) * 100}%"></div>
        </div>
        <div class="test-meta">
          <span>${CATEGORY_LABELS[q.cat] ?? q.cat} · ${dots}</span>
          <span class="timer" id="timer">⏱ 00:00</span>
        </div>
      </div>
      <div class="question-area">
        <h2 class="question-text">${escapeHtml(q.q)}</h2>
        <div class="options-container">
          ${q.options
            .map(
              (o, i) =>
                `<button class="option" data-i="${i}"><span class="letter">${letters[i]}</span><span>${escapeHtml(o)}</span></button>`,
            )
            .join('')}
        </div>
      </div>
      <div class="test-footer">
        <button id="next-btn" class="btn btn-primary" disabled>${isLast ? 'See Results 🏁' : 'Next →'}</button>
      </div>
    </section>
  `),
  );

  root.querySelectorAll<HTMLButtonElement>('.option').forEach((b) => {
    b.addEventListener('click', () => selectOption(root, Number(b.dataset.i)));
  });
  root.querySelector('#next-btn')?.addEventListener('click', () => next(root));

  startTimer();
  active.questionShownAt = Date.now();
}

function selectOption(root: HTMLElement, idx: number): void {
  if (!active) return;
  root.querySelectorAll('.option').forEach((o) => o.classList.remove('selected'));
  root.querySelector(`.option[data-i="${idx}"]`)?.classList.add('selected');
  (root.querySelector('#next-btn') as HTMLButtonElement | null)?.removeAttribute('disabled');
  (active as ActiveTest & { _tentative?: number })._tentative = idx;
}

async function next(root: HTMLElement): Promise<void> {
  if (!active) return;
  const tentative = (active as ActiveTest & { _tentative?: number })._tentative;
  if (tentative == null) return;
  const now = Date.now();
  const q = active.questions[active.currentIdx]!;
  active.answers.push({
    question_id: q.id,
    chosen: tentative,
    response_time_ms: now - active.questionShownAt,
  });
  delete (active as ActiveTest & { _tentative?: number })._tentative;

  if (active.currentIdx < active.questions.length - 1) {
    active.currentIdx += 1;
    draw(root);
    return;
  }

  stopTimer();
  const nextBtn = root.querySelector('#next-btn') as HTMLButtonElement | null;
  if (nextBtn) {
    nextBtn.disabled = true;
    nextBtn.textContent = 'Crunching numbers…';
  }
  try {
    await Tests.answer(active.testId, active.answers);
    const result = await Tests.finalize(active.testId, active.signature);
    setState({
      lastResult: {
        testId: active.testId,
        iq: result.iq,
        label: result.label,
        percentile: result.percentile,
        by_category: result.by_category,
        duration_ms: result.duration_ms,
      },
      activeTest: undefined,
    });
    active = null;
    go('/results');
  } catch (err) {
    showToast((err as Error).message);
    active = null;
    go('/');
  }
}

function startTimer(): void {
  if (timerInterval) window.clearInterval(timerInterval);
  if (!active) return;
  const start = active.startedAt;
  timerInterval = window.setInterval(() => {
    const elapsed = Math.floor((Date.now() - start) / 1000);
    const m = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const s = String(elapsed % 60).padStart(2, '0');
    const t = document.getElementById('timer');
    if (t) t.textContent = `⏱ ${m}:${s}`;
  }, 1000);
}

function stopTimer(): void {
  if (timerInterval) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
