// Cartograph: Driftfall Sector — tuning constants and palettes.
// Everything gameplay-related that other modules need lives here; no module
// defines its own magic numbers without a reason.

export const VIEW = { w: 1280, h: 800 };
export const WORLD = { w: 3600, h: 2600 };

export const SHIP = {
  fuelMax: 100,
  hullMax: 100,
  accel: 260,
  maxSpeed: 340,
  drag: 0.55,
  turnRate: 2.6,
  throttleEase: 0.34,
  thrustFuelPerSec: 2.4,
  boostFuelPerSec: 4.0,
  scanRadius: 120,
  scanTimeSec: 2.2,
  invulnSec: 1.2,
  radius: 14,
};

export const SCAN = {
  bleedRate: 0.35, // fraction of scan progress lost per second when E is released
  tickEvery: 0.12, // seconds between scan tick sounds
};

export const HAZARDS = {
  drift: 22,
  contactDamage: 8,
  knockback: 180,
  warnLeadSec: 2.5,
  storms: 9,
  wrecks: 14,
  wreckReach: 14, // extra reach past a wreck's visual radius before it bites
  stormPad: 60, // keep storms this far from the spawn point
};

export const SCORE = {
  surveyCredit: 120,
  sectorClearBonus: 500,
  perKindCredit: { anomaly: 120, wreck: 90, gas: 150, beacon: 40, ruin: 220 },
  wreckCollisionPenalty: 25,
};

export const REFUEL = { amount: 90, contactRange: 70 };

export const PALETTE = {
  void: '#05070d',
  deepField: '#0b1020',
  hull: '#cfd8e3',
  hullTrim: '#5f7891',
  thruster: '#ffb347',
  scan: '#57e6c8',
  scanDim: '#1f5a52',
  fuelOk: '#57e6c8',
  fuelLow: '#ffb347',
  fuelCritical: '#ff5a5a',
  text: '#dfe8f2',
  dim: '#7288a0',
  star: '#8fa3bd',
  starBright: '#e8f1ff',
  storm: '#7a4fd0',
  wreck: '#4a5568',
  gas: '#3fbf8f',
  anomaly: '#57b6e6',
  ruin: '#d07a4f',
  beacon: '#ffd166',
  danger: '#ff5a5a',
};

export const FONT = "'SFMono-Regular', 'Menlo', 'Consolas', 'Liberation Mono', monospace";

export const NAMES = {
  ships: ['MSV Cartograph', 'MSV Pale Meridian', 'MSV Driftline', 'MSV Inkwell', 'MSV Far Tide'],
  sectors: [
    'Driftfall', 'Cinder Shallows', 'Pale Verge', 'Hollow Lantern', 'Gauze Belt',
    'Vantablack Reach', 'Slow Aurora', 'Cinderwake', 'Umbral Stepping-Stones', 'Quiet Ionium',
  ],
  sites: [
    'Anomaly', 'Wreck Field', 'Gas Bloom', 'Relay Beacon', 'Ruin Cluster',
    'Gravity Knot', 'Dust Choir', 'Long Echo', 'Fused Array', 'Deep Chorus',
  ],
};
