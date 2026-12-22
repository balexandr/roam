// Pure game rules: daily key, numbering, distance and direction between
// countries, heat bands, guess matching, scoring, share text, saved state.
// No React, so it is unit tested directly. See GAME_DESIGN.md.

export const EPOCH = '2026-12-22'; // puzzle #1
export const STORAGE_KEY = 'roam-game-state';
export const MAX_GUESSES = 6;

// Everyone gets the same puzzle on the same calendar day, US Eastern.
export function getTodayKey(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(now);
}

export function puzzleNumberFor(dateKey) {
  return Math.floor((new Date(dateKey) - new Date(EPOCH)) / 86400000) + 1;
}

export function formatTime(seconds) {
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

// ── Geography ─────────────────────────────────────────────

const rad = (d) => (d * Math.PI) / 180;

// Great-circle miles between two [lon, lat] points.
export function milesBetween([lon1, lat1], [lon2, lat2]) {
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2
    + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(a));
}

// Starting compass bearing (0 = north, clockwise) from a to b.
export function bearing([lon1, lat1], [lon2, lat2]) {
  const y = Math.sin(rad(lon2 - lon1)) * Math.cos(rad(lat2));
  const x = Math.cos(rad(lat1)) * Math.sin(rad(lat2)) - Math.sin(rad(lat1)) * Math.cos(rad(lat2)) * Math.cos(rad(lon2 - lon1));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export const ARROWS = ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'];
export const DIRECTIONS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
export const directionIndex = (deg) => Math.round(deg / 45) % 8;

// Heat by distance. A country that shares a border always counts as 🔥.
export const BANDS = [
  { id: 'hit', max: 0, emoji: '🎯', label: 'Found it', color: '#4fae8f' },
  { id: 'fire', max: 500, emoji: '🔥', label: 'On fire', color: '#ef5a3c' },
  { id: 'hot', max: 1500, emoji: '🟥', label: 'Hot', color: '#f0803c' },
  { id: 'warm', max: 3000, emoji: '🟧', label: 'Warm', color: '#e8a644' },
  { id: 'mild', max: 5000, emoji: '🟨', label: 'Mild', color: '#d4c35a' },
  { id: 'cool', max: 8000, emoji: '🟦', label: 'Cool', color: '#4a9fd4' },
  { id: 'cold', max: Infinity, emoji: '🧊', label: 'Cold', color: '#3a6ea8' },
];

export function bandFor(miles, border) {
  if (miles === 0) return BANDS[0];
  if (border) return BANDS[1];
  return BANDS.slice(1).find((b) => miles <= b.max);
}

// What one guess tells you about the answer.
export function feedback(geo, guess, answer) {
  if (guess === answer) return { correct: true, miles: 0, border: false, dir: null, arrow: '', band: BANDS[0] };
  const g = geo.countries[guess];
  const a = geo.countries[answer];
  const miles = Math.round(milesBetween(g.c, a.c));
  const border = g.nb.includes(answer);
  const dir = directionIndex(bearing(g.c, a.c));
  return { correct: false, miles, border, dir, arrow: ARROWS[dir], band: bandFor(miles, border) };
}

// ── Matching what the player types ────────────────────────

export const ALIASES = {
  'usa': 'United States', 'us': 'United States', 'america': 'United States', 'united states of america': 'United States',
  'uk': 'United Kingdom', 'britain': 'United Kingdom', 'great britain': 'United Kingdom', 'england': 'United Kingdom',
  'scotland': 'United Kingdom', 'wales': 'United Kingdom',
  'holland': 'Netherlands', 'drc': 'DR Congo', 'congo': 'Republic of the Congo', "cote d'ivoire": 'Ivory Coast',
  'czech republic': 'Czechia', 'burma': 'Myanmar', 'uae': 'United Arab Emirates', 'korea': 'South Korea',
  'turkiye': 'Turkey', 'swaziland': 'Eswatini', 'cape verde': 'Cabo Verde', 'east timor': 'Timor-Leste',
  'vatican': 'Vatican City', 'macedonia': 'North Macedonia',
};

export const normalize = (text) => String(text || '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim().replace(/^the /, '');

// Index of the country the text names exactly (name or nickname), or -1.
export function resolveGuess(geo, text) {
  const q = normalize(text);
  if (!q) return -1;
  const name = ALIASES[q] ? normalize(ALIASES[q]) : q;
  return geo.countries.findIndex((c) => normalize(c.n) === name);
}

// Up to `limit` suggestions: nicknames and names that start with the text,
// then names with a later word that starts with it. Skips `exclude`.
export function suggest(geo, text, exclude = [], limit = 5) {
  const q = normalize(text);
  if (!q) return [];
  const out = [];
  const add = (i) => { if (i >= 0 && !out.includes(i) && !exclude.includes(i)) out.push(i); };
  for (const [alias, name] of Object.entries(ALIASES)) if (alias.startsWith(q)) add(resolveGuess(geo, name));
  geo.countries.forEach((c, i) => { if (normalize(c.n).startsWith(q)) add(i); });
  geo.countries.forEach((c, i) => { if (normalize(c.n).split(' ').slice(1).some((w) => w.startsWith(q))) add(i); });
  return out.slice(0, limit);
}

// ── Scoring ───────────────────────────────────────────────

// Lower is better: guesses used, plus one for the first-letter hint.
export const scoreOf = (guessCount, hintUsed) => guessCount + (hintUsed ? 1 : 0);

const guessWord = (n) => `${n} guess${n === 1 ? '' : 'es'}`;

// History / leaderboard text, parsed back by the hub's bestResults.js.
export function scoreDisplay(guessCount, hintUsed, elapsedSeconds) {
  return `${guessWord(guessCount)}${hintUsed ? ' + hint' : ''} · ${formatTime(elapsedSeconds)}`;
}

export const TITLES = { 1: 'Bullseye', 2: 'Sharp eye', 3: 'Nicely done', 4: 'Found it', 5: 'Got there', 6: 'Phew' };

// Spoiler-free: heat and arrows only, never the country.
export function buildShareText({ puzzleNumber, rows, won, hintUsed }) {
  const head = `Roam #${puzzleNumber} 🧭 ${won ? rows.length : 'X'}/${MAX_GUESSES}${hintUsed ? ' 💡' : ''}`;
  const trail = rows.map((f) => (f.correct ? '🎯' : `${f.band.emoji}${f.arrow}`)).join(' ');
  return `${head}\n${trail}`;
}

// ── Calendar ──────────────────────────────────────────────

// Calendar arithmetic on YYYY-MM-DD keys (noon UTC dodges DST edges).
export function addDays(dateKey, n) {
  const d = new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Offset of New York wall time from UTC at instant `ms`, in ms (e.g. -5h).
function etOffsetMs(ms) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', hourCycle: 'h23',
      year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    }).formatToParts(new Date(ms)).map((p) => [p.type, Number(p.value)]),
  );
  const wall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return wall - Math.floor(ms / 1000) * 1000;
}

// Time until the next puzzle: the next midnight in New York, wherever the
// viewer is. DST switches happen at 2am, so midnight is never ambiguous.
export function msUntilNextEtMidnight(now = new Date()) {
  const [y, m, d] = addDays(getTodayKey(now), 1).split('-').map(Number);
  const wallMidnight = Date.UTC(y, m - 1, d);
  let t = wallMidnight - etOffsetMs(wallMidnight);
  t = wallMidnight - etOffsetMs(t);
  return t - now.getTime();
}

// ── Saved state ───────────────────────────────────────────

const isCount = (v) => Number.isInteger(v) && v >= 0;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Guesses are saved by country name, so a data rebuild never scrambles a
// game in progress. Today's save for this exact answer, normalized, or
// null when anything is off.
export function loadState(dateKey, answerName, geo) {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch { return null; }
  if (!isObject(saved) || saved.dateKey !== dateKey || saved.answer !== answerName) return null;
  const { guesses = [], hintUsed = false, elapsedSeconds = 0, gameStatus = 'playing', winHandled } = saved;
  if (!Array.isArray(guesses) || guesses.length > MAX_GUESSES || typeof hintUsed !== 'boolean' || !isCount(elapsedSeconds)) return null;
  const ids = guesses.map((n) => geo.countries.findIndex((c) => c.n === n));
  if (ids.some((i) => i < 0) || new Set(ids).size !== ids.length) return null;
  const answer = geo.countries.findIndex((c) => c.n === answerName);
  const won = ids.includes(answer);
  if (won && ids[ids.length - 1] !== answer) return null;
  const status = won ? 'won' : ids.length === MAX_GUESSES ? 'lost' : 'playing';
  if (gameStatus !== status) return null;
  return {
    guesses: ids, hintUsed, elapsedSeconds, gameStatus: status,
    winHandled: typeof winHandled === 'boolean' ? winHandled : status !== 'playing',
  };
}

export function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}
