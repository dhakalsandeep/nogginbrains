// ===== Leaderboard Module =====
// Uses localStorage for personal history + shareable challenge URLs for friend-to-friend competition
// Truly serverless: 100% client-side, no backend, no third-party APIs

const Leaderboard = {
  STORAGE_KEY: 'nogginbrains_history_v1',
  SETTINGS_KEY: 'nogginbrains_settings_v1',
  MAX_HISTORY: 50,

  // Get personal history (sorted newest first)
  getHistory() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (!raw) return [];
      return JSON.parse(raw);
    } catch (e) {
      return [];
    }
  },

  // Save a result to history
  saveResult(result) {
    const history = this.getHistory();
    const entry = {
      id: 'r_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      iq: result.iq,
      label: result.label,
      emoji: result.emoji,
      color: result.color,
      percentile: result.percentile,
      correct: result.correct,
      total: result.total,
      date: new Date().toISOString(),
      categories: result.categories || {},
      corePct: result.corePct,
      timeSec: result.timeSec
    };
    history.unshift(entry);
    if (history.length > this.MAX_HISTORY) {
      history.length = this.MAX_HISTORY;
    }
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(history));
    } catch (e) {
      // localStorage full or disabled
    }
    return entry;
  },

  // Get personal best (highest IQ)
  getPersonalBest() {
    const history = this.getHistory();
    if (history.length === 0) return null;
    return history.reduce((best, r) => r.iq > best.iq ? r : best, history[0]);
  },

  // Get top 3 personal bests
  getTopThree() {
    return [...this.getHistory()]
      .sort((a, b) => b.iq - a.iq)
      .slice(0, 3);
  },

  // Clear all history
  clearHistory() {
    localStorage.removeItem(this.STORAGE_KEY);
  },

  // ===== Challenge URLs =====
  // Encode a score into a URL that friends can open
  createChallengeURL(iq, label) {
    const params = new URLSearchParams({
      challenge: iq,
      label: label
    });
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  },

  // Parse challenge from URL
  parseChallenge() {
    const params = new URLSearchParams(window.location.search);
    const challenge = params.get('challenge');
    const label = params.get('label');
    if (challenge) {
      return {
        iq: parseInt(challenge, 10),
        label: label || 'Unknown'
      };
    }
    return null;
  },

  // Clear challenge from URL (after showing it)
  clearChallenge() {
    const url = new URL(window.location.href);
    url.searchParams.delete('challenge');
    url.searchParams.delete('label');
    window.history.replaceState({}, '', url.toString());
  },

  // ===== Settings (for opt-in flags, etc.) =====
  getSetting(key, defaultValue = null) {
    try {
      const raw = localStorage.getItem(this.SETTINGS_KEY);
      const settings = raw ? JSON.parse(raw) : {};
      return key in settings ? settings[key] : defaultValue;
    } catch (e) {
      return defaultValue;
    }
  },

  setSetting(key, value) {
    try {
      const raw = localStorage.getItem(this.SETTINGS_KEY);
      const settings = raw ? JSON.parse(raw) : {};
      settings[key] = value;
      localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) {}
  },

  // ===== Statistics =====
  getStats() {
    const history = this.getHistory();
    if (history.length === 0) {
      return { count: 0, average: 0, best: 0, latest: null };
    }
    const sum = history.reduce((s, r) => s + r.iq, 0);
    return {
      count: history.length,
      average: Math.round(sum / history.length),
      best: Math.max(...history.map(r => r.iq)),
      latest: history[0]
    };
  }
};

if (typeof window !== 'undefined') window.Leaderboard = Leaderboard;
if (typeof module !== 'undefined') module.exports = Leaderboard;
