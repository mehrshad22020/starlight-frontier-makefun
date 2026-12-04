// Starlight Frontier — game configuration.
// Every tunable number for the Veridia Reach lives here so the other
// modules can stay about behaviour, not magic numbers.

export const CONFIG = {
  // Canvas the game draws into (CSS pixels; the page sizes it to the window).
  viewWidth: 1280,
  viewHeight: 720,

  // The ship.
  shipRadius: 14,
  thrustAccel: 240, // px / s^2
  turnRate: 3.4, // rad / s
  brakeDrag: 0.92, // velocity kept per second while braking
  drag: 0.999, // gentle space drag so the ship never drifts forever
  maxSpeed: 520,
  thrustFuelPerSec: 1.6,
  scanFuelCost: 0.5,

  // Resources.
  fuelMax: 100,
  hullMax: 100,
  fuelStart: 100,
  hullStart: 100,
  mineralsGoal: 250,
  orePrice: 2, // credits per mineral sold at Port Meridian
  fuelPrice: 10, // credits per 25 fuel
  fuelPack: 25,
  repairPrice: 15, // credits per 30 hull
  repairPack: 30,

  // Mining / skimming.
  mineRate: 9, // minerals per second while holding E on a minable world
  mineRange: 150, // px from a world's centre to mine it
  skimRate: 7, // fuel per second while holding E at Zephyria
  scanRange: 170, // px from a world's centre to scan it
  dockRange: 130, // px from the station to dock

  // Hazards.
  starRadius: 95,
  flareRadius: 250, // hull damage zone around the star
  flareDamage: 3, // hull per second inside the flare
  asteroidDamage: 6,
  asteroidCount: 44,
  beltInner: 1480,
  beltOuter: 1720,
  outOfFuelGraceSec: 20, // seconds adrift on empty tanks before the run ends

  // Scoring.
  scoreScan: 100,
  scoreAnomaly: 150, // studying an anomaly pays more than a plain survey
  scoreMine: 1, // per mineral
  scoreRelic: 400,
  scoreWin: 500,

  // Ship workshop (bought docked at Port Meridian, keys 4/5/6).
  enginePrice: 40, // per level, max 3: +15% thrust and +8% top speed each
  engineMax: 3,
  platingPrice: 30, // per level, max 3: +30 max hull each
  platingMax: 3,
  platingHull: 30,
  laserPrice: 35, // per level, max 3: +25% mining rate each
  laserMax: 3,

  // Autopilot.
  autopilotArriveDist: 90,
  autopilotBrakeDist: 260,
};

// Colours for the interface and the ship, kept in one place.
export const PALETTE = {
  hudPanel: 'rgba(6, 18, 34, 0.78)',
  hudBorder: 'rgba(120, 200, 255, 0.45)',
  hudText: '#d9f2ff',
  hudDim: '#8fb8d4',
  accent: '#ffd166',
  good: '#7dffb0',
  bad: '#ff7d7d',
  warn: '#ffb347',
};
