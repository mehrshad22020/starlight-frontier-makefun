// Starlight Frontier — rendering.
// Everything the player sees: the parallax starfield, the star and its
// worlds, the ship, and the whole interface (resource bar, objectives,
// discovery log, minimap, prompts and the title / win / lose screens).

import { CONFIG, PALETTE } from './config.js';
import { WORLDS, worldPosition, objectives, chartedCount, hullMax } from './world.js';
import { contextAction } from './flight.js';

export function createCamera() {
  return { x: 0, y: 0, scale: 1 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function drawStarfield(ctx, state, cam, width, height) {
  ctx.fillStyle = '#040814';
  ctx.fillRect(0, 0, width, height);
  for (const n of state.scenery.nebulae) {
    const sx = (n.x - cam.x * 0.25) * cam.scale + width / 2;
    const sy = (n.y - cam.y * 0.25) * cam.scale + height / 2;
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r * cam.scale);
    grad.addColorStop(0, n.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, n.r * cam.scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const t = state.clock;
  for (const s of state.scenery.stars) {
    const sx = (s.x - cam.x * s.layer) * cam.scale + width / 2;
    const sy = (s.y - cam.y * s.layer) * cam.scale + height / 2;
    if (sx < -4 || sx > width + 4 || sy < -4 || sy > height + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + s.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#e8f4ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r * cam.scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, cam, width, height, state) {
  const sx = (0 - cam.x) * cam.scale + width / 2;
  const sy = (0 - cam.y) * cam.scale + height / 2;
  const r = CONFIG.starRadius * cam.scale;
  const flare = CONFIG.flareRadius * cam.scale;
  const grad = ctx.createRadialGradient(sx, sy, r * 0.4, sx, sy, flare);
  grad.addColorStop(0, 'rgba(255, 214, 120, 0.55)');
  grad.addColorStop(0.45, 'rgba(255, 150, 60, 0.18)');
  grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, flare, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(sx - r * 0.25, sy - r * 0.25, r * 0.1, sx, sy, r);
  core.addColorStop(0, '#fff6d8');
  core.addColorStop(0.6, '#ffd166');
  core.addColorStop(1, '#ff8c42');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `600 ${Math.max(12, 13 * cam.scale)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('VERIDIA PRIME', sx, sy + r + 20);
  void state;
}

function drawWorld(ctx, world, cam, width, height, state) {
  const p = worldPosition(world);
  const sx = (p.x - cam.x) * cam.scale + width / 2;
  const sy = (p.y - cam.y) * cam.scale + height / 2;
  const r = world.radius * cam.scale;
  if (sx < -r - 120 || sx > width + r + 120 || sy < -r - 120 || sy > height + r + 120) return;

  // Orbit ring.
  ctx.strokeStyle = 'rgba(140, 190, 230, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc((0 - cam.x) * cam.scale + width / 2, (0 - cam.y) * cam.scale + height / 2, world.orbit * cam.scale, 0, Math.PI * 2);
  ctx.stroke();

  if (world.ring) {
    ctx.strokeStyle = 'rgba(220, 200, 240, 0.55)';
    ctx.lineWidth = Math.max(2, 7 * cam.scale);
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 1.7, r * 0.45, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (world.kind === 'anomaly') {
    // An anomaly is no planet: a pulsing diamond in a glow, with the same
    // orbit ring, target marker, charted tick and label as any world.
    const pulse = 0.7 + 0.3 * Math.sin(state.clock * 2.4 + world.orbit * 0.01);
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 2.2);
    glow.addColorStop(0, world.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.35 * pulse;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(state.clock * 0.5);
    ctx.fillStyle = world.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.7, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = world.detail;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else {
  // Lit sphere: bright side toward the star, dark side away.
  const lightAngle = Math.atan2(0 - p.y, 0 - p.x);
  const grad = ctx.createRadialGradient(
    sx + Math.cos(lightAngle) * r * 0.4, sy + Math.sin(lightAngle) * r * 0.4, r * 0.1,
    sx, sy, r,
  );
  grad.addColorStop(0, world.color);
  grad.addColorStop(0.7, world.detail);
  grad.addColorStop(1, '#0a1220');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  // Surface detail: a few darker patches.
  ctx.fillStyle = world.detail;
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 4; i++) {
    const a = (i * 1.7 + world.orbit * 0.01) % (Math.PI * 2);
    ctx.beginPath();
    ctx.arc(sx + Math.cos(a) * r * 0.45, sy + Math.sin(a) * r * 0.4, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  }
  if (world.kind === 'relic') {
    // The derelict: a broken hull, not a planet.
    ctx.strokeStyle = '#d7dee6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - r, sy);
    ctx.lineTo(sx + r * 0.7, sy - r * 0.3);
    ctx.lineTo(sx + r, sy + r * 0.4);
    ctx.stroke();
  }
  // Target marker for the autopilot destination.
  if (state.autopilot === world.id) {
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(sx, sy, r + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Charted tick.
  if (state.charted.has(world.id)) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = `700 ${Math.max(12, 14 * cam.scale)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('✓', sx, sy - r - 8);
  }
  // Name label.
  ctx.fillStyle = state.charted.has(world.id) ? '#d9f2ff' : '#9fc3dd';
  ctx.font = `${Math.max(12, 13 * cam.scale)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(world.name.toUpperCase(), sx, sy + r + 18);
}

function drawAsteroids(ctx, state, cam, width, height) {
  ctx.fillStyle = '#8d7d6b';
  ctx.strokeStyle = '#5d5347';
  for (const rock of state.scenery.asteroids) {
    const sx = (rock.x - cam.x) * cam.scale + width / 2;
    const sy = (rock.y - cam.y) * cam.scale + height / 2;
    if (sx < -30 || sx > width + 30 || sy < -30 || sy > height + 30) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.angle);
    ctx.beginPath();
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = rock.r * cam.scale * (0.75 + ((i * 37) % 10) / 28);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawShip(ctx, state, cam, width, height) {
  const ship = state.ship;
  const sx = (ship.x - cam.x) * cam.scale + width / 2;
  const sy = (ship.y - cam.y) * cam.scale + height / 2;
  // Engine trail.
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ship.trail.forEach((p, i) => {
    const tx = (p.x - cam.x) * cam.scale + width / 2;
    const ty = (p.y - cam.y) * cam.scale + height / 2;
    if (i === 0) ctx.moveTo(tx, ty);
    else ctx.lineTo(tx, ty);
  });
  ctx.stroke();
  // Scan rings.
  for (const ring of state.scanRings) {
    const rx = (ring.x - cam.x) * cam.scale + width / 2;
    const ry = (ring.y - cam.y) * cam.scale + height / 2;
    ctx.strokeStyle = `rgba(125, 255, 176, ${1 - ring.age / 1.2})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rx, ry, (ring.r + ring.age * 260) * cam.scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Particles.
  for (const p of state.particles) {
    const px = (p.x - cam.x) * cam.scale + width / 2;
    const py = (p.y - cam.y) * cam.scale + height / 2;
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(px, py, p.r * cam.scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The SSV Mehrshad: a dart hull with twin wings and a lit canopy.
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#e8f2fa';
  ctx.strokeStyle = '#5f7d99';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#39c5ff';
  ctx.beginPath();
  ctx.arc(6, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(-10, -6);
  ctx.lineTo(-16, 0);
  ctx.lineTo(-10, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Autopilot line to the target.
  if (state.autopilot) {
    const target = WORLDS.find((w) => w.id === state.autopilot);
    if (target) {
      const p = worldPosition(target);
      const tx = (p.x - cam.x) * cam.scale + width / 2;
      const ty = (p.y - cam.y) * cam.scale + height / 2;
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
      ctx.setLineDash([4, 8]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function bar(ctx, x, y, w, label, value, max, color) {
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 10);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x + 52, y, w - 52, 12, 6);
  ctx.fill();
  ctx.fillStyle = color;
  const frac = Math.max(0, Math.min(1, value / max));
  if (frac > 0) {
    roundRect(ctx, x + 52, y, (w - 52) * frac, 12, 6);
    ctx.fill();
  }
  // The value sits on the bar's right end: dark ink on a full bright bar,
  // light ink on the dark track.
  ctx.fillStyle = frac > 0.8 ? '#0a2036' : PALETTE.hudText;
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.floor(value)), x + w, y + 10);
}

function drawHud(ctx, state, width) {
  drawPanel(ctx, 10, 10, 320, 132);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SSV MEHRSHAD', 22, 30);
  bar(ctx, 22, 40, 296, 'FUEL', state.fuel, CONFIG.fuelMax, state.fuel < 25 ? PALETTE.bad : '#39c5ff');
  bar(ctx, 22, 58, 296, 'HULL', state.hull, hullMax(state), state.hull < 30 ? PALETTE.bad : PALETTE.good);
  bar(ctx, 22, 76, 296, 'ORE', state.minerals, CONFIG.mineralsGoal, PALETTE.accent);
  const mm = String(Math.floor(state.clock / 60)).padStart(2, '0');
  const ss = String(Math.floor(state.clock % 60)).padStart(2, '0');
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Credits ${state.credits}    Score ${Math.floor(state.score)}    ${state.sector}`, 22, 110);
  ctx.fillText(`Relic ${state.relic ? '✓ recovered' : '— not found'}    Time ${mm}:${ss}`, 22, 128);
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (ctx.measureText(`${text.slice(0, mid)}…`).width <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return `${text.slice(0, lo)}…`;
}

function drawObjectives(ctx, state) {
  const list = objectives(state);
  drawPanel(ctx, 10, 152, 320, 26 + list.length * 20);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('EXPEDITION OBJECTIVES', 22, 172);
  ctx.font = '12px system-ui, sans-serif';
  list.forEach((o, i) => {
    ctx.fillStyle = o.done ? PALETTE.good : PALETTE.hudText;
    ctx.fillText(`${o.done ? '✓' : '○'}  ${o.label}`, 22, 192 + i * 20);
  });
}

function drawLog(ctx, state, width) {
  const lines = state.log.slice(0, 6);
  const h = 30 + lines.length * 18;
  drawPanel(ctx, width - 510, 10, 500, h);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', width - 498, 30);
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  lines.forEach((entry, i) => {
    ctx.fillStyle = i === 0 ? PALETTE.hudText : PALETTE.hudDim;
    ctx.fillText(fitText(ctx, `${entry.time}  ${entry.text}`, 476), width - 498, 50 + i * 18);
  });
}

function drawMinimap(ctx, state, width, height) {
  const size = 150;
  const x0 = width - size - 12;
  const y0 = height - size - 12;
  const scale = size / 6200;
  drawPanel(ctx, x0 - 6, y0 - 6, size + 12, size + 12);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, size, size);
  ctx.clip();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(x0 + size / 2, y0 + size / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,190,230,0.25)';
  ctx.beginPath();
  ctx.arc(x0 + size / 2, y0 + size / 2, 1480 * scale, 0, Math.PI * 2);
  ctx.arc(x0 + size / 2, y0 + size / 2, 1720 * scale, 0, Math.PI * 2);
  ctx.stroke();
  for (const w of WORLDS) {
    const p = worldPosition(w);
    ctx.fillStyle = state.charted.has(w.id) ? PALETTE.good : w.color;
    ctx.beginPath();
    ctx.arc(x0 + size / 2 + p.x * scale, y0 + size / 2 + p.y * scale, w.id === 'meridian' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0 + size / 2 + state.ship.x * scale, y0 + size / 2 + state.ship.y * scale, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VERIDIA REACH', x0 + size / 2, y0 - 12);
}

function drawPrompt(ctx, state, width, height) {
  const action = contextAction(state);
  const y = height - 44;
  let text = '';
  if (state.docked) {
    text = 'DOCKED — [1] sell ore  [2] fuel 10cr  [3] repair 15cr  [4] engine 40cr  [5] plating 30cr  [6] laser 35cr  [E] launch';
  } else if (action) {
    const verb = { scan: 'Scan', mine: 'Mine', skim: 'Skim fuel', salvage: 'Salvage', dock: 'Dock' }[action.kind];
    text = `[E] ${verb}: ${action.world.name} — ${action.world.blurb}`;
  } else if (state.autopilot) {
    const target = WORLDS.find((w) => w.id === state.autopilot);
    text = `Autopilot: flying to ${target ? target.name : 'target'} — any thrust key takes over.`;
  } else {
    text = 'WASD / arrows fly · hold mouse to steer · click a world to fly there · T autopilot · E interact';
  }
  ctx.font = '13px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 28;
  drawPanel(ctx, (width - w) / 2, y - 18, w, 30);
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'center';
  ctx.fillText(text, width / 2, y + 2);
  if (state.message && state.clock < state.messageUntil) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(state.message, width / 2, y - 30);
  }
}

function drawTitle(ctx, state, width, height) {
  ctx.fillStyle = 'rgba(3, 8, 18, 0.55)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 58px system-ui, sans-serif';
  ctx.fillText('STARLIGHT FRONTIER', width / 2, height / 2 - 90);
  ctx.fillStyle = '#d9f2ff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Chart the Veridia Reach — survey 15 worlds across 3 sectors,', width / 2, height / 2 - 40);
  ctx.fillText('study 3 anomalies, mine 250 ore, recover the Lost Relic, and bring the SSV Mehrshad home.', width / 2, height / 2 - 12);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — fly      Mouse — steer & click a world      E — scan / mine / dock', width / 2, height / 2 + 34);
  ctx.fillText('T — autopilot      Space — brake      P — pause      M — mute', width / 2, height / 2 + 60);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px system-ui, sans-serif';
  const pulse = 0.6 + 0.4 * Math.sin(state.clock * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('Press ENTER or click to launch', width / 2, height / 2 + 108);
  ctx.globalAlpha = 1;
}

function drawEnd(ctx, state, width, height) {
  ctx.fillStyle = 'rgba(3, 8, 18, 0.72)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  if (state.mode === 'won') {
    ctx.fillStyle = PALETTE.good;
    ctx.font = '700 52px system-ui, sans-serif';
    ctx.fillText('EXPEDITION COMPLETE', width / 2, height / 2 - 90);
    ctx.fillStyle = '#d9f2ff';
    ctx.font = '19px system-ui, sans-serif';
    const s = state.winStats || { time: state.clock, minerals: 0, score: 0, hull: 0 };
    ctx.fillText(`All ${WORLDS.length} bodies charted · ${s.minerals} minerals mined · Lost Relic recovered`, width / 2, height / 2 - 40);
    ctx.fillText(`Mission time ${Math.floor(s.time / 60)}:${String(Math.floor(s.time % 60)).padStart(2, '0')} · Hull ${s.hull}% · Final score ${s.score}`, width / 2, height / 2 - 10);
  } else {
    ctx.fillStyle = PALETTE.bad;
    ctx.font = '700 52px system-ui, sans-serif';
    ctx.fillText('EXPEDITION LOST', width / 2, height / 2 - 90);
    ctx.fillStyle = '#d9f2ff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(`The SSV Mehrshad ${state.loseReason}.`, width / 2, height / 2 - 40);
    ctx.fillText(`${chartedCount(state)}/${WORLDS.length} bodies charted · ${Math.floor(state.mineralsMined)} minerals mined · Score ${Math.floor(state.score)}`, width / 2, height / 2 - 10);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to fly again', width / 2, height / 2 + 52);
}

// Title / end screens: the camera sits off the station so Port Meridian
// (and the ship parked beside it) lands clear of the centred text block,
// bottom-left of the frame. Screen pixels; divided by cam.scale at use.
export const TITLE_FOCUS_OFFSET = { x: 255, y: -195 };

export function render(ctx, state, cam, width, height) {
  // Camera follows the ship (title / end screens keep the station in view,
  // offset so it sits clear of the text block).
  const station = worldPosition(WORLDS[0]);
  const focus = state.mode === 'title' || state.mode === 'won' || state.mode === 'lost'
    ? { x: station.x + TITLE_FOCUS_OFFSET.x / cam.scale, y: station.y + TITLE_FOCUS_OFFSET.y / cam.scale }
    : state.ship;
  cam.x += (focus.x - cam.x) * 0.12;
  cam.y += (focus.y - cam.y) * 0.12;

  drawStarfield(ctx, state, cam, width, height);
  drawStar(ctx, cam, width, height, state);
  for (const w of WORLDS) drawWorld(ctx, w, cam, width, height, state);
  drawAsteroids(ctx, state, cam, width, height);
  drawShip(ctx, state, cam, width, height);

  if (state.mode === 'playing' || state.mode === 'paused') {
    drawHud(ctx, state, width);
    drawObjectives(ctx, state);
    drawLog(ctx, state, width);
    drawMinimap(ctx, state, width, height);
    drawPrompt(ctx, state, width, height);
    if (state.mode === 'paused') {
      ctx.fillStyle = 'rgba(3, 8, 18, 0.6)';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 40px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', width / 2, height / 2);
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillText('Press P to resume', width / 2, height / 2 + 36);
    }
  } else if (state.mode === 'title') {
    drawTitle(ctx, state, width, height);
  } else {
    drawEnd(ctx, state, width, height);
  }
}
