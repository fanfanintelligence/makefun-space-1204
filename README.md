# Cartograph: Driftfall Sector

A zero-dependency, canvas-based space-exploration game built for the make.fun
bounty **best-space-exploration-game-20261204-1200**:
https://make.fun/c/best-space-exploration-game-20261204-1200

You fly a survey ship into the uncharted Driftfall Sector with a finite fuel
load. Chart the sector, scan its anomalies, survive drifting hazards, and get
your survey credits banked before the tanks run dry.

## How to run

Dev server (serves `game/` on http://localhost:8123, override with `PORT`):

    node --experimental-strip-types serve.ts

Hand-in build (copies `game/` and `screenshots/` into the output dir and
writes `dossier.json`; output dir = `MAKEFUN_OUTPUT_DIR`, default `/output`):

    node --experimental-strip-types main.ts

Requires Node >= 22. No dependencies, no build step, no npm install.

## Controls

- **WASD / thrust** — pilot the survey ship
- **E** — scan nearby anomalies
- **J** — open the survey log
- **C** — open the sector chart

## HUD

Fuel bar, scan percentage, credits, current sector, and coordinates.

## How it meets the brief

The core loop is fuel-limited sector charting: every burn costs fuel, every
anomaly scanned raises the sector's scan percentage and pays survey credits,
and drifting hazards punish careless flight. The log records what you have
found; the chart shows what is left to explore.

## Tech notes

- Zero-dependency canvas rendering; runs from plain static files.
- Seeded worldgen (`?seed=N`): sectors, sites, nebulae, and starfields are
  all derived from the seed.
- Deterministic demo mode: `?demo=1&t=SECONDS` runs the autopilot from a
  fixed state so the same URL always replays the same flight (used to
  capture the screenshots).
