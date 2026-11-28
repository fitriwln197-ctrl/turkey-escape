// Gobble Dash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of scrolling that make one metre of escape distance. */
export const METER_PX = 24;

/** The forest gate: reach this many metres and the turkey escapes. */
export const GOAL_METRES = 1000;

export const PLAYER = {
  width: 64,
  height: 58,
  duckHeight: 36,
  jumpVel: 980,
  gravity: 2600,
  invulnerable: 1.5,
};

export const LIVES = 3;

/** The farmer's gap (pixels behind the turkey) and how it moves. */
export const FARMER = {
  gapStart: 220,
  gapMax: 260,
  catchGap: 30,
  spottedGap: 90,
  cleanGain: 5, // px per second while running clean
  hideGain: 26, // px per second while hidden in a haystack
  stumbleLoss: 45,
  hitLoss: 30,
  cornGain: 8,
};

export const FIRE = {
  width: 46,
  flameHeight: 88,
  telegraph: 0.5, // smoke warning before the jet fires
  burn: 1.3,
  cool: 0.9,
};

export const THROWN_KNIFE = {
  width: 42,
  height: 14,
  /** Height of the blade's centre above the ground: ducking clears it. */
  yAboveGround: 46,
  extraSpeed: 260,
};

export const SWING_BLADE = {
  pivotY: 110,
  /** Tip dips to y=570: a standing turkey is clipped, a ducking one clears it. */
  length: 460,
  maxAngle: 0.85, // radians each side of vertical
  period: 1.6, // seconds per full swing
  tipRadius: 20,
};

export const HAYSTACK = { width: 130, height: 72 };

export const CORN = { size: 26, points: 10 };

/** Spawn pacing per stage: seconds between hazard spawns and corn spawns. */
export const STAGES = [
  {
    name: 'Farmyard',
    from: 0,
    speed: 300,
    hazardInterval: 1.15,
    cornInterval: 1.15,
    hayInterval: 6.5,
    sky: '#f6b352',
    skyTop: '#e8873a',
    ground: '#8a5a2b',
    groundTop: '#a9713a',
    far: '#c97e33',
  },
  {
    name: 'Barn',
    from: 300,
    speed: 350,
    hazardInterval: 0.95,
    cornInterval: 1.05,
    hayInterval: 5.5,
    sky: '#7a4a26',
    skyTop: '#5d3a1e',
    ground: '#6b4423',
    groundTop: '#8a5a30',
    far: '#4c3016',
  },
  {
    name: 'Kitchen',
    from: 650,
    speed: 420,
    hazardInterval: 0.78,
    cornInterval: 1.0,
    hayInterval: 5.0,
    sky: '#e8d9b0',
    skyTop: '#d9c48f',
    ground: '#9c6b4f',
    groundTop: '#b0805e',
    far: '#7a5238',
  },
];

export const PALETTE = {
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d20',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c97e33'],
  turkeyHead: '#e8e2d5',
  turkeyBeak: '#e8a33c',
  wattle: '#e5534b',
  farmerShirt: '#3f6fb5',
  farmerPants: '#5a4632',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9c48f',
  fire: ['#f2c94c', '#ef8f2e', '#e5534b'],
  knife: '#c9ced6',
  knifeHandle: '#7a4a26',
  corn: '#f2c94c',
  cornHusk: '#7fae4c',
  hay: '#e8c96a',
  hayDark: '#c9a83f',
  panel: 'rgba(43, 24, 10, 0.82)',
  text: '#fff3d6',
  muted: '#d9c48f',
  danger: '#ff5a3c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
