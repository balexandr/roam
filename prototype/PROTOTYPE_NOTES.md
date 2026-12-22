# Roam: Design Doc

**Status**: prototype only (2026-12-22), `prototype.html` + `data.js`
(built by `build.mjs`). Pitched as a Sway replacement after Crumbs was
rejected and Ember was parked. Name not checked yet.

## Core mechanic

- Mystery country a day. Its outline is shown from the start (the
  built-in hint).
- Six guesses. Each shows miles away (center to center), an arrow pointing
  toward the answer, and a heat square. Countries that touch the answer say
  "Shares a border" and count as 🔥.
- Heat: 🔥 under 500 mi or bordering, 🟥 1,500, 🟧 3,000, 🟨 5,000, 🟦 8,000,
  🧊 beyond.
- World map under the guesses colors each guess by heat; the answer lights
  up at the end.
- Hint button: first letter (marked 💡 in the share).
- Typing suggests countries (prefix or word match) plus common nicknames
  (USA, UK, England, Holland, Burma, DRC, UAE, Czech Republic, Turkiye).

## Data

- Natural Earth via `world-atlas` 50m (public domain), `topojson-client`
  for borders/neighbors, `d3-geo` for projections.
- 200 countries you can guess (tiny territories skipped). 105 well-known
  ones can be the answer.
- Outline = main landmass: the largest piece plus parts within 800 km, or
  big parts (5%+) within 1,400 km. Drops Alaska, French Guiana, Svalbard,
  the Canaries, Azores, Galapagos. Each outline is centered before drawing
  so Russia, NZ and Fiji don't split at the date line. All 105 checked.

## Share (text only)

```
Roam Dec 22 🧭
4/6
🟨↘️ 🔥⬅️ 🔥↖️ 🎯
```

## Ideas for later

- US states mode or a states-only week.
- Real build: one answer list per day, picked so the same continent
  doesn't repeat back to back.
