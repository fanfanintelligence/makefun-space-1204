// Hand-in program: stage game/ + screenshots/ into the output dir, then build the dossier.
// Run: node --experimental-strip-types main.ts   (MAKEFUN_OUTPUT_DIR defaults to /output)
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });

// Stage the playable game bundle.
const stagedGame = join(outDir, 'game');
cpSync(join(repoRoot, 'game'), stagedGame, { recursive: true });
const gameFiles = readdirSync(join(stagedGame, 'src'), { recursive: true }).filter((f) => typeof f === 'string');
if (gameFiles.length === 0) {
  console.error('main.ts: staged game/ is empty — nothing to hand in');
  process.exit(1);
}

// Stage the screenshots (created here so a fresh clone always has the dir).
const stagedShots = join(outDir, 'screenshots');
mkdirSync(stagedShots, { recursive: true });
const shotNames = existsSync(join(repoRoot, 'screenshots')) ? readdirSync(join(repoRoot, 'screenshots')) : [];
const shots = shotNames.filter((name) => /\.(png|jpe?g|webp)$/i.test(name)).sort();
for (const name of shots) cpSync(join(repoRoot, 'screenshots', name), join(stagedShots, name));

const caps: DossierCaps = {
  text_max_bytes: 256 * 1024,
  screenshots: { max: 8, max_bytes: 2 * 1024 * 1024 },
};

const title = 'Cartograph: Driftfall Sector';
const pitch =
  'Fuel is the clock. Fly a survey ship through a drifting hazard field, hold E on anomalies to ' +
  'chart them for credits, and reach the jump gate before the tanks run dry.';
const controls = ['WASD move', 'Shift thrust', 'E scan', 'TAB chart', 'ESC pause'];
const hud = [
  'fuel bar (top-left)',
  'credits + sector name (top-right)',
  'scan progress ring (near crosshair)',
  'mission objective line (bottom)',
];
const objective = 'Survey every anomaly in the sector and reach the jump gate before fuel runs out.';

const notes = {
  title,
  pitch,
  controls,
  hud,
  objective,
  screenshots: shots,
  demoUrl: 'index.html?demo=1&t=12',
};
writeFileSync(join(outDir, 'dossier.note.json'), JSON.stringify(notes, null, 2));

const bytes = buildDossier(outDir, caps);
writeFileSync(join(outDir, 'dossier.json'), bytes);
console.log(`dossier.json written: ${bytes.length} bytes, ${gameFiles.length} game files, ${shots.length} screenshots`);
