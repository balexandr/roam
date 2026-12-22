# Roam

**[roam.noodlegames.co](https://roam.noodlegames.co)** · part of [NoodleGames](https://noodlegames.co)

A daily geography puzzle. Name the mystery country from its outline. Each
guess shows how many miles off you are, which way to go, and how hot you
are. Six guesses; the first-letter hint costs one point.

Rules and data notes: [GAME_DESIGN.md](GAME_DESIGN.md).

## Develop

```bash
npm install
npm run dev
npm test
npm run build:geo   # rebuild src/data/geo.json from Natural Earth
npm run schedule    # extend src/data/puzzles.json (append-only)
```

Country shapes: [Natural Earth](https://www.naturalearthdata.com/) via
`world-atlas` (public domain).
