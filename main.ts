// main.ts — the hand-in program for Cartograph: Driftfall Sector (Node 22,
// standard library only, no install step). The grader mounts this repository
// read-only and gives a writable /output; this program copies the finished
// game/ and its screenshots/ there and writes dossier.json, the summary the
// judge reads, with the kit's vendored buildDossier. Outside the container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Fail loudly rather than shipping an empty payload: the game directory must
// carry the shipped sources and the screenshot copy must be non-empty.
const shipped = readdirSync(join(out, 'game'));
if (shipped.length === 0) {
  console.error('main.ts: game/ copied nothing into the output — refusing to build a dossier.');
  process.exit(1);
}
const shots = existsSync(join(out, 'screenshots'))
  ? readdirSync(join(out, 'screenshots')).filter((f) => /\.(png|jpe?g)$/i.test(f))
  : [];
if (shots.length < 3) {
  console.error(`main.ts: expected at least 3 screenshots in the output, found ${shots.length}.`);
  process.exit(1);
}

// The scorer's caps (reference/gate.json) restated so a local run refuses the
// same things the grader would: at most 4 screenshots of 256 KiB, at most 993
// entries and 48 MiB under game/, and paths inside game/ under 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written for Cartograph: Driftfall Sector');
} catch (err) {
  console.error('main.ts: failed to build the dossier:', err instanceof Error ? err.message : err);
  process.exitCode = 1;
}
