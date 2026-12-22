// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { getDefaultStats, applyGame, expireStreak, loadStats, winPctOf } from '../src/hooks/useStats';

describe('stats', () => {
  beforeEach(() => localStorage.clear());

  it('counts wins, guesses and streaks; a loss resets the streak', () => {
    let s = getDefaultStats();
    s = applyGame(s, '2026-12-22', { won: true, guesses: 3 });
    s = applyGame(s, '2026-12-23', { won: true, guesses: 1 });
    expect(s).toMatchObject({ gamesPlayed: 2, gamesWon: 2, currentStreak: 2, maxStreak: 2 });
    expect(s.distribution).toMatchObject({ 1: 1, 3: 1 });
    s = applyGame(s, '2026-12-24', { won: false, guesses: 6 });
    expect(s).toMatchObject({ gamesPlayed: 3, gamesWon: 2, currentStreak: 0, maxStreak: 2 });
    expect(winPctOf(s)).toBe(67);
  });

  it('ignores a second result on the same day', () => {
    const s = applyGame(getDefaultStats(), '2026-12-22', { won: true, guesses: 2 });
    expect(applyGame(s, '2026-12-22', { won: true, guesses: 1 })).toBe(s);
  });

  it('restarts the streak after a missed day', () => {
    let s = applyGame(getDefaultStats(), '2026-12-22', { won: true, guesses: 2 });
    s = applyGame(s, '2026-12-24', { won: true, guesses: 2 });
    expect(s.currentStreak).toBe(1);
    expect(expireStreak(s, '2026-12-26').currentStreak).toBe(0);
    expect(expireStreak(s, '2026-12-25')).toBe(s);
  });

  it('falls back on bad saves', () => {
    localStorage.setItem('roam-stats', JSON.stringify({ gamesPlayed: -3, gamesWon: 'x', distribution: { 2: 4 } }));
    expect(loadStats()).toMatchObject({ gamesPlayed: 0, gamesWon: 0, distribution: { 2: 4 } });
    localStorage.setItem('roam-stats', '{bad');
    expect(loadStats()).toEqual(getDefaultStats());
  });
});
