// Starlight Frontier — navigation autopilot.
// Steers the ship toward a chosen world: point at it, thrust, brake as it
// closes, and cut the engines on arrival. T (or clicking a world) engages
// it; any manual thrust key disengages it.

import { CONFIG } from './config.js';
import { WORLDS, worldPosition } from './world.js';

export function engageAutopilot(state, worldId) {
  state.autopilot = worldId;
}

export function disengageAutopilot(state) {
  state.autopilot = null;
}

// Returns { thrust, turn } for this frame, or null when idle.
// The autopilot never cuts across the star: if the direct line to the
// target passes within 320 px of Veridia Prime, it first flies to a
// detour point 430 px out on the midpoint's radial, then resumes. If the
// ship ever finds itself inside 300 px of the star, it flies straight out.
export function autopilotCommand(state, dt) {
  if (!state.autopilot) return null;
  const world = state.ship;
  const targetWorld = WORLDS.find((w) => w.id === state.autopilot);
  if (!targetWorld) { state.autopilot = null; return null; }
  const target = worldPosition(targetWorld);

  const starDist = Math.hypot(world.x, world.y);
  if (starDist < 300) {
    const away = { x: (world.x / (starDist || 1)) * 430, y: (world.y / (starDist || 1)) * 430 };
    return flyToward(state, away, dt);
  }

  if (state.autopilotDetour) {
    const d = Math.hypot(state.autopilotDetour.x - world.x, state.autopilotDetour.y - world.y);
    if (d < 110) state.autopilotDetour = null;
    else return flyToward(state, state.autopilotDetour, dt);
  }

  const detour = starDetour(world, target);
  if (detour) {
    state.autopilotDetour = detour;
    return flyToward(state, detour, dt);
  }
  // At a minable world with the ore goal still open, or at the gas giant
  // with tanks still to fill, the autopilot holds station instead of
  // calling the arrival: it kills drift and nudges back whenever the ship
  // is pushed out, so E keeps working the world.
  const holdForWork = (targetWorld.kind === 'mine' && state.mineralsMined < CONFIG.mineralsGoal)
    || (targetWorld.kind === 'skim' && state.fuel < CONFIG.fuelMax - 1);
  const cmd = flyToward(state, target, dt, holdForWork);
  if (holdForWork && cmd && cmd.arrived) {
    // Station-keeping burns no fuel: brake the drift out, then nudge back
    // only if the ship has been pushed well off the world.
    const speed = Math.hypot(world.vx, world.vy);
    if (speed > 15) return { thrust: false, turn: 0, brake: true };
    const d = Math.hypot(target.x - world.x, target.y - world.y);
    if (d > 80) {
      const wantAngle = Math.atan2(target.y - world.y, target.x - world.x);
      const turn = shortestTurn(world.angle, wantAngle);
      return { thrust: Math.abs(turn) < 0.9, turn };
    }
    return { thrust: false, turn: 0 };
  }
  return cmd;
}

// A point 430 px from the star on the midpoint radial, when the direct
// line from `from` to `to` would pass within 320 px of the star; null when
// the direct line is safe.
function starDetour(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 ? -(from.x * dx + from.y * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const cx = from.x + dx * t;
  const cy = from.y + dy * t;
  if (Math.hypot(cx, cy) > 320) return null;
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const m = Math.hypot(mx, my);
  if (m > 60) return { x: (mx / m) * 430, y: (my / m) * 430 };
  const pl = Math.hypot(dx, dy) || 1;
  return { x: from.x + (-dy / pl) * 430, y: from.y + (dx / pl) * 430 };
}

function flyToward(state, target, dt, hold) {
  const world = state.ship;
  const dx = target.x - world.x;
  const dy = target.y - world.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(world.vx, world.vy);

  if (dist < CONFIG.autopilotArriveDist && speed < 25) {
    if (!hold) {
      state.autopilot = null;
      state.autopilotDetour = null;
    }
    return { thrust: false, turn: 0, arrived: true };
  }

  // Velocity controller: aim for a speed that shrinks with the distance
  // (fast across the system, gentle on arrival), and thrust only along the
  // gap between the velocity the ship has and the one it wants. The ship
  // then brakes itself by turning around and thrusting, instead of
  // oscillating through the target and burning fuel on every pass.
  const desiredSpeed = Math.min(280, Math.max(0, dist * 0.55));
  const dvx = (dx / (dist || 1)) * desiredSpeed - world.vx;
  const dvy = (dy / (dist || 1)) * desiredSpeed - world.vy;
  const err = Math.hypot(dvx, dvy);
  if (err < 18) return { thrust: false, turn: 0, brake: speed > 60 };
  const wantAngle = Math.atan2(dvy, dvx);
  const turn = shortestTurn(world.angle, wantAngle);
  return { thrust: Math.abs(turn) < 1.0, turn };
}

// Smallest signed turn from `from` to `to`, in (-PI, PI].
export function shortestTurn(from, to) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d <= -Math.PI) d += Math.PI * 2;
  return d;
}
