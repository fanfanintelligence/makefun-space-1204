# Cartograph: Driftfall Sector

A zero-dependency 2D canvas space-exploration game built for the
[make.fun "Make the best space exploration game"](https://make.fun/c/best-space-exploration-game-20261204-1200)
competition.

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun)

You are the survey cutter **MV Quill**, charting the Driftfall Verge sector:
fly between procedurally generated planets, asteroid shoals, derelicts and
fuel buoys, hold `SPACE` to survey each point of interest, manage fuel and
hull against drifting rock and flare storms, and reach the warp beacon once
the whole sector is charted.

## Run it

No build step, no dependencies, no network requests at runtime:

```
node main.ts            # grader mode: copies game/ + screenshots/ into /output, writes dossier.json
node serve.ts           # dev server, then open http://localhost:8080/game/index.html
```

Or open `game/index.html` behind any static file server in desktop Chrome.

Deterministic demo/replay: `index.html?demo=1&t=SECONDS` fast-forwards the
autopilot survey; `?shot=play&t=70` paints one held frame for screenshots.

## Controls

| Key | Action |
| --- | --- |
| W | thrust (burns fuel) |
| A / D | rotate |
| Shift | boost (burns more fuel) |
| Space | survey the nearest point of interest inside the scan bubble |
| R | restart |
| M | mute |

## Layout

- `game/` — static files, ES modules, HTML5 canvas (ship, planets, fuel gauge, discovery log)
- `main.ts` — hand-in program (Node 22, stdlib only)
- `vendor/makefun-game.ts` — kit-provided dossier builder, unmodified
- `screenshots/` — four real captures from the demo autopilot
