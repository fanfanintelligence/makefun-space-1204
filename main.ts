// make.fun hand-in for bounty best-space-exploration-game-20261204-1200.
// Copies game/ (and screenshots/ when present) into the output dir, then writes
// dossier.json built by the vendored library. Node 22, stdlib only:
//   node --experimental-strip-types main.ts     (MAKEFUN_OUTPUT_DIR overrides /output)

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The entry manifest: what we hand in, framed the way the brief frames it.
const MANIFEST = {
  title: 'Cartograph: Driftfall Sector',
  tagline: 'Chart an uncharted sector on a failing fuel tank, while hazards drift across your lanes.',
  controls: ['WASD / thrust — fly', 'E — scan', 'J — log', 'C — chart'],
  hud: ['fuel bar', 'scan %', 'credits', 'sector', 'coordinates'],
  objective: 'Scan and chart every reachable system in the Driftfall Sector before the fuel runs out; burn past drifting hazards, cash charts for credits.',
  screenshots: ['game/', '1-start.jpg', '2-play.jpg', '3-scan.jpg', '4-end.jpg'],
};

// The bounty gate's caps (gate.json keys), passed whole so we fail where the scorer fails.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(OUT, { recursive: true });
cpSync(join(ROOT, 'game'), join(OUT, 'game'), { recursive: true });
const entries = readdirSync(join(OUT, 'game'), { recursive: true });
if (entries.length === 0) {
  console.error('main.ts: game/ copy into output is empty — refusing');
  process.exit(1);
}

if (existsSync(join(ROOT, 'screenshots'))) {
  cpSync(join(ROOT, 'screenshots'), join(OUT, 'screenshots'), { recursive: true });
}
const shots = readdirSync(join(OUT, 'screenshots'));
for (const name of MANIFEST.screenshots.slice(1)) {
  if (!shots.includes(name)) {
    console.error(`main.ts: manifest expects screenshots/${name}, not in output`);
    process.exit(1);
  }
}

const bytes = buildDossier(OUT, CAPS);
writeFileSync(join(OUT, 'dossier.json'), bytes);
console.log(`main.ts: ${MANIFEST.title} — ${entries.length} game entries, ${shots.length} screenshots, dossier.json ${bytes.length} bytes -> ${OUT}`);
