// NogginBrains — App Logic
// Features: random question selection, adaptive tiebreakers, difficulty-weighted scoring
(function() {
  'use strict';

  // ===== Configuration =====
  const CONFIG = {
    CORE_QUESTIONS: 27,        // Base test length
    TIEBREAKER_COUNT: 3,       // Adaptive bonus questions
    OPTIONS_PER_CATEGORY: 6,   // How many questions per category in core
  };

  // ===== State =====
  const state = {
    coreQuestions: [],
    tiebreakerQueue: [],
    currentPhase: 'core',      // 'core' or 'tiebreaker'
    currentTiebreakerIdx: 0,
    answers: [],
    startTime: null,
    endTime: null,
    timerInterval: null,
    categoryScores: {},
    coreCorrect: 0,
    coreTotal: 0
  };

  const CATEGORY_NAMES = { P:'Pattern', L:'Logic', M:'Math', V:'Verbal', S:'Spatial' };

  // ===== DOM =====
  const $ = (id) => document.getElementById(id);
  const screens = {
    intro: $('screen-intro'),
    test: $('screen-test'),
    loading: $('screen-loading'),
    results: $('screen-results'),
    review: $('screen-review'),
    leaderboard: $('screen-leaderboard')
  };

  // ===== Helpers =====
  function showScreen(name) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[name].classList.add('active');
    window.scrollTo(0, 0);
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Pick N questions per category (mix of difficulties)
  function pickBalanced(questions, perCat) {
    const byCat = {};
    questions.forEach(q => {
      if (!byCat[q.cat]) byCat[q.cat] = [];
      byCat[q.cat].push(q);
    });

    const picked = [];
    Object.keys(byCat).forEach(cat => {
      const pool = byCat[cat];
      // Mix of difficulties: 2 easy, 2 medium, 1-2 hard (per cat)
      const easy = pool.filter(q => q.diff === 1);
      const med = pool.filter(q => q.diff === 2);
      const hard = pool.filter(q => q.diff === 3);

      // Aim for a balanced mix
      const n = perCat;
      let chosen = [];
      if (n <= 3) {
        chosen = [...shuffle(easy).slice(0, 1), ...shuffle(med).slice(0, 1), ...shuffle(hard).slice(0, 1)];
      } else {
        const easyN = Math.ceil(n * 0.3);
        const medN = Math.ceil(n * 0.4);
        const hardN = n - easyN - medN;
        chosen = [...shuffle(easy).slice(0, easyN), ...shuffle(med).slice(0, medN), ...shuffle(hard).slice(0, hardN)];
      }
      // If we don't have enough of a difficulty, fill from anywhere
      while (chosen.length < n) {
        const remaining = pool.filter(q => !chosen.includes(q));
        if (remaining.length === 0) break;
        chosen.push(remaining[Math.floor(Math.random() * remaining.length)]);
      }
      picked.push(...shuffle(chosen).slice(0, n));
    });

    return shuffle(picked);
  }

  // ===== Start Test =====
  function startTest() {
    // Pick 27 core questions (roughly 5-6 per category)
    state.coreQuestions = pickBalanced(QUESTIONS, CONFIG.OPTIONS_PER_CATEGORY);

    // Pick 6-9 hardest questions for tiebreakers
    const hardPool = QUESTIONS.filter(q => q.diff === 3 && !state.coreQuestions.includes(q));
    state.tiebreakerQueue = shuffle(hardPool).slice(0, CONFIG.TIEBREAKER_COUNT * 2);
    // Actually we'll dynamically pick tiebreakers based on performance

    state.currentPhase = 'core';
    state.currentTiebreakerIdx = 0;
    state.answers = new Array(state.coreQuestions.length).fill(null);
    state.startTime = Date.now();
    state.categoryScores = {};
    Object.keys(CATEGORY_NAMES).forEach(k => state.categoryScores[k] = { correct: 0, total: 0 });
    state.coreCorrect = 0;
    state.coreTotal = 0;

    startTimer();
    showScreen('test');
    renderQuestion();
  }

  // ===== Timer =====
  function startTimer() {
    if (state.timerInterval) clearInterval(state.timerInterval);
    state.timerInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - state.startTime) / 1000);
      const min = String(Math.floor(elapsed / 60)).padStart(2, '0');
      const sec = String(elapsed % 60).padStart(2, '0');
      $('timer').textContent = `⏱ ${min}:${sec}`;
    }, 1000);
  }
  function stopTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  // ===== Current Question Helper =====
  function getCurrentQuestion() {
    if (state.currentPhase === 'core') {
      return state.coreQuestions[state.currentTiebreakerIdx];
    } else {
      return state.tiebreakerQueue[state.currentTiebreakerIdx];
    }
  }
  function getCurrentProgress() {
    if (state.currentPhase === 'core') {
      return { idx: state.currentTiebreakerIdx, total: state.coreQuestions.length };
    } else {
      return { idx: state.coreQuestions.length + state.currentTiebreakerIdx, total: state.coreQuestions.length + CONFIG.TIEBREAKER_COUNT };
    }
  }

  // ===== Render Question =====
  function renderQuestion() {
    const q = getCurrentQuestion();
    const { idx, total } = getCurrentProgress();
    const phaseLabel = state.currentPhase === 'core' ? '' : ' 🎯 Bonus';

    $('q-counter').textContent = `${idx + 1} / ${total}${phaseLabel}`;
    $('q-category').textContent = CATEGORY_NAMES[q.cat];
    // Show difficulty dots
    const dots = '●'.repeat(q.diff) + '○'.repeat(3 - q.diff);
    $('q-category').textContent = `${CATEGORY_NAMES[q.cat]} · ${dots}`;
    $('progress-fill').style.width = `${((idx + 1) / total) * 100}%`;
    $('question-text').textContent = q.q;
    $('next-btn').disabled = true;

    const isLastCore = state.currentPhase === 'core' && state.currentTiebreakerIdx === state.coreQuestions.length - 1;
    const isLastTiebreaker = state.currentPhase === 'tiebreaker' && state.currentTiebreakerIdx === CONFIG.TIEBREAKER_COUNT - 1;
    $('next-btn').textContent = (isLastCore || isLastTiebreaker) ? 'See Results 🏁' : 'Next →';

    const container = $('options-container');
    container.innerHTML = '';
    const letters = ['A', 'B', 'C', 'D'];
    q.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.className = 'option';
      btn.innerHTML = `<span class="letter">${letters[i]}</span><span>${opt}</span>`;
      btn.onclick = () => selectOption(i, btn);
      container.appendChild(btn);
    });
  }

  // ===== Select Option =====
  function selectOption(idx, btnEl) {
    document.querySelectorAll('.option').forEach(o => o.classList.remove('selected'));
    btnEl.classList.add('selected');
    if (state.currentPhase === 'core') {
      state.answers[state.currentTiebreakerIdx] = idx;
    } else {
      // tiebreaker phase
      if (!state.tiebreakerAnswers) state.tiebreakerAnswers = [];
      state.tiebreakerAnswers[state.currentTiebreakerIdx] = idx;
    }
    $('next-btn').disabled = false;
  }

  // ===== Next Question =====
  function nextQuestion() {
    if (state.currentPhase === 'core') {
      const q = state.coreQuestions[state.currentTiebreakerIdx];
      if (state.answers[state.currentTiebreakerIdx] === null) return;

      // Track core progress for adaptive logic
      const correct = state.answers[state.currentTiebreakerIdx] === q.answer;
      if (correct) state.coreCorrect++;
      state.coreTotal++;
      const cat = state.categoryScores[q.cat];
      cat.total += 1;
      if (correct) cat.correct += 1;

      if (state.currentTiebreakerIdx < state.coreQuestions.length - 1) {
        state.currentTiebreakerIdx++;
        renderQuestion();
      } else {
        // Transition to tiebreakers
        beginTiebreakers();
      }
    } else {
      if (state.currentTiebreakerIdx < CONFIG.TIEBREAKER_COUNT - 1) {
        state.currentTiebreakerIdx++;
        renderQuestion();
      } else {
        finishTest();
      }
    }
  }

  // ===== Begin Tiebreakers =====
  function beginTiebreakers() {
    state.currentPhase = 'tiebreaker';
    state.currentTiebreakerIdx = 0;

    // Adapt tiebreakers based on core performance
    // High performers get harder, low performers get slightly easier bonus
    const corePct = state.coreCorrect / state.coreTotal;
    const usedIds = new Set(state.coreQuestions.map(q => q.id));

    let pool;
    if (corePct >= 0.75) {
      // Crushing it — give them genuinely hard bonus questions
      pool = QUESTIONS.filter(q => q.diff === 3 && !usedIds.has(q.id));
    } else if (corePct >= 0.5) {
      // Doing okay — mix of hard
      pool = QUESTIONS.filter(q => q.diff >= 2 && !usedIds.has(q.id));
    } else {
      // Struggling — give them medium questions for a confidence boost
      pool = QUESTIONS.filter(q => q.diff >= 2 && !usedIds.has(q.id));
    }

    if (pool.length < CONFIG.TIEBREAKER_COUNT) {
      pool = QUESTIONS.filter(q => !usedIds.has(q.id));
    }
    state.tiebreakerQueue = shuffle(pool).slice(0, CONFIG.TIEBREAKER_COUNT);

    // Show a small "bonus" indicator screen briefly
    showBonusIndicator();
  }

  function showBonusIndicator() {
    // Inject a quick overlay notification
    const existing = document.getElementById('bonus-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.id = 'bonus-toast';
    toast.className = 'bonus-toast';
    toast.innerHTML = `<div class="bonus-content">
      <div class="bonus-emoji">🎯</div>
      <div class="bonus-text">
        <strong>Core complete!</strong>
        <span>Now ${CONFIG.TIEBREAKER_COUNT} bonus questions to refine your score</span>
      </div>
    </div>`;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('show');
      setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
        renderQuestion();
      }, 1800);
    }, 50);
  }

  // ===== Finish =====
  function finishTest() {
    stopTimer();
    state.endTime = Date.now();
    showScreen('loading');
    setTimeout(showResults, 1500);
  }

  // ===== Calculate Score =====
  function calculateScore() {
    let rawScore = 0;
    let maxScore = 0;

    // Score core questions
    state.coreQuestions.forEach((q, i) => {
      const w = effectiveWeight(q);
      maxScore += w;
      if (state.answers[i] === q.answer) rawScore += w;
    });

    // Score tiebreakers — we need to know user's tiebreaker answers
    // Re-derive from currentTiebreakerIdx progression — we need to track them
    // (Bug fix: we never saved tiebreaker answers separately. Recompute from a separate state.)
    if (state.tiebreakerAnswers) {
      state.tiebreakerQueue.forEach((q, i) => {
        const w = effectiveWeight(q);
        maxScore += w;
        if (state.tiebreakerAnswers[i] === q.answer) rawScore += w;
      });
    }

    return { rawScore, maxScore };
  }

  // ===== Show Results =====
  function showResults() {
    const { rawScore, maxScore } = calculateScore();
    const iq = calculateIQ(rawScore, maxScore);
    const percentile = getPercentile(iq);
    const cat = getIQCategory(iq);

    // Save to local leaderboard
    const entry = Leaderboard.saveResult({
      iq,
      label: cat.label,
      emoji: cat.emoji,
      color: cat.color,
      percentile,
      correct: state.coreCorrect,
      total: state.coreTotal,
      categories: state.categoryScores,
      corePct: state.coreCorrect / state.coreTotal,
      timeSec: Math.floor((state.endTime - state.startTime) / 1000)
    });

    // Check for personal best
    const best = Leaderboard.getPersonalBest();
    if (best && best.id === entry.id) {
      // New personal best! Show celebration
      setTimeout(() => showToast('🏆 New personal best! Noggins of the world bow to you.'), 800);
    }

    // If this was a challenge attempt, show result vs challenge
    const challenge = Leaderboard.parseChallenge();
    if (challenge) {
      const won = iq > challenge.iq;
      setTimeout(() => {
        if (won) {
          showToast(`🎉 You beat their ${challenge.iq}! Your noggin reigns supreme.`);
        } else {
          showToast(`They got ${challenge.iq}, you got ${iq}. So close! Try again?`);
        }
        Leaderboard.clearChallenge();
      }, 1200);
    }

    $('iq-number').textContent = iq;
    $('result-label').textContent = cat.label;
    $('result-label').style.color = cat.color;
    $('result-emoji').textContent = cat.emoji;
    $('percentile-text').textContent = `Top ${(100 - percentile).toFixed(1)}% · ${percentile}th percentile`;

    $('result-description').textContent = getResultDescription(iq, percentile);
    renderCategoryBreakdown();

    const scalePos = Math.max(0, Math.min(100, ((iq - 70) / 75) * 100));
    setTimeout(() => {
      $('scale-marker').style.left = scalePos + '%';
    }, 100);

    showScreen('results');
  }

  function renderCategoryBreakdown() {
    const container = $('category-breakdown');
    container.innerHTML = '';
    const colors = { P:'#8b5cf6', L:'#3b82f6', M:'#10b981', V:'#f59e0b', S:'#ec4899' };
    Object.keys(CATEGORY_NAMES).forEach(key => {
      const cat = state.categoryScores[key];
      if (cat.total === 0) return;
      const pct = (cat.correct / cat.total) * 100;
      const row = document.createElement('div');
      row.className = 'cat-row';
      row.innerHTML = `
        <div class="cat-name">${CATEGORY_NAMES[key]}</div>
        <div class="cat-bar">
          <div class="cat-fill" style="width:0%; background:${colors[key]}"></div>
        </div>
        <div class="cat-score">${cat.correct}/${cat.total}</div>
      `;
      container.appendChild(row);
      setTimeout(() => {
        row.querySelector('.cat-fill').style.width = pct + '%';
      }, 200);
    });
  }

  function getResultDescription(iq, percentile) {
    if (iq >= 145) return `Holy noggins! Top ${(100-percentile).toFixed(2)}% of brains out there. If a proctored test confirms this, you'd qualify for actual high-IQ societies. Nog and Brains are both bowing right now.`;
    if (iq >= 130) return `Brilliant! Top ${(100-percentile).toFixed(1)}%. Your pattern recognition is sharp and your noggin is well-oiled. The real world rewards this kind of thinking, in school, work, and life.`;
    if (iq >= 115) return `Nicely done — top ${(100-percentile).toFixed(1)}%. You're sharper than most. New concepts probably click for you quickly, and puzzles feel like fun, not work. Trust that brain.`;
    if (iq >= 85) return `Solid noggin — ${percentile}th percentile, right in the meaty middle. Here's a secret: most of life runs on this exact tier of brainpower. Creativity, kindness, and follow-through matter way more than test scores ever will.`;
    if (iq >= 70) return `Hey, brains come in all shapes. You scored a bit below average, but online tests are easily thrown off by sleep, stress, or unfamiliar question types. Don't put too much weight on it.`;
    return `Your score is on the lower end here, but please take it with a generous grain of salt — 30 questions is a tiny sample, and lots of real-world smart people bomb online tests. If you're curious about your real cognitive profile, a proctored test tells a much more accurate story.`;
  }

  // ===== Review =====
  function showReview() {
    const list = $('review-list');
    list.innerHTML = '';
    const allQs = [...state.coreQuestions, ...(state.tiebreakerQueue || [])];
    const allAnswers = [...state.answers, ...(state.tiebreakerAnswers || [])];
    const letters = ['A', 'B', 'C', 'D'];

    allQs.forEach((q, i) => {
      const userIdx = allAnswers[i];
      const correct = userIdx === q.answer;
      const item = document.createElement('div');
      item.className = `review-item ${userIdx === null ? '' : (correct ? 'correct' : 'incorrect')}`;
      let userHTML = '';
      if (userIdx !== null) {
        const userClass = correct ? 'user-right' : 'user-wrong';
        userHTML = `<div class="review-a ${userClass}"><span>Your answer:</span>${letters[userIdx]}. ${q.options[userIdx]}${correct ? ' ✓' : ' ✗'}</div>`;
      } else {
        userHTML = `<div class="review-a"><span>Your answer:</span>Skipped</div>`;
      }
      item.innerHTML = `
        <div class="review-q">${i + 1}. ${q.q}</div>
        ${userHTML}
        <div class="review-a correct-answer"><span>Correct:</span>${letters[q.answer]}. ${q.options[q.answer]}</div>
        <div class="review-expl">💡 ${q.explanation}</div>
      `;
      list.appendChild(item);
    });
    showScreen('review');
  }

  // ===== Share Image Card =====
  async function shareImageCard() {
    const iq = parseInt($('iq-number').textContent, 10);
    const label = $('result-label').textContent;
    const cat = getIQCategory(iq);
    const percentile = getPercentile(iq);

    const data = {
      iq,
      category: { label, emoji: cat.emoji, color: cat.color },
      percentile,
      categories: state.categoryScores
    };

    showToast('Generating your result card… 🎨');
    const result = await ShareCard.share(data);
    if (result === 'downloaded') {
      showToast('Result card downloaded! 📥');
    } else if (result === 'cancelled') {
      // user cancelled, do nothing
    }
  }

  // ===== Challenge a Friend =====
  function challengeFriend() {
    const iq = parseInt($('iq-number').textContent, 10);
    const label = $('result-label').textContent;
    const url = Leaderboard.createChallengeURL(iq, label);
    const text = `I scored ${iq} on NogginBrains! Think you can beat me? ${url}`;

    if (navigator.share) {
      navigator.share({ title: 'NogginBrains Challenge', text, url }).catch(() => fallbackShare(text, url));
    } else {
      fallbackShare(text, url);
    }
  }

  function fallbackShare(text, url) {
    const fullText = `${text} ${url}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(fullText).then(() => showToast('Link copied! 🔗 Send it to a friend.'));
    } else {
      showToast('Share link: ' + url);
    }
  }

  // ===== Leaderboard Screen =====
  function showLeaderboard() {
    const history = Leaderboard.getHistory();
    const stats = Leaderboard.getStats();
    const best = Leaderboard.getPersonalBest();

    // Stats panel
    const statsEl = $('lb-stats');
    statsEl.innerHTML = `
      <div class="lb-stat">
        <div class="lb-stat-num">${stats.best || '—'}</div>
        <div class="lb-stat-label">Best</div>
      </div>
      <div class="lb-stat">
        <div class="lb-stat-num">${stats.average || '—'}</div>
        <div class="lb-stat-label">Average</div>
      </div>
      <div class="lb-stat">
        <div class="lb-stat-num">${stats.count}</div>
        <div class="lb-stat-label">Tests Taken</div>
      </div>
    `;

    // History list
    const listEl = $('lb-list');
    if (history.length === 0) {
      listEl.innerHTML = `
        <div class="lb-empty">
          <div class="lb-empty-emoji">🧠</div>
          <p>No tests taken yet.</p>
          <p style="margin-top:0.5rem;">Take your first test to start tracking!</p>
        </div>
      `;
    } else {
      listEl.innerHTML = '';
      history.forEach((entry, idx) => {
        const rankClass = idx === 0 ? 'rank-1' : idx === 1 ? 'rank-2' : idx === 2 ? 'rank-3' : '';
        const rankEmoji = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '';
        const date = new Date(entry.date);
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const timeStr = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

        const item = document.createElement('div');
        item.className = `lb-item ${rankClass}`;
        item.innerHTML = `
          <div class="lb-rank">${rankEmoji || (idx + 1)}</div>
          <div class="lb-info">
            <div class="lb-iq" style="color:${entry.color}">${entry.iq} <span style="font-size:0.85em;opacity:0.7">${entry.emoji}</span></div>
            <div class="lb-label">${entry.label} · ${entry.correct}/${entry.total} correct</div>
          </div>
          <div class="lb-date">${dateStr}<br/><span style="opacity:0.6">${timeStr}</span></div>
        `;
        listEl.appendChild(item);
      });
    }

    showScreen('leaderboard');
  }

  // ===== Challenge Banner =====
  function showChallengeBanner(challenge) {
    $('challenge-iq').textContent = challenge.iq;
    $('challenge-label').textContent = challenge.label;
    $('challenge-banner').classList.remove('hidden');
  }
  function hideChallengeBanner() {
    $('challenge-banner').classList.add('hidden');
  }

  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2500);
  }

  function restart() { showScreen('intro'); }

  // ===== Event Listeners =====
  $('start-btn').onclick = startTest;
  $('next-btn').onclick = nextQuestion;
  $('review-btn').onclick = showReview;
  $('restart-btn').onclick = restart;
  $('back-to-results').onclick = () => showScreen('results');
  $('back-to-results-2').onclick = () => showScreen('results');
  $('share-image-btn').onclick = shareImageCard;
  $('challenge-btn').onclick = challengeFriend;
  $('leaderboard-btn').onclick = showLeaderboard;
  $('challenge-close').onclick = () => { hideChallengeBanner(); Leaderboard.clearChallenge(); };
  $('challenge-accept').onclick = () => { hideChallengeBanner(); startTest(); };

  // Check for challenge in URL on page load
  const initialChallenge = Leaderboard.parseChallenge();
  if (initialChallenge) {
    // Show banner on intro screen
    showChallengeBanner(initialChallenge);
  }

  // Keyboard support
  document.addEventListener('keydown', (e) => {
    if (!screens.test.classList.contains('active')) return;
    if (e.key === 'Enter' && !$('next-btn').disabled) {
      nextQuestion();
    } else if (['1','2','3','4','a','b','c','d','A','B','C','D'].includes(e.key)) {
      const map = { '1':0,'2':1,'3':2,'4':3, 'a':0,'b':1,'c':2,'d':3, 'A':0,'B':1,'C':2,'D':3 };
      const idx = map[e.key];
      const btn = document.querySelectorAll('.option')[idx];
      if (btn) btn.click();
    }
  });

  // PWA
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
})();
