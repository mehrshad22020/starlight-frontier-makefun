// Starlight Frontier — entry point: canvas, game loop and top-level input.
// Owns the animation frame, the camera, the title / pause / restart flow
// and the ?shot= screenshot scenes; the flight simulation lives in
// flight.js and all drawing in render.js.

import { CONFIG } from './config.js';
import { newExpedition, nextTarget, WORLDS, worldPosition, logEntry } from './world.js';
import { createInput, keyPressed, endFrame } from './input.js';
import { createAudio, playClick } from './audio.js';
import { stepFlight } from './flight.js';
import { render, createCamera, TITLE_FOCUS_OFFSET } from './render.js';
import { engageAutopilot, disengageAutopilot } from './autopilot.js';
import { runShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

let state = newExpedition(seed);
const audio = createAudio();
const input = createInput(canvas);
const cam = createCamera();
cam.x = worldPosition(WORLDS[0]).x;
cam.y = worldPosition(WORLDS[0]).y;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function startRun() {
  const keepSeed = state.seed;
  state = newExpedition(keepSeed);
  state.mode = 'playing';
  logEntry(state, 'Expedition launched from Port Meridian.');
  logEntry(state, 'Objective: chart 15, mine 250 ore, find the Relic.');
  playClick(audio);
}

function worldAt(screenX, screenY) {
  const wx = (screenX - canvas.width / 2) / cam.scale + cam.x;
  const wy = (screenY - canvas.height / 2) / cam.scale + cam.y;
  let best = null;
  let bestDist = Infinity;
  for (const w of WORLDS) {
    const p = worldPosition(w);
    const d = Math.hypot(p.x - wx, p.y - wy) - w.radius;
    if (d < bestDist) { bestDist = d; best = w; }
  }
  return bestDist < 60 ? best : null;
}

function handleGlobalKeys() {
  if (keyPressed(input, 'm')) {
    audio.muted = !audio.muted;
  }
  if (state.mode === 'title' || state.mode === 'won' || state.mode === 'lost') {
    if (keyPressed(input, 'enter') || input.clicked) startRun();
    return;
  }
  if (keyPressed(input, 'p') || keyPressed(input, 'escape')) {
    state.mode = state.mode === 'paused' ? 'playing' : 'paused';
    playClick(audio);
  }
  if (state.mode !== 'playing') return;
  if (keyPressed(input, 't')) {
    const target = nextTarget(state);
    engageAutopilot(state, target.id);
    playClick(audio);
  }
  if (input.clicked && !state.docked) {
    const world = worldAt(input.clickX, input.clickY);
    if (world) {
      engageAutopilot(state, world.id);
      playClick(audio);
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;

  // Pointer in world space, for mouse steering.
  state.mouse.x = input.mouseX;
  state.mouse.y = input.mouseY;
  state.mouse.held = input.mouseHeld;
  state.mouse.worldX = (input.mouseX - canvas.width / 2) / cam.scale + cam.x;
  state.mouse.worldY = (input.mouseY - canvas.height / 2) / cam.scale + cam.y;

  handleGlobalKeys();
  if (state.mode === 'playing') stepFlight(state, input, audio, dt);
  if (state.mode === 'title' || state.mode === 'won' || state.mode === 'lost') state.clock += dt;

  render(ctx, state, cam, canvas.width, canvas.height);
  endFrame(input);
  if (shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}

if (shot) {
  // Screenshot mode: build the scene from the real simulation, snap the
  // camera onto the ship (or the offset station focus for title / end),
  // apply the scene's zoom, then paint once.
  runShotScene(state, audio, shot);
  cam.scale = state.shotScale ?? 1;
  cam.x = state.ship.x;
  cam.y = state.ship.y;
  if (state.mode === 'title' || state.mode === 'won' || state.mode === 'lost') {
    const station = worldPosition(WORLDS[0]);
    cam.x = station.x + TITLE_FOCUS_OFFSET.x / cam.scale;
    cam.y = station.y + TITLE_FOCUS_OFFSET.y / cam.scale;
  }
  render(ctx, state, cam, canvas.width, canvas.height);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}

// Exposed for smoke tests and debugging: the live expedition state.
window.__game = {
  get state() { return state; },
  startRun,
  station: worldPosition(WORLDS[0]),
  version: 'starlight-frontier-1.0',
};
