# Cartograph: Driftfall Sector

A zero-dependency browser space-exploration game, built for the make.fun bounty
[best-space-exploration-game-20261204-1200](https://make.fun/c/best-space-exploration-game-20261204-1200).

You are the cartographer aboard a fuel-starved survey ship in the Driftfall Sector.
Fly out on limited fuel, scan what you find, and get back — or burn everything
charting one more system before drifting hazards tear the hull apart.

## Run it

Play in a browser (dev server, no build step):

    node --experimental-strip-types serve.ts      # http://localhost:8123/

Build the hand-in bundle (game/ + screenshots/ + dossier.json) into an output dir:

    MAKEFUN_OUTPUT_DIR=/output node --experimental-strip-types main.ts

Requires Node 22+ and nothing else — no install, no dependencies.

## Controls

- **WASD / thrust** — fly the ship
- **E** — scan the system you are in
- **J** — open the mission log
- **C** — open the sector chart

## HUD

Fuel bar, scan percentage, credits, current sector name, and ship coordinates.

## How it meets the brief

The core loop is exploration under scarcity: every burn spends fuel, every
scanned system raises your chart completion and pays out credits, and drifting
hazards move through the sector making return routes unsafe. Fuel, scan
coverage, credits, hazards and the chart/log together form one economy of
trade-offs — play well and you expand; overreach and the sector keeps you.

## Tech notes

- Zero-dependency HTML5 canvas: hand-written render, camera, input, audio and HUD modules.
- Seeded worldgen (`rng.js`) — the same seed yields the same sector on every machine.
- Deterministic demo mode: `?demo=1&t=SECONDS` runs an autopilot survey, and
  `?shot=NAME&t=SECONDS` captures single frames — the screenshots were made this way.

## Layout

- `game/` — the playable static game (`game/index.html` entry)
- `screenshots/` — four in-game captures (first by name is the cover)
- `main.ts` — hand-in bundler; `serve.ts` — dev static server
- `vendor/makefun-game.ts` — make.fun's canonical dossier library (byte-identical copy)
