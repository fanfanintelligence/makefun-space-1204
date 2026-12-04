# Cartograph: Driftfall Sector

A fuel-limited sector survey. You fly a beat-up survey ship into an uncharted sector
where every burn eats fuel, anomalies pay credits once you hold E on them long enough
to scan, and hazards drift through the lanes on their own schedules. The tension is
economic: push deep for the rich anomaly clusters and risk a hull hit with no reserve
to get home, or farm the safe perimeter and turn in a thin chart. Each run is one
sector from a seeded generator, so the map, hazard paths, and anomaly values are
reproducible from the seed alone.

## Run it

```sh
node --experimental-strip-types serve.ts      # then open http://localhost:8123/
PORT=9000 node --experimental-strip-types serve.ts   # pick another port; default is 8123
MAKEFUN_OUTPUT_DIR=out node --experimental-strip-types main.ts   # stage game/ + screenshots/ and build dossier.json
```

Both scripts are plain Node 22 ESM with TypeScript strip-types; zero npm dependencies.

## Controls

| Key | Action |
| --- | --- |
| WASD | Move the survey ship |
| Shift | Afterburner thrust (burns fuel fast) |
| E (hold) | Scan the anomaly under the crosshair |
| TAB | Toggle the chart / survey log |
| ESC | Pause |

## HUD

- **Top-left:** fuel bar — drains with every thrust, empties means adrift.
- **Top-right:** credits banked and the current sector name.
- **Near crosshair:** scan progress ring, filling as the anomaly resolves.
- **Bottom:** one-line mission objective (survey targets remaining, gate status).

## How it answers the brief

- **Exploration loop under fuel pressure:** the fuel bar turns navigation into a
  risk budget; every route is an outbound-plus-return calculation.
- **Procedural seeded sectors:** worldgen derives stars, lanes, anomalies, and hazard
  orbits from one integer seed — same seed, same sector, forever.
- **Scanning rewards:** holding E converts unknown blobs into charted entries and
  credits, and the chart fills in as you work the map.
- **Hazard risk/reward:** drifting hazards punish shortcuts through rich clusters,
  so the best payoffs sit behind the worst traffic.

## Tech notes

- Zero-dependency canvas 2D rendering (no engine, no build step).
- Seeded worldgen: deterministic from a single integer; replayable.
- Deterministic demo mode: `?demo=1&t=SECONDS` runs an autopilot survey from a
  fixed initial state, so screenshots and CI captures are reproducible frame-for-frame.

Bounty: https://make.fun/c/best-space-exploration-game-20261204-1200
