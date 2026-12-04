// Starlight Frontier — flight simulation.
// One fixed step of the game: steering, thrust and drift, scanning, mining,
// skimming, salvage, docking and trade, the star's flare and the asteroid
// belt, and the win / lose conditions.

import { CONFIG } from './config.js';
import { WORLDS, worldPosition, logEntry, isWon, chartedCount, sectorAt, hullMax } from './world.js';
import { autopilotCommand, disengageAutopilot, shortestTurn } from './autopilot.js';
import { playScan, playPickup, playDock, playAlarm, playWin, playLose } from './audio.js';

export function nearestWorld(state, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const w of WORLDS) {
    const p = worldPosition(w);
    const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y) - w.radius;
    if (d < bestDist) { bestDist = d; best = { world: w, pos: p, dist: d }; }
  }
  return best;
}

// What E would do right now, for the context prompt.
export function contextAction(state) {
  if (state.mode !== 'playing' || state.docked) return null;
  const near = nearestWorld(state, Math.max(CONFIG.scanRange, CONFIG.mineRange) + 40);
  if (!near) return null;
  const w = near.world;
  if (w.kind === 'station' && near.dist < CONFIG.dockRange) return { kind: 'dock', world: w };
  if (w.kind === 'relic' && !state.salvaged.has(w.id) && near.dist < CONFIG.scanRange) return { kind: 'salvage', world: w };
  // Scan first, before any work action: an uncharted world must be charted
  // the moment E is held in range. (Mine/skim used to win over scan inside
  // their shorter range, so a world could be worked but never charted —
  // the ship then sat at it forever with the autopilot re-targeting it.)
  if (!state.charted.has(w.id) && near.dist < CONFIG.scanRange) return { kind: 'scan', world: w };
  if (w.kind === 'skim' && near.dist < CONFIG.mineRange) return { kind: 'skim', world: w };
  if (w.kind === 'mine' && near.dist < CONFIG.mineRange) return { kind: 'mine', world: w };
  return null;
}

function spawnParticles(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = Math.random() * speed;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.5 + Math.random() * 0.5,
      age: 0,
      color,
      r: 1.5 + Math.random() * 2.5,
    });
  }
}

function flashMessage(state, text) {
  state.message = text;
  state.messageUntil = state.clock + 3;
}

function surveyWorld(state, world, audio) {
  state.charted.add(world.id);
  const anomaly = world.kind === 'anomaly';
  const pts = anomaly ? CONFIG.scoreAnomaly : CONFIG.scoreScan;
  state.score += pts;
  state.scanRings.push({ x: worldPosition(world).x, y: worldPosition(world).y, r: world.radius, age: 0 });
  logEntry(state, anomaly ? `Studied ${world.name} — ${world.blurb}` : `Surveyed ${world.name} — ${world.blurb}`);
  flashMessage(state, `${anomaly ? 'Anomaly studied' : 'Charted'} ${world.name}  (+${pts})`);
  playScan(audio);
}

function mineWorld(state, world, dt, audio) {
  const gained = CONFIG.mineRate * (1 + 0.25 * state.upgrades.laser) * dt;
  state.minerals += gained;
  state.mineralsMined += gained;
  state.score += CONFIG.scoreMine * gained;
  const p = worldPosition(world);
  const a = Math.atan2(state.ship.y - p.y, state.ship.x - p.x);
  spawnParticles(state, p.x + Math.cos(a) * (world.radius + 6), p.y + Math.sin(a) * (world.radius + 6), '#ffd166', 2, 60);
  if (Math.random() < dt * 2) playPickup(audio);
  if (state.mineralsMined >= CONFIG.mineralsGoal && !state.oreGoalLogged) {
    state.oreGoalLogged = true;
    logEntry(state, `Ore goal reached — ${CONFIG.mineralsGoal} minerals mined.`);
  }
}

function skimFuel(state, world, dt, audio) {
  const gained = CONFIG.skimRate * dt;
  const before = state.fuel;
  state.fuel = Math.min(CONFIG.fuelMax, state.fuel + gained);
  if (state.fuel - before > 0) {
    const p = worldPosition(world);
    spawnParticles(state, state.ship.x, state.ship.y, '#b8a8ff', 2, 50);
    if (Math.random() < dt) playPickup(audio);
  }
}

function salvageRelic(state, world, audio) {
  state.salvaged.add(world.id);
  // Only the Lost Relic (id 'relic') counts toward the expedition goal;
  // the Sunken Vault is a bonus salvage worth the same score.
  if (world.id === 'relic') state.relic = true;
  state.score += CONFIG.scoreRelic;
  logEntry(state, world.id === 'relic'
    ? `Salvaged the Lost Relic from the ${world.name}!`
    : `Salvaged the ${world.name} — ancient tech aboard!`);
  flashMessage(state, `${world.name} salvaged  (+${CONFIG.scoreRelic})`);
  spawnParticles(state, state.ship.x, state.ship.y, '#7dffb0', 40, 140);
  playWin(audio);
}

function dockAtStation(state, world, audio) {
  state.docked = true;
  state.ship.vx = 0;
  state.ship.vy = 0;
  disengageAutopilot(state);
  logEntry(state, `Docked at ${world.name}.`);
  flashMessage(state, 'Docked — 1 sell ore · 2 buy fuel · 3 repair · E launch');
  playDock(audio);
  if (isWon(state)) winRun(state, audio);
}

function winRun(state, audio) {
  state.mode = 'won';
  state.score += CONFIG.scoreWin;
  state.winStats = {
    time: state.clock,
    minerals: Math.floor(state.mineralsMined),
    score: Math.floor(state.score),
    hull: Math.floor(state.hull),
  };
  logEntry(state, `Expedition complete! Score ${Math.floor(state.score)}.`);
  playWin(audio);
}

function loseRun(state, reason, audio) {
  state.mode = 'lost';
  state.loseReason = reason;
  logEntry(state, `Expedition lost — ${reason}.`);
  playLose(audio);
}

function trade(state, key, audio) {
  if (key === '1') {
    if (state.minerals < 1) { flashMessage(state, 'No ore to sell.'); return; }
    const earned = Math.floor(state.minerals) * CONFIG.orePrice;
    state.credits += earned;
    logEntry(state, `Sold ${Math.floor(state.minerals)} ore for ${earned} credits.`);
    state.minerals = 0;
    playPickup(audio);
  } else if (key === '2') {
    if (state.credits < CONFIG.fuelPrice) { flashMessage(state, `Fuel costs ${CONFIG.fuelPrice} credits.`); return; }
    if (state.fuel >= CONFIG.fuelMax) { flashMessage(state, 'Tanks already full.'); return; }
    state.credits -= CONFIG.fuelPrice;
    state.fuel = Math.min(CONFIG.fuelMax, state.fuel + CONFIG.fuelPack);
    logEntry(state, `Bought ${CONFIG.fuelPack} fuel for ${CONFIG.fuelPrice} credits.`);
    playDock(audio);
  } else if (key === '3') {
    if (state.credits < CONFIG.repairPrice) { flashMessage(state, `Repairs cost ${CONFIG.repairPrice} credits.`); return; }
    if (state.hull >= hullMax(state)) { flashMessage(state, 'Hull already at full strength.'); return; }
    state.credits -= CONFIG.repairPrice;
    state.hull = Math.min(hullMax(state), state.hull + CONFIG.repairPack);
    logEntry(state, `Repaired ${CONFIG.repairPack} hull for ${CONFIG.repairPrice} credits.`);
    playDock(audio);
  } else if (key === '4' || key === '5' || key === '6') {
    // Ship workshop: engine tune, hull plating, mining laser.
    const spec = key === '4'
      ? { name: 'Engine tune', price: CONFIG.enginePrice, max: CONFIG.engineMax, level: state.upgrades.engine }
      : key === '5'
        ? { name: 'Hull plating', price: CONFIG.platingPrice, max: CONFIG.platingMax, level: state.upgrades.plating }
        : { name: 'Mining laser', price: CONFIG.laserPrice, max: CONFIG.laserMax, level: state.upgrades.laser };
    if (spec.level >= spec.max) { flashMessage(state, `${spec.name} already maxed out.`); return; }
    if (state.credits < spec.price) { flashMessage(state, `${spec.name} costs ${spec.price} credits.`); return; }
    state.credits -= spec.price;
    if (key === '4') state.upgrades.engine += 1;
    else if (key === '5') { state.upgrades.plating += 1; state.hull += CONFIG.platingHull; }
    else state.upgrades.laser += 1;
    logEntry(state, `Workshop: ${spec.name} level ${spec.level + 1} fitted for ${spec.price} credits.`);
    flashMessage(state, `${spec.name} fitted — level ${spec.level + 1}.`);
    playDock(audio);
  }
}

export function stepFlight(state, input, audio, dt) {
  const ship = state.ship;
  state.clock += dt;

  // --- steering ---------------------------------------------------------
  let turn = 0;
  let thrust = false;
  let brake = false;
  const manual = input.keys.has('w') || input.keys.has('arrowup')
    || input.keys.has('a') || input.keys.has('arrowleft')
    || input.keys.has('d') || input.keys.has('arrowright')
    || input.keys.has(' ') || input.mouseHeld;
  if (manual && state.autopilot) disengageAutopilot(state);

  if (state.autopilot) {
    const cmd = autopilotCommand(state, dt);
    if (cmd) {
      turn = cmd.turn;
      thrust = cmd.thrust;
      brake = !!cmd.brake;
      if (cmd.arrived) flashMessage(state, 'Arrived — press E to work this world.');
    }
  } else if (!state.docked) {
    if (input.keys.has('a') || input.keys.has('arrowleft')) turn -= 1;
    if (input.keys.has('d') || input.keys.has('arrowright')) turn += 1;
    thrust = input.keys.has('w') || input.keys.has('arrowup');
    brake = input.keys.has(' ');
    if (input.mouseHeld) {
      const want = Math.atan2(state.mouse.worldY - ship.y, state.mouse.worldX - ship.x);
      turn = shortestTurn(ship.angle, want) * 1.6;
      thrust = Math.abs(shortestTurn(ship.angle, want)) < 1.2;
    }
  }

  if (!state.docked) {
    ship.angle += turn * CONFIG.turnRate * dt;
    if (thrust && state.fuel > 0) {
      const accel = CONFIG.thrustAccel * (1 + 0.15 * state.upgrades.engine);
      ship.vx += Math.cos(ship.angle) * accel * dt;
      ship.vy += Math.sin(ship.angle) * accel * dt;
      state.fuel = Math.max(0, state.fuel - CONFIG.thrustFuelPerSec * dt);
      spawnParticles(state,
        ship.x - Math.cos(ship.angle) * 16,
        ship.y - Math.sin(ship.angle) * 16,
        '#ffb347', 2, 40);
    }
    if (brake) {
      ship.vx *= Math.pow(CONFIG.brakeDrag, dt * 60);
      ship.vy *= Math.pow(CONFIG.brakeDrag, dt * 60);
    }
    const maxSpeed = CONFIG.maxSpeed * (1 + 0.08 * state.upgrades.engine);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > maxSpeed) {
      ship.vx = (ship.vx / speed) * maxSpeed;
      ship.vy = (ship.vy / speed) * maxSpeed;
    }
    ship.vx *= Math.pow(CONFIG.drag, dt * 60);
    ship.vy *= Math.pow(CONFIG.drag, dt * 60);
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // Engine trail.
    ship.trail.push({ x: ship.x, y: ship.y });
    if (ship.trail.length > 26) ship.trail.shift();
  }

  // --- context action (E) ----------------------------------------------
  const action = contextAction(state);
  if (input.keys.has('e') && action && !state.docked) {
    if (action.kind === 'scan') {
      surveyWorld(state, action.world, audio);
      state.fuel = Math.max(0, state.fuel - CONFIG.scanFuelCost);
    } else if (action.kind === 'mine') {
      mineWorld(state, action.world, dt, audio);
    } else if (action.kind === 'skim') {
      skimFuel(state, action.world, dt, audio);
    }
  }
  if (input.pressed.has('e') && action && !state.docked) {
    if (action.kind === 'salvage') salvageRelic(state, action.world, audio);
    if (action.kind === 'dock') {
      dockAtStation(state, action.world, audio);
      input.pressed.delete('e'); // the same press must not launch again
    }
  }
  // Launch from the dock. The same press must not dock the ship again in
  // the same frame — the station is still in range.
  if (state.docked && input.pressed.has('e')) {
    state.docked = false;
    input.pressed.delete('e');
    flashMessage(state, 'Launched — safe travels, Captain.');
    playDock(audio);
  }
  if (state.docked) {
    for (const k of ['1', '2', '3', '4', '5', '6']) {
      if (input.pressed.has(k)) trade(state, k, audio);
    }
  }

  // --- sectors ----------------------------------------------------------
  // Crossing into a new sector of the Reach is worth a log line.
  const sector = sectorAt(ship.x, ship.y);
  if (sector !== state.sector) {
    state.sector = sector;
    if (!state.sectorsVisited.has(sector)) {
      state.sectorsVisited.add(sector);
      logEntry(state, `Entered the ${sector}.`);
    }
  }

  // --- hazards ----------------------------------------------------------
  const starDist = Math.hypot(ship.x, ship.y);
  if (starDist < CONFIG.flareRadius) {
    state.hull -= CONFIG.flareDamage * dt;
    if (Math.random() < dt * 1.5) {
      flashMessage(state, 'WARNING — stellar flare! Hull taking damage.');
      playAlarm(audio);
    }
  }
  for (const rock of state.scenery.asteroids) {
    rock.angle += rock.spin * dt;
    const a = Math.atan2(rock.y, rock.x) + (rock.drift * dt) / Math.max(Math.hypot(rock.x, rock.y), 1);
    const d = Math.hypot(rock.x, rock.y);
    rock.x = Math.cos(a) * d;
    rock.y = Math.sin(a) * d;
    const hit = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (hit < rock.r + CONFIG.shipRadius && !state.docked) {
      state.hull -= CONFIG.asteroidDamage;
      const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
      ship.vx += Math.cos(push) * 160;
      ship.vy += Math.sin(push) * 160;
      rock.x -= Math.cos(push) * 30;
      rock.y -= Math.sin(push) * 30;
      logEntry(state, `Asteroid strike! Hull ${Math.max(0, Math.floor(state.hull))}.`);
      spawnParticles(state, ship.x, ship.y, '#ff7d7d', 14, 120);
      playAlarm(audio);
    }
  }

  // --- fuel / hull -------------------------------------------------------
  if (state.fuel <= 0) {
    state.outOfFuelTimer += dt;
    if (state.outOfFuelTimer > 1 && Math.random() < dt * 0.4) {
      flashMessage(state, `Out of fuel — adrift! ${Math.ceil(CONFIG.outOfFuelGraceSec - state.outOfFuelTimer)}s left.`);
    }
    if (state.outOfFuelTimer >= CONFIG.outOfFuelGraceSec) {
      loseRun(state, 'ran out of fuel adrift in the dark', audio);
      return;
    }
  } else {
    state.outOfFuelTimer = 0;
  }
  if (state.hull <= 0) {
    state.hull = 0;
    loseRun(state, 'hull breached', audio);
    return;
  }

  // --- particles & scan rings -------------------------------------------
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const r of state.scanRings) r.age += dt;
  state.scanRings = state.scanRings.filter((r) => r.age < 1.2);

  // Keep a world from sitting inside the flare: nothing to do here, the
  // layout already keeps Port Meridian well outside it.
  void chartedCount;
}
