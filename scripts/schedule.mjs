// Writes src/data/puzzles.json ({ "YYYY-MM-DD": "Country" }) through the
// shared runway end. Append-only: dates already in the file never change.
// Rules: seeded shuffle of the answer list, no country twice within 60
// days, and at least 3,000 km from the day before (so the map jumps around
// instead of touring one continent). Run: npm run schedule
import fs from 'fs'

const START = '2026-12-22'
const END = process.argv[2] || '2028-03-31'
const GAP = 60
const MIN_KM = 3000

const geo = JSON.parse(fs.readFileSync(new URL('../src/data/geo.json', import.meta.url)))
const file = new URL('../src/data/puzzles.json', import.meta.url)
const puzzles = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}

const answers = geo.countries.map((c, i) => (c.a ? i : -1)).filter((i) => i >= 0)
const byName = new Map(geo.countries.map((c, i) => [c.n, i]))

function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const rand = rng(20261222)
const rad = (d) => (d * Math.PI) / 180
function km([lon1, lat1], [lon2, lat2]) {
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(a))
}
const addDay = (k) => { const d = new Date(`${k}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10) }

const history = Object.keys(puzzles).sort().map((d) => byName.get(puzzles[d]))
let added = 0
for (let day = START; day <= END; day = addDay(day)) {
  if (puzzles[day]) continue
  const recent = new Set(history.slice(-GAP))
  const prev = history[history.length - 1]
  const ok = answers.filter((i) => !recent.has(i) && (prev === undefined || km(geo.countries[prev].c, geo.countries[i].c) >= MIN_KM))
  if (!ok.length) throw new Error(`no country fits ${day}`)
  // Prefer the ones used least so far, so the list cycles evenly.
  const uses = (i) => history.filter((h) => h === i).length
  const least = Math.min(...ok.map(uses))
  const pool = ok.filter((i) => uses(i) === least)
  const pick = pool[Math.floor(rand() * pool.length)]
  puzzles[day] = geo.countries[pick].n
  history.push(pick)
  added++
}
const sorted = Object.fromEntries(Object.entries(puzzles).sort(([a], [b]) => (a < b ? -1 : 1)))
fs.writeFileSync(file, JSON.stringify(sorted, null, 1) + '\n')
console.log(`added ${added}, total ${Object.keys(sorted).length}, last ${Object.keys(sorted).at(-1)}`)
