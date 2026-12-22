// @vitest-environment jsdom
// Full-app checks: guessing through the UI, nicknames and suggestions,
// repeats and unknown names, the hint, winning and losing firing their
// side effects once, reloads, and a corrupt save.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, act, fireEvent, cleanup } from '@testing-library/react';
import puzzles from '../src/data/puzzles.json';
import geo from '../src/data/geo.json';
import { STORAGE_KEY } from '../src/utils/game';

vi.mock('../src/lib/history', () => ({ recordHistory: vi.fn() }));
vi.mock('../src/utils/leaderboard', async (orig) => ({
  ...(await orig()),
  fetchTodayBoard: vi.fn(() => Promise.resolve({ rows: [], config: null })),
}));
vi.mock('../src/utils/shareAll', async (orig) => ({ ...(await orig()), recordTodayShare: vi.fn() }));

const { default: App } = await import('../src/App');
const { recordHistory } = await import('../src/lib/history');
const { recordTodayShare } = await import('../src/utils/shareAll');

const DAY = '2026-12-22';
const ANSWER = puzzles[DAY];
const answerIdx = geo.countries.findIndex((c) => c.n === ANSWER);
// Six wrong guesses, none the answer.
const WRONG = geo.countries.filter((c, i) => i !== answerIdx).slice(0, 6).map((c) => c.n);
const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY));

async function mount() {
  render(<App />);
  await act(async () => { await vi.dynamicImportSettled?.(); await Promise.resolve(); });
  await screen.findByRole('img', { name: 'Outline of the mystery country' });
}
function type(text) {
  const input = screen.getByLabelText('Guess a country');
  act(() => { fireEvent.change(input, { target: { value: text } }); });
  act(() => { fireEvent.submit(input.closest('form')); });
}
const rowNames = () => screen.getByRole('list', { name: 'Your guesses' }).querySelectorAll('li:not([aria-hidden])');

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('roam-how-to-play-seen', '1');
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date(`${DAY}T15:00:00Z`));
  window.matchMedia ||= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  vi.clearAllMocks();
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('Roam app', () => {
  it('shows the outline and six empty rows', async () => {
    await mount();
    expect(screen.getByRole('img', { name: 'Outline of the mystery country' })).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Your guesses' }).children).toHaveLength(6);
  });

  it('takes a guess and says how far and which way', async () => {
    await mount();
    type(WRONG[0]);
    expect(rowNames()).toHaveLength(1);
    expect(rowNames()[0].getAttribute('aria-label')).toMatch(new RegExp(`^${WRONG[0]}: [\\d,]+ miles, head \\w+`));
    expect(saved().guesses).toEqual([WRONG[0]]);
  });

  it("doesn't charge for repeats or unknown names", async () => {
    await mount();
    type(WRONG[0]);
    type(WRONG[0]);
    expect(screen.getByText(`You already guessed ${WRONG[0]}.`)).toBeTruthy();
    type('Narnia');
    expect(screen.getByText('"Narnia" isn\'t on the country list.')).toBeTruthy();
    expect(rowNames()).toHaveLength(1);
  });

  it('picks the highlighted suggestion on Enter', async () => {
    await mount();
    const target = WRONG.find((n) => n.length > 5);
    const input = screen.getByLabelText('Guess a country');
    act(() => { fireEvent.focus(input); fireEvent.change(input, { target: { value: target.slice(0, 4) } }); });
    expect(screen.getByRole('listbox').textContent).toContain(target);
    const options = screen.getAllByRole('option').map((o) => o.textContent);
    act(() => { fireEvent.submit(input.closest('form')); });
    expect(saved().guesses).toEqual([options[0]]);
  });

  it('shows the first letter as a hint', async () => {
    await mount();
    act(() => { fireEvent.click(screen.getByRole('button', { name: /Show the first letter/ })); });
    expect(screen.getByText(ANSWER[0], { selector: 'b' })).toBeTruthy();
    expect(saved().hintUsed).toBe(true);
  });

  it('wins once, records everything once, and survives a reload', async () => {
    await mount();
    type(WRONG[0]);
    type(ANSWER);
    expect(saved().gameStatus).toBe('won');
    expect(screen.queryByLabelText('Guess a country')).toBe(null);
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(screen.getByText(/Nicely done|Sharp eye/)).toBeTruthy();
    expect(recordTodayShare).toHaveBeenCalledTimes(1);
    expect(recordTodayShare.mock.calls[0][2]).toMatch(/^Roam #1 🧭 2\/6\n/);
    expect(recordTodayShare.mock.calls[0][2]).not.toContain(ANSWER);
    expect(recordHistory).toHaveBeenCalledWith('roam', 'won', expect.stringMatching(/^2 guesses · \d\d:\d\d$/));
    cleanup();
    await mount();
    expect(screen.queryByLabelText('Guess a country')).toBe(null);
    expect(recordTodayShare).toHaveBeenCalledTimes(1);
    expect(JSON.parse(localStorage.getItem('roam-stats')).gamesWon).toBe(1);
  });

  it('loses after six misses and reveals the answer', async () => {
    await mount();
    WRONG.forEach(type);
    expect(saved().gameStatus).toBe('lost');
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(screen.getByText('The trail went cold')).toBeTruthy();
    expect(recordHistory).toHaveBeenCalledWith('roam', 'lost', 'Out of guesses');
    expect(recordTodayShare.mock.calls[0][2]).toMatch(/^Roam #1 🧭 X\/6/);
  });

  it('starts fresh over a corrupt save', async () => {
    localStorage.setItem(STORAGE_KEY, '{"dateKey":"2026-12-22","answer":"' + ANSWER + '","guesses":["Atlantis"]}');
    await mount();
    expect(rowNames()).toHaveLength(0);
  });
});
