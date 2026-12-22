import { useState, useCallback, useEffect } from 'react';
import { addDays, MAX_GUESSES } from '../utils/game';
import { syncStats, mergeStats } from '../lib/statsSync';

const STATS_KEY = 'roam-stats';

export function getDefaultStats() {
  const distribution = {};
  for (let n = 1; n <= MAX_GUESSES; n++) distribution[n] = 0;
  return { gamesPlayed: 0, gamesWon: 0, currentStreak: 0, maxStreak: 0, distribution, lastCompletedDate: null };
}

const COUNT_FIELDS = ['gamesPlayed', 'gamesWon', 'currentStreak', 'maxStreak'];
const isCount = (v) => Number.isInteger(v) && v >= 0;

// Merges a save over the defaults; any field with the wrong shape falls
// back to its default instead of breaking the stats screen.
export function loadStats() {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    const stats = getDefaultStats();
    if (!saved || typeof saved !== 'object') return stats;
    for (const f of COUNT_FIELDS) if (isCount(saved[f])) stats[f] = saved[f];
    for (const n of Object.keys(stats.distribution)) if (isCount(saved.distribution?.[n])) stats.distribution[n] = saved.distribution[n];
    if (typeof saved.lastCompletedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(saved.lastCompletedDate)) {
      stats.lastCompletedDate = saved.lastCompletedDate;
    }
    return stats;
  } catch { return getDefaultStats(); }
}

function saveStats(stats) {
  try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch {}
}

// A streak survives only if the last finished day was today or yesterday
// (ET). maxStreak is never touched.
export function expireStreak(stats, todayKey) {
  const last = stats.lastCompletedDate;
  if (!stats.currentStreak || last === todayKey || last === addDays(todayKey, -1)) return stats;
  return { ...stats, currentStreak: 0 };
}

// Pure: stats after finishing `dateKey`. Wins extend the streak, a loss
// resets it (same as Hunch). A second result on the same day is a no-op.
export function applyGame(prev, dateKey, { won, guesses }) {
  if (prev.lastCompletedDate === dateKey) return prev;
  const next = { ...prev, distribution: { ...prev.distribution } };
  next.gamesPlayed += 1;
  if (won) {
    next.gamesWon += 1;
    next.distribution[guesses] = (next.distribution[guesses] || 0) + 1;
    next.currentStreak = prev.lastCompletedDate === addDays(dateKey, -1) ? prev.currentStreak + 1 : 1;
    next.maxStreak = Math.max(next.maxStreak, next.currentStreak);
  } else {
    next.currentStreak = 0;
  }
  next.lastCompletedDate = dateKey;
  return next;
}

export const winPctOf = (stats) => (stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0);

export function useStats(todayKey) {
  const [stats, setStats] = useState(() => {
    const loaded = loadStats();
    const current = expireStreak(loaded, todayKey);
    if (current !== loaded) saveStats(current);
    return current;
  });

  // Signed in: fold in this game's account history so streaks follow the
  // player across devices (hub STATS_SYNC_DESIGN.md).
  useEffect(() => {
    let live = true;
    syncStats('roam').then((server) => {
      if (!live || !server) return;
      setStats((prev) => {
        const next = mergeStats(prev, server);
        if (next !== prev) saveStats(next);
        return next;
      });
    });
    return () => { live = false; };
  }, []);

  const recordGame = useCallback((dateKey, result) => {
    setStats((prev) => {
      const next = applyGame(prev, dateKey, result);
      if (next !== prev) saveStats(next);
      return next;
    });
  }, []);

  return { stats, winPct: winPctOf(stats), recordGame };
}
