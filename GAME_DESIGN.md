# Roam: Design Doc

**Status**: built 2026-12-22 to replace Sway (lowest rated; its balancing is
basically math). Prototype and notes in `prototype/`. roam.noodlegames.co.

## Core mechanic

- One mystery country a day, the same for everyone (New York day).
- Its outline shows from the start. That is the built-in hint.
- Six guesses. Each guess shows:
  - miles from that country's center to the answer's center
  - an arrow pointing toward the answer (8 directions, great-circle bearing)
  - a heat square
  - "Shares a border" when the two countries touch (counts as 🔥)
- Heat: 🔥 under 500 mi or bordering, 🟥 under 1,500, 🟧 3,000, 🟨 5,000,
  🟦 8,000, 🧊 beyond.
- A world map under the guesses colors each guess by heat; the answer
  lights up when the game ends.
- Hint: first letter of the answer. Costs one point on the score (not a
  guess row).
- Typing suggests countries (start of name or of any word) and knows
  nicknames: USA, US, America, UK, Britain, England, Scotland, Wales,
  Holland, DRC, Congo, Ivory Coast, Czech Republic, Burma, UAE, Korea,
  Turkiye, Swaziland, Cape Verde, East Timor, Vatican, Macedonia.
- Wrong spellings and repeats never cost a guess.

## Scoring

- Score = guesses used + 1 if the hint was used. Lower is better.
- Leaderboard id `roam`: score asc, then seconds asc; min 1, max 7. Wins
  only.
- History text: `3 guesses · 00:41`, `3 guesses + hint · 00:41`, or
  `Out of guesses` (lost). Parsed by hub bestResults.js.
- Stats: Played, Win %, Streak, Best streak, plus a 1-6 guess
  distribution. A loss resets the streak (same as Hunch).
- Timer starts on the first guess and stops at the end.

## Share (text only, spoiler free)

```
Roam #3 🧭 4/6
🟨↘️ 🔥⬅️ 🔥↖️ 🎯
```

Lost: `Roam #3 🧭 X/6`. Hint adds ` 💡` to the first line. Sent through
withLink like every game.

## Data

- `scripts/build-geo.mjs` builds `src/data/geo.json` from Natural Earth
  (`world-atlas`, public domain):
  - 200 guessable countries (tiny territories skipped): name, center,
    neighbors.
  - Outlines (50m detail) for the ~105 answer countries only. Outline =
    main landmass: largest piece plus parts within 800 km, or big parts
    (5%+) within 1,400 km. Drops Alaska, French Guiana, Svalbard, the
    Canaries, Azores, Galapagos. Centered before drawing so Russia, NZ and
    Fiji don't split at the date line. Every outline checked by eye.
  - World map from the lighter 110m set (tiny countries just don't show).
  - Center = center of the main landmass (so France isn't pulled toward
    French Guiana).
- `scripts/schedule.mjs` writes `src/data/puzzles.json`
  (`{ "YYYY-MM-DD": "Country" }`) through 2028-03-31, the shared runway end.
  Seeded shuffle; no repeat within 60 days; never a neighbor of the day
  before. Append-only: existing dates are never changed.
- Answers plugin emits `answers.json` for the hub's yesterday list.

## Look

- Dark, like every game. Verdigris #4fae8f with brass #d4b26e (Sway's old
  colors, free now that Sway is gone; Realm is teal #14b8a6, different).
- Icon: a compass, brass ring with a verdigris and brass needle.

## Retiring Sway

- Hub: Sway out, Roam in (same roster slot in every repo's shareAll.js).
- sway.noodlegames.co: replaced with a small page that forwards to Roam.
- Database: `log_visit` site list gets `roam`; `leaderboard_games` gets a
  `roam` row. Sway history rows stay (harmless).
