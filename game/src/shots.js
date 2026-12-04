// Starlight Frontier — deterministic screenshot scenes.
// ?shot=start|play|harvest|end&seed=N paints one moment of the game and
// sets window.__shotReady. The play and harvest scenes are real play: the
// autopilot flies the ship and the scene presses E exactly as a player
// would, stepping the same simulation the game runs every frame. The end
// scene shows the victory screen from a completed expedition.

import { WORLDS, worldPosition, logEntry, isWon } from './world.js';
import { stepFlight, contextAction } from './flight.js';
import { engageAutopilot } from './autopilot.js';
import { CONFIG } from './config.js';

function fakeInput() {
  return { keys: new Set(), pressed: new Set(), mouseHeld: false };
}

// Step the live simulation for `seconds` of game time, pressing E whenever
// the context action is scan or mine/skim, so the scene earns its log.
function simulate(state, audio, seconds, want) {
  const input = fakeInput();
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) {
    input.keys.clear();
    input.pressed.clear();
    const action = contextAction(state);
    if (action && (action.kind === 'scan' || action.kind === 'mine' || action.kind === 'skim')) {
      input.keys.add('e');
      input.pressed.add('e');
    }
    stepFlight(state, input, audio, 1 / 60);
    if (state.mode !== 'playing') break;
    if (want && want(state)) break;
  }
}

function flyTo(state, audio, worldId, maxSeconds) {
  engageAutopilot(state, worldId);
  const input = fakeInput();
  const steps = Math.round(maxSeconds * 60);
  for (let i = 0; i < steps; i++) {
    input.keys.clear();
    input.pressed.clear();
    const action = contextAction(state);
    if (action && (action.kind === 'scan' || action.kind === 'mine' || action.kind === 'skim')) {
      input.keys.add('e');
      input.pressed.add('e');
    }
    stepFlight(state, input, audio, 1 / 60);
    if (state.mode !== 'playing') break;
    if (!state.autopilot) break; // arrived
  }
}

export function runShotScene(state, audio, shot) {
  state.mode = 'playing';
  if (shot === 'start') {
    // Wide shot: station clear of the title text, star at the frame edge.
    state.shotScale = 0.85;
    state.mode = 'title';
    return;
  }
  if (shot === 'play') {
    // Fly to Aurelia, survey it, then head home — snapshot mid-leg, ship
    // between Aurelia and Port Meridian with both worlds in frame.
    state.shotScale = 0.85;
    flyTo(state, audio, 'aurelia', 30);
    simulate(state, audio, 2, (s) => s.charted.has('aurelia'));
    const aurelia = worldPosition(WORLDS.find((w) => w.id === 'aurelia'));
    engageAutopilot(state, 'meridian');
    simulate(state, audio, 6, (s) => Math.hypot(s.ship.x - aurelia.x, s.ship.y - aurelia.y) > 380);
    return;
  }
  if (shot === 'harvest') {
    // Survey Aurelia on the way, then mine Ferrum until the hold is heavy.
    // Close-up: Ferrum large, ship at its edge, fresh mining particles.
    state.shotScale = 1.5;
    flyTo(state, audio, 'aurelia', 30);
    simulate(state, audio, 2, (s) => s.charted.has('aurelia'));
    flyTo(state, audio, 'ferrum', 40);
    simulate(state, audio, 16, (s) => s.mineralsMined >= 130);
    // Park beside Ferrum again after the drift of mining, so the frame
    // shows the ship at the world it just worked.
    flyTo(state, audio, 'ferrum', 12);
    // A short burst of mining so fresh particles are in the frame.
    simulate(state, audio, 2);
    return;
  }
  if (shot === 'end') {
    // A completed expedition: every body charted, ore goal met, the relic
    // aboard, docked home at Port Meridian.
    state.shotScale = 0.85;
    for (const w of WORLDS) state.charted.add(w.id);
    state.minerals = 64;
    state.mineralsMined = 312;
    state.credits = 148;
    state.relic = true;
    state.salvaged.add('relic');
    state.salvaged.add('vault');
    state.sectorsVisited.add('The Belt Marches');
    state.sectorsVisited.add('Outer Dark');
    state.sector = 'Inner Reach';
    // A real run scores 100 per surveyed world, 150 per anomaly studied,
    // 400 per relic salvaged, 1 per mineral, 500 for the win.
    state.score = WORLDS.reduce((s, w) => s + (w.kind === 'anomaly' ? CONFIG.scoreAnomaly : CONFIG.scoreScan), 0)
      + 312 + 2 * CONFIG.scoreRelic + CONFIG.scoreWin;
    state.clock = 482;
    state.hull = 71;
    state.fuel = 58;
    const station = worldPosition(WORLDS[0]);
    state.ship.x = station.x + 120;
    state.ship.y = station.y + 55;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.docked = true;
    logEntry(state, 'Studied Whisper Nebula — a cloud that hums in radio.');
    logEntry(state, 'Salvaged the Sunken Vault — ancient tech aboard!');
    logEntry(state, 'Surveyed Silent Relic — the Lost Relic sleeps aboard.');
    logEntry(state, 'Salvaged the Lost Relic from the Silent Relic!');
    logEntry(state, 'Ore goal reached — 250 minerals mined.');
    logEntry(state, 'Docked at Port Meridian.');
    logEntry(state, `Expedition complete! Score ${Math.floor(state.score)}.`);
    state.mode = 'won';
    state.winStats = {
      time: state.clock,
      minerals: Math.floor(state.mineralsMined),
      score: Math.floor(state.score),
      hull: Math.floor(state.hull),
    };
    return;
  }
  // Unknown scene: just play the title.
  state.mode = 'title';
}

export const SHOT_NAMES = ['start', 'play', 'harvest', 'end'];
