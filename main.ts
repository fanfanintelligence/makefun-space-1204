// make.fun hand-in entrypoint: copies game/ + screenshots/ into the output
// dir, then writes dossier.json from the inline manifest via vendor helper.
import { cpSync, mkdirSync, existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(OUT, { recursive: true });

const gameDst = join(OUT, 'game');
cpSync(join(ROOT, 'game'), gameDst, { recursive: true });

if (existsSync(join(ROOT, 'screenshots'))) {
  cpSync(join(ROOT, 'screenshots'), join(OUT, 'screenshots'), { recursive: true });
}

// Manifest for this hand-in, defined inline.
const manifest = {
  title: 'Cartograph: Driftfall Sector',
  tagline: 'Chart an uncharted sector on limited fuel while drifting hazards close in.',
  controls: [
    'WASD / thrust: pilot the survey ship',
    'E: scan nearby anomalies',
    'J: open the survey log',
    'C: open the sector chart',
  ],
  hud: ['fuel bar', 'scan %', 'credits', 'sector', 'coordinates'],
  objective: 'Map the Driftfall Sector before fuel runs out: scan every anomaly, dodge drifting hazards, and bank survey credits.',
  screenshots: ['game/', '1-start.jpg', '2-play.jpg', '3-scan.jpg', '4-end.jpg'],
};

const caps: DossierCaps = {
  text_max_bytes: 2 * 1024 * 1024,
  screenshots: { max: 4, max_bytes: 1024 * 1024 },
};

const copied = readdirSync(gameDst, { recursive: true });
if (copied.length === 0) {
  console.error('game/ copy is empty — aborting');
  process.exit(1);
}

const dossier = { manifest, ...JSON.parse(new TextDecoder().decode(buildDossier(OUT, caps))) };
writeFileSync(join(OUT, 'dossier.json'), JSON.stringify(dossier, null, 2) + '\n');
console.log(`dossier.json written to ${OUT} (${copied.length} game files copied)`);
