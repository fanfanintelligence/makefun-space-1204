// Central tuning constants for Cartograph: Driftfall Sector.

export const VIEW = { w: 1280, h: 800 };

export const WORLD = { w: 3600, h: 2600 };

export const SHIP = {
  fuelMax: 200,
  thrustFuelPerSec: 3.5,
  boostFuelPerSec: 10,
  scanRadius: 260,
  scanTimeSec: 1.4,
  accel: 420,
  maxSpeed: 560,
  drag: 0.55,
  turnRate: 2.8,          // rad/s
  throttleEase: 3.2,      // how fast throttle approaches commanded
  hullMax: 100,
  radius: 18,             // collision radius
  invulnSec: 0.8,
  size: 37,               // visual length of delta polygon
};

export const SCAN = {
  bleedRate: 0.55,        // progress lost per second when scanner released
};

export const HAZARDS = {
  flareEverySec: [22, 38],     // gap between flare storms
  flareWarnSec: 2.6,           // telegraph duration before sweep
  flareSweepSpeed: 620,        // px/s band travel
  flareBandWidth: [240, 460],  // px
  flareDamagePerSec: 15,       // hull lost while inside sweeping band
  rockDamage: 9,               // hull lost per asteroid contact
  shoalDriftSpeed: [8, 26],    // px/s rock drift within a shoal
};

export const SCORE = {
  planet: 340,
  shoal: 210,
  derelict: 260,
  buoy: 120,
  beacon: 800,
};

export const REFUEL = { amount: 90, contactRange: 70 };

export const PALETTE = {
  bg: '#05070f',
  starfield: '#9fd8ff',
  teal: '#55e6c1',
  tealDim: 'rgba(85,230,193,0.35)',
  amber: '#ffb454',
  red: '#ff5d73',
  hull: '#e8f2ff',
  text: '#cfe3ee',
  dim: 'rgba(120,160,190,0.55)',
  panel: 'rgba(10,16,30,0.72)',
  modal: 'rgba(6,10,22,0.975)',
};

export const FONT = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

export const NAMES = {
  planet: [
    'Vesper-9', 'Cormorant', 'Halcyon Deep', 'Tallow Star', 'Nine Rivers',
    'Pale Anodyne', 'Kestrel Fall', 'Ossuary Prime', 'Lullaby', 'Ferrous Bloom',
    'Glass Meridian', 'Ashen Tide', 'Quill\'s Rest', 'Umbral Garden', 'Salt Meridian',
    'Cinder Vespers', 'Thistle Void', 'Low Cathedral',
  ],
  shoal: [
    'Miller\'s Shoal', 'The Ribcage', 'Grit Cathedral', 'Slow Rapids',
    'Chaff Belt', 'Widow\'s Gravel', 'The Spilled Bowl', 'Teeth of Halden',
    'Marrow Field', 'The Long Crush',
  ],
  derelict: [
    'MV Pauper\'s Song', 'ISV Kestrel', 'The Quiet Lattice', 'HX-4 "Tidewrack"',
    'Caryatid Wreck', 'The Folded hull', 'Oubliette-7', 'Bell-Rig Wreck',
    'Dustmarked Cutter', 'The Last Perihelion',
  ],
  buoy: [
    'Depot Kite', 'Amber Pin', 'Waypoint Lull', 'Tallow Depot',
    'Ferry Node 12', 'Pit Stop Null', 'Cinder Buoy', 'Hearth Pin',
  ],
  beacon: ['Beacon Anchorite', 'Beacon Vespertine', 'Beacon Lone Harp', 'Beacon Cinderbell'],
  sector: [
    'Driftfall', 'Pale Verge', 'Hollow March', 'Tallow Reach', 'Quiet Fathom',
    'Ashen Clove', 'Umber Sound', 'Ferryman\'s Grief',
  ],
  logTags: {
    planet: [
      'weatherless seas under a borrowed sun',
      'wind-carved canyons, no witnesses',
      'a world the color of old bruises',
      'storm fronts coiled like sleeping rope',
      'ice shelves calving into black water',
      'amber dust suspended above the terminator',
      'volcanic glass plains, mirror-flat',
      'rings of debris casting afternoon shadows',
    ],
    shoal: [
      'stones keeping ancient, slow arguments',
      'a gravel river with nowhere to flow',
      'rocks humming at a pitch below hearing',
      'the leftover rubble of an unfinished moon',
      'drifting ballast from a hundred years ago',
      'metal-flecked stones turning like millwheels',
    ],
    derelict: [
      'hull scoured bright on one side only',
      'cargo bays full of someone\'s patience',
      'a beacon still faithful, still unanswered',
      'pressure scars blooming like frost-flowers',
      'logs end mid-sentence, decades ago',
      'paint peeled to bare alloy, edges still sharp',
    ],
    buoy: [
      'fuel, silence, and a small amber light',
      'someone kept this depot honest',
      'pumps warm, tanks full, no one aboard',
      'the only warm thing for a parsec',
      'a lantern left burning for strangers',
    ],
    beacon: [
      'the gate hums; the next sector opens',
      'anchor light steady across the dark',
    ],
  },
};
