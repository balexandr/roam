// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import geo from '../src/data/geo.json';
import {
  milesBetween, bearing, directionIndex, bandFor, BANDS, feedback, resolveGuess, suggest,
  scoreOf, scoreDisplay, buildShareText, puzzleNumberFor, loadState, saveState, STORAGE_KEY, MAX_GUESSES,
} from '../src/utils/game';

const idx = (name) => geo.countries.findIndex((c) => c.n === name);

describe('distance and direction', () => {
  it('measures great-circle miles', () => {
    // New York to London is about 3,460 miles.
    expect(Math.round(milesBetween([-74.0, 40.7], [-0.13, 51.5]) / 10) * 10).toBe(3460);
    expect(milesBetween([10, 10], [10, 10])).toBe(0);
  });

  it('points the right way', () => {
    expect(directionIndex(bearing([0, 0], [0, 10]))).toBe(0); // north
    expect(directionIndex(bearing([0, 0], [10, 0]))).toBe(2); // east
    expect(directionIndex(bearing([0, 10], [0, 0]))).toBe(4); // south
    expect(directionIndex(bearing([10, 0], [0, 0]))).toBe(6); // west
    expect(directionIndex(359)).toBe(0);
  });

  it('bands heat by miles, and a shared border is on fire', () => {
    expect(bandFor(0, false).id).toBe('hit');
    expect(bandFor(400, false).id).toBe('fire');
    expect(bandFor(1400, true).id).toBe('fire');
    expect(bandFor(1400, false).id).toBe('hot');
    expect(bandFor(9000, false).id).toBe('cold');
    expect(BANDS.map((b) => b.id)).toEqual(['hit', 'fire', 'hot', 'warm', 'mild', 'cool', 'cold']);
  });

  it('gives sensible feedback on real countries', () => {
    const peru = idx('Peru');
    const brazil = feedback(geo, idx('Brazil'), peru);
    expect(brazil.border).toBe(true);
    expect(brazil.band.id).toBe('fire');
    expect(brazil.dir).toBe(6); // Peru is west of Brazil
    const usa = feedback(geo, idx('United States'), peru);
    expect(usa.border).toBe(false);
    expect(usa.dir).toBe(3); // southeast
    expect(feedback(geo, peru, peru).correct).toBe(true);
  });
});

describe('matching what you type', () => {
  it('takes names, nicknames, accents and "the"', () => {
    expect(resolveGuess(geo, 'peru')).toBe(idx('Peru'));
    expect(resolveGuess(geo, '  The Netherlands ')).toBe(idx('Netherlands'));
    expect(resolveGuess(geo, 'USA')).toBe(idx('United States'));
    expect(resolveGuess(geo, 'england')).toBe(idx('United Kingdom'));
    expect(resolveGuess(geo, "Côte d'Ivoire")).toBe(idx('Ivory Coast'));
    expect(resolveGuess(geo, 'narnia')).toBe(-1);
    expect(resolveGuess(geo, '')).toBe(-1);
  });

  it('suggests by start of name or word, skipping guesses', () => {
    expect(suggest(geo, 'bra').map((i) => geo.countries[i].n)).toContain('Brazil');
    expect(suggest(geo, 'korea').map((i) => geo.countries[i].n)).toEqual(expect.arrayContaining(['South Korea', 'North Korea']));
    expect(suggest(geo, 'bra', [idx('Brazil')]).map((i) => geo.countries[i].n)).not.toContain('Brazil');
    expect(suggest(geo, 'a', [], 5)).toHaveLength(5);
  });
});

describe('data', () => {
  it('has outlines, centers and real neighbors', () => {
    const answers = geo.countries.filter((c) => c.a);
    expect(answers.length).toBeGreaterThan(100);
    for (const c of answers) expect(c.s.startsWith('M')).toBe(true);
    for (const c of geo.countries) {
      expect(c.c[0]).toBeGreaterThanOrEqual(-180);
      expect(c.c[1]).toBeLessThanOrEqual(90);
      for (const n of c.nb) expect(geo.countries[n].nb).toContain(geo.countries.indexOf(c));
    }
    expect(geo.countries[idx('France')].nb).toContain(idx('Spain'));
    expect(new Set(geo.countries.map((c) => c.n)).size).toBe(geo.countries.length);
  });

  it('puts every answer on the world map', () => {
    const mapped = new Set(geo.map.map((m) => m.i));
    geo.countries.forEach((c, i) => { if (c.a) expect(mapped.has(i)).toBe(true); });
  });
});

describe('scoring and sharing', () => {
  it('scores guesses plus the hint', () => {
    expect(scoreOf(3, false)).toBe(3);
    expect(scoreOf(3, true)).toBe(4);
    expect(scoreDisplay(1, false, 41)).toBe('1 guess · 00:41');
    expect(scoreDisplay(3, true, 125)).toBe('3 guesses + hint · 02:05');
    expect(scoreDisplay(6, true, 3599).length).toBeLessThanOrEqual(40);
  });

  it('shares heat and arrows, never the country', () => {
    const peru = idx('Peru');
    const rows = [idx('United States'), idx('Brazil'), peru].map((g) => feedback(geo, g, peru));
    const text = buildShareText({ puzzleNumber: 3, rows, won: true, hintUsed: true });
    expect(text).toBe('Roam #3 🧭 3/6 💡\n🟨↘️ 🔥⬅️ 🎯');
    expect(text).not.toMatch(/Peru|Brazil/);
    expect(buildShareText({ puzzleNumber: 3, rows: rows.slice(0, 2), won: false, hintUsed: false }).split('\n')[0]).toBe('Roam #3 🧭 X/6');
  });

  it('numbers puzzles from the epoch', () => {
    expect(puzzleNumberFor('2026-12-22')).toBe(1);
    expect(puzzleNumberFor('2027-01-01')).toBe(11);
  });
});

describe('saved state', () => {
  beforeEach(() => localStorage.clear());
  const base = { dateKey: '2026-12-22', answer: 'Peru', hintUsed: false, elapsedSeconds: 30, winHandled: false };

  it('restores a game in progress by country name', () => {
    saveState({ ...base, guesses: ['Brazil', 'Chile'], gameStatus: 'playing' });
    expect(loadState('2026-12-22', 'Peru', geo).guesses).toEqual([idx('Brazil'), idx('Chile')]);
  });

  it('rejects anything off', () => {
    const bad = [
      { ...base, guesses: ['Brazil'], gameStatus: 'won' }, // status doesn't match
      { ...base, guesses: ['Atlantis'], gameStatus: 'playing' },
      { ...base, guesses: ['Brazil', 'Brazil'], gameStatus: 'playing' },
      { ...base, guesses: ['Peru', 'Chile'], gameStatus: 'won' }, // guessed after winning
      { ...base, guesses: Array(MAX_GUESSES + 1).fill('Chile'), gameStatus: 'lost' },
      { ...base, dateKey: '2026-12-21', guesses: [], gameStatus: 'playing' },
      { ...base, answer: 'Chile', guesses: [], gameStatus: 'playing' },
    ];
    for (const s of bad) { saveState(s); expect(loadState('2026-12-22', 'Peru', geo)).toBe(null); }
    localStorage.setItem(STORAGE_KEY, '{nope');
    expect(loadState('2026-12-22', 'Peru', geo)).toBe(null);
  });
});
