// Starlight Frontier — the Veridia Reach: its star, worlds, belt and the
// expedition state (resources, charting, log, objectives).

import { CONFIG } from './config.js';
import { makeRng, range } from './random.js';

// One entry per place worth reaching. `kind` decides what E does there:
// station = dock & trade, mine = minerals, skim = fuel, relic = salvage,
// scan = chart it and move on, anomaly = study it for a bonus.
// The array is the expedition tour: the autopilot visits uncharted worlds
// in this order, so neighbours are close together (short legs, less fuel).
export const WORLDS = [
  {
    id: 'meridian', name: 'Port Meridian', kind: 'station',
    blurb: 'Home station — sell ore, buy fuel, repair hull.',
    orbit: 430, angle: 0.7, radius: 34,
    color: '#cfe8ff', detail: '#7fb6d9', ring: false,
  },
  {
    id: 'gate', name: 'The Shattered Gate', kind: 'anomaly',
    blurb: 'A broken ring — older than the Reach.',
    orbit: 600, angle: 1.5, radius: 22,
    color: '#8fd8ff', detail: '#3a6a8a', ring: false,
  },
  {
    id: 'aurelia', name: 'Aurelia', kind: 'mine',
    blurb: 'Desert world — dunes hide rich veins.',
    orbit: 720, angle: 2.2, radius: 46,
    color: '#e8b06a', detail: '#a86f2e', ring: false,
  },
  {
    id: 'halcyon', name: 'Halcyon', kind: 'skim',
    blurb: 'Ice giant — skim hydrogen aloft.',
    orbit: 880, angle: 3.1, radius: 58,
    color: '#7fc9d8', detail: '#4a8a99', ring: true,
  },
  {
    id: 'cinder', name: 'Cinder', kind: 'scan',
    blurb: 'Volcanic world — rivers of fire.',
    orbit: 1080, angle: 3.3, radius: 40,
    color: '#e06a3a', detail: '#7e3418', ring: false,
  },
  {
    id: 'thalassa', name: 'Thalassa', kind: 'scan',
    blurb: 'Ocean world — endless blue seas.',
    orbit: 960, angle: 4.1, radius: 52,
    color: '#3f8fd2', detail: '#1d5a8a', ring: false,
  },
  {
    id: 'ferrum', name: 'Ferrum', kind: 'mine',
    blurb: 'Forge world — iron mountains, best ore.',
    orbit: 1260, angle: 5.4, radius: 48,
    color: '#b0563a', detail: '#6e2f1c', ring: false,
  },
  {
    id: 'boreas', name: 'Boreas', kind: 'mine',
    blurb: 'Ice world — ore locked in glaciers.',
    orbit: 1450, angle: 0.2, radius: 42,
    color: '#bfe8ff', detail: '#6a9ab0', ring: false,
  },
  {
    id: 'whisper', name: 'Whisper Nebula', kind: 'anomaly',
    blurb: 'A cloud that hums in radio.',
    orbit: 1700, angle: 0.9, radius: 26,
    color: '#c9a8ff', detail: '#6a4a9a', ring: false,
  },
  {
    id: 'zephyria', name: 'Zephyria', kind: 'skim',
    blurb: 'Gas giant — skim hydrogen aloft.',
    orbit: 1920, angle: 1.3, radius: 78,
    color: '#d8b8e8', detail: '#9a6fb0', ring: true,
  },
  {
    id: 'glaciem', name: 'Glaciem', kind: 'mine',
    blurb: 'Ice world — frozen seas over crystal ore.',
    orbit: 2260, angle: 3.4, radius: 44,
    color: '#cfeef7', detail: '#7fb8c9', ring: false,
  },
  {
    id: 'choir', name: 'The Silent Choir', kind: 'anomaly',
    blurb: 'A signal with no source.',
    orbit: 2400, angle: 4.4, radius: 24,
    color: '#9affd8', detail: '#3a8a6a', ring: false,
  },
  {
    id: 'verdant', name: 'Verdant', kind: 'mine',
    blurb: 'Jungle world — life under a green canopy.',
    orbit: 2610, angle: 5.1, radius: 50,
    color: '#58b368', detail: '#2a6b3a', ring: false,
  },
  {
    id: 'vault', name: 'Sunken Vault', kind: 'relic',
    blurb: 'A sealed vault — ancient tech inside.',
    orbit: 2750, angle: 5.7, radius: 26,
    color: '#b8a8d8', detail: '#6a5a8a', ring: false,
  },
  {
    id: 'relic', name: 'Silent Relic', kind: 'relic',
    blurb: 'Derelict ark — the Lost Relic aboard.',
    orbit: 2920, angle: 0.25, radius: 30,
    color: '#9aa5b1', detail: '#5a6673', ring: false,
  },
];

// The Reach is three sectors by distance from Veridia Prime. Cosmetic:
// the HUD names the sector the ship is in and the log notes each entry.
export const SECTORS = [
  { name: 'Inner Reach', maxOrbit: 1200 },
  { name: 'The Belt Marches', maxOrbit: 2100 },
  { name: 'Outer Dark', maxOrbit: Infinity },
];

export function sectorAt(x, y) {
  const r = Math.hypot(x, y);
  for (const s of SECTORS) if (r < s.maxOrbit) return s.name;
  return SECTORS[SECTORS.length - 1].name;
}

export function worldPosition(world) {
  return {
    x: Math.cos(world.angle) * world.orbit,
    y: Math.sin(world.angle) * world.orbit,
  };
}

// Build the static scenery: background stars, nebula blobs and the belt.
export function buildScenery(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 900; i++) {
    stars.push({
      x: range(rng, -3400, 3400),
      y: range(rng, -3400, 3400),
      r: range(rng, 0.8, 3.0),
      twinkle: range(rng, 0, Math.PI * 2),
      layer: rng() < 0.6 ? 0.35 : 0.7,
    });
  }
  const nebulae = [];
  const nebulaColors = ['#21537f', '#542a6e', '#1a5c48', '#6e3d28'];
  for (let i = 0; i < 12; i++) {
    nebulae.push({
      x: range(rng, -3000, 3000),
      y: range(rng, -3000, 3000),
      r: range(rng, 700, 1500),
      color: nebulaColors[i % nebulaColors.length],
    });
  }
  const asteroids = [];
  for (let i = 0; i < CONFIG.asteroidCount; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const d = range(rng, CONFIG.beltInner, CONFIG.beltOuter);
    asteroids.push({
      x: Math.cos(a) * d,
      y: Math.sin(a) * d,
      r: range(rng, 7, 20),
      spin: range(rng, -0.6, 0.6),
      angle: range(rng, 0, Math.PI * 2),
      drift: range(rng, 2, 7) * (rng() < 0.5 ? -1 : 1),
    });
  }
  return { stars, nebulae, asteroids };
}

// Fresh expedition state. `seed` drives the scenery only; the run itself
// is always the same starting position and resources.
export function newExpedition(seed) {
  const station = worldPosition(WORLDS[0]);
  return {
    seed,
    scenery: buildScenery(seed),
    ship: {
      x: station.x + 130,
      y: station.y + 60,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      trail: [],
    },
    fuel: CONFIG.fuelStart,
    hull: CONFIG.hullStart,
    minerals: 0,
    mineralsMined: 0,
    credits: 0,
    relic: false,
    salvaged: new Set(), // relic-world ids already salvaged (Lost Relic + Vault)
    upgrades: { engine: 0, plating: 0, laser: 0 }, // ship workshop levels
    score: 0,
    charted: new Set(['meridian']), // home is charted from the start
    sector: 'Inner Reach',
    sectorsVisited: new Set(['Inner Reach']),
    docked: false,
    autopilot: null, // world id the autopilot is flying to
    mode: 'title', // title | playing | paused | won | lost
    clock: 0,
    outOfFuelTimer: 0,
    log: [],
    particles: [],
    scanRings: [],
    message: '',
    messageUntil: 0,
    loseReason: '',
    winStats: null,
    mouse: { x: 0, y: 0, held: false, worldX: 0, worldY: 0 },
  };
}

export function logEntry(state, text) {
  const mm = String(Math.floor(state.clock / 60)).padStart(2, '0');
  const ss = String(Math.floor(state.clock % 60)).padStart(2, '0');
  state.log.unshift({ time: `${mm}:${ss}`, text });
  if (state.log.length > 40) state.log.length = 40;
}

export function chartedCount(state) {
  return state.charted.size;
}

// Max hull grows with the plating workshop upgrade.
export function hullMax(state) {
  return CONFIG.hullMax + CONFIG.platingHull * state.upgrades.plating;
}

export function nextTarget(state) {
  // The expedition's next job: if the ship is parked at a minable world
  // and the ore goal is still open, stay and work it; otherwise the
  // nearest uncharted world, then the relic, then the ore goal, then home.
  if (state.mineralsMined < CONFIG.mineralsGoal) {
    for (const w of WORLDS) {
      if (w.kind !== 'mine') continue;
      const p = worldPosition(w);
      const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y) - w.radius;
      if (d < CONFIG.mineRange) return w;
    }
  }
  for (const w of WORLDS) {
    if (!state.charted.has(w.id)) return w;
  }
  if (!state.relic) return WORLDS.find((w) => w.id === 'relic');
  if (state.mineralsMined < CONFIG.mineralsGoal) {
    return WORLDS.find((w) => w.id === 'ferrum');
  }
  return WORLDS[0];
}

export function objectives(state) {
  return [
    { done: chartedCount(state) >= WORLDS.length, label: `Chart all ${WORLDS.length} bodies (${chartedCount(state)}/${WORLDS.length})` },
    { done: state.mineralsMined >= CONFIG.mineralsGoal, label: `Mine ${CONFIG.mineralsGoal} minerals (${Math.floor(state.mineralsMined)}/${CONFIG.mineralsGoal})` },
    { done: state.relic, label: 'Recover the Lost Relic' },
    { done: state.mode === 'won', label: 'Dock home at Port Meridian' },
  ];
}

export function isWon(state) {
  return chartedCount(state) >= WORLDS.length
    && state.mineralsMined >= CONFIG.mineralsGoal
    && state.relic;
}
