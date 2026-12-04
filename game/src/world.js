// Starlight Frontier — the Veridia Reach: its star, worlds, belt and the
// expedition state (resources, charting, log, objectives).

import { CONFIG } from './config.js';
import { makeRng, range } from './random.js';

// One entry per place worth reaching. `kind` decides what E does there:
// station = dock & trade, mine = minerals, skim = fuel, relic = salvage,
// scan = chart it and move on.
export const WORLDS = [
  {
    id: 'meridian', name: 'Port Meridian', kind: 'station',
    blurb: 'Home station — sell ore, buy fuel, repair hull.',
    orbit: 430, angle: 0.7, radius: 34,
    color: '#cfe8ff', detail: '#7fb6d9', ring: false,
  },
  {
    id: 'aurelia', name: 'Aurelia', kind: 'mine',
    blurb: 'Desert world — dunes hide rich mineral veins.',
    orbit: 720, angle: 2.2, radius: 46,
    color: '#e8b06a', detail: '#a86f2e', ring: false,
  },
  {
    id: 'thalassa', name: 'Thalassa', kind: 'scan',
    blurb: 'Ocean world — endless blue, storm-wracked seas.',
    orbit: 960, angle: 4.1, radius: 52,
    color: '#3f8fd2', detail: '#1d5a8a', ring: false,
  },
  {
    id: 'ferrum', name: 'Ferrum', kind: 'mine',
    blurb: 'Forge world — iron mountains, best ore in the Reach.',
    orbit: 1260, angle: 5.4, radius: 48,
    color: '#b0563a', detail: '#6e2f1c', ring: false,
  },
  {
    id: 'zephyria', name: 'Zephyria', kind: 'skim',
    blurb: 'Gas giant — skim hydrogen from its cloud tops.',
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
    id: 'verdant', name: 'Verdant', kind: 'mine',
    blurb: 'Jungle world — life under a green canopy.',
    orbit: 2610, angle: 5.1, radius: 50,
    color: '#58b368', detail: '#2a6b3a', ring: false,
  },
  {
    id: 'relic', name: 'Silent Relic', kind: 'relic',
    blurb: 'Derelict ark — the Lost Relic sleeps aboard.',
    orbit: 2920, angle: 0.25, radius: 30,
    color: '#9aa5b1', detail: '#5a6673', ring: false,
  },
];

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
  for (let i = 0; i < 520; i++) {
    stars.push({
      x: range(rng, -3400, 3400),
      y: range(rng, -3400, 3400),
      r: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0, Math.PI * 2),
      layer: rng() < 0.6 ? 0.35 : 0.7,
    });
  }
  const nebulae = [];
  const nebulaColors = ['#173a5e', '#3a1e4d', '#123f33', '#4d2a1e'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: range(rng, -3000, 3000),
      y: range(rng, -3000, 3000),
      r: range(rng, 500, 1100),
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
    score: 0,
    charted: new Set(['meridian']), // home is charted from the start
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
