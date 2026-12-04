// config.js — every tuning number, palette entry and name table the game reads.
// One place to balance Cartograph: Driftfall Sector without hunting through systems.

export const VIEW = { width: 1280, height: 800 };

export const WORLD = {
  width: 3600,
  height: 2600,
  starLayerCount: 3,
  nebulaBlobMin: 5,
  nebulaBlobMax: 9,
};

export const SHIP = {
  accel: 420,           // px/s^2 under thrust
  turnRate: 2.6,        // rad/s under A/D or Q/E
  drag: 0.22,           // gentle space drag so flight stays controllable
  maxSpeed: 560,
  boostMultiplier: 1.9,
  boostFuelPerSec: 10,
  thrustFuelPerSec: 3.5,
  fuelMax: 200,
  hullMax: 100,
  invulnAfterHitSec: 0.9,
  scanRadius: 260,
  scanTimeSec: 1.4,
  respawnFuelBonus: 90,
};

export const SCORING = {
  perDiscovery: 250,
  rarityBonus: { common: 0, uncommon: 150, rare: 400, legendary: 900 },
  perSectorCleared: 1500,
  perFuelLeftOnExit: 12,
};

export const SITES = {
  planetMin: 5,
  planetMax: 8,
  asteroidMin: 4,
  asteroidMax: 7,
  derelictMin: 1,
  derelictMax: 2,
  buoyMin: 3,
  buoyMax: 5,
  minSpacing: 300,
};

export const HAZARDS = {
  flareEverySecMin: 26,
  flareEverySecMax: 44,
  flareWarnSec: 4.2,
  flareDamagePerSec: 16,
  asteroidDriftSpeed: 26,
  asteroidDamage: 8,
};

export const PALETTE = {
  ink: '#05070f',
  deep: '#0a1020',
  hull: '#cfd9e6',
  hullShade: '#7e8ba0',
  accent: '#55e6c1',
  warn: '#ffb454',
  danger: '#ff5d6c',
  text: '#e8f0f8',
  dim: '#8ba3bd',
  fuel: '#5ad1ff',
  fuelLow: '#ff8f6b',
  log: 'rgba(10, 18, 34, 0.78)',
  grid: 'rgba(90, 209, 255, 0.06)',
};

export const SECTOR_NAMES = [
  'Driftfall Verge', 'Ashen Veil', 'Cinder Steps', 'Pale Lantern',
  'Hollow Tide', 'Vitreous Reach', 'Ninefold Deep', 'Umbral Ledger',
];

export const WORLD_NAMES = [
  'Thessaly', 'Orken', 'Vellum', 'Mara', 'Cindral', 'Perrin', 'Aosch',
  'Ibium', 'Nyx', 'Tolmen', 'Sable', 'Ferrous', 'Calder', 'Wren', 'Orrin',
];

export const WORLD_SUFFIXES = ['I', 'II', 'III', 'IV', 'V', 'Minor', 'Major', 'Last'];

export const DISCOVERY_TAGS = [
  'ammonia seas', 'glass rain storms', 'a ring of wrecked probes', 'tidally locked ember fields',
  'singing magnetic poles', 'frozen methane delta', 'orbital guano terraces',
  'a planet-sized scratch', 'dust spirals of unknown origin', 'radioactive auroras',
  'crushed moonlets in the rings', 'a wind that smells of iron in the spectrograph',
];

export const DERELICT_LOGS = [
  'salvaged manifest: crew evacuated, no distress beacon logged',
  'salvaged beacon: "do not trust the quiet here" — last entry',
  'salvaged hull plate: etched with 219 tally marks',
  'salvaged fuel cells: hull scored by micrometeoroid bloom',
  'salvaged chart core: half a sector the Guild never filed',
];

export const OBJECTIVE_TEXT =
  'Scan every point of interest, then reach the warp beacon when it wakes.';

export const DEMO = {
  fixedSeed: 0xA11CE,
  defaultSeconds: 45,
};

export const AUDIO = {
  masterGain: 0.5,
  enabledDefault: true,
};
