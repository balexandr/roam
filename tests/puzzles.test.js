import { describe, it, expect } from 'vitest';
import puzzles from '../src/data/puzzles.json';
import geo from '../src/data/geo.json';
import { milesBetween } from '../src/utils/game';

const days = Object.keys(puzzles).sort();
const byName = new Map(geo.countries.map((c) => [c.n, c]));

describe('daily schedule', () => {
  it('runs every day from launch through the shared runway end', () => {
    expect(days[0]).toBe('2026-12-22');
    expect(days.at(-1)).toBe('2028-03-31');
    for (let k = 1; k < days.length; k++) {
      expect((Date.parse(days[k]) - Date.parse(days[k - 1])) / 86400000).toBe(1);
    }
  });

  it('only uses answer countries that have an outline', () => {
    for (const name of Object.values(puzzles)) {
      expect(byName.get(name)?.a).toBe(1);
      expect(byName.get(name).s.length).toBeGreaterThan(20);
    }
  });

  it('never repeats a country within 60 days', () => {
    days.forEach((d, k) => {
      expect(days.slice(Math.max(0, k - 60), k).map((x) => puzzles[x])).not.toContain(puzzles[d]);
    });
  });

  it('jumps at least 3,000 km between days', () => {
    for (let k = 1; k < days.length; k++) {
      const miles = milesBetween(byName.get(puzzles[days[k - 1]]).c, byName.get(puzzles[days[k]]).c);
      expect(miles * 1.609344).toBeGreaterThanOrEqual(3000);
    }
  });
});
