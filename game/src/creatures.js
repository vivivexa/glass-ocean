// creatures.js — glass eels: translucent predators of the dark zones.
// They drift until the rover's lamp or hull comes close, then chase.
// Contact tears the hull and throws the rover clear.

import { HAZARDS, SITES } from './config.js';
import { G, pushLog, showToast } from './state.js';
import { applyKnockback } from './rover-physics.js';
import { damageHull } from './oxygen.js';
import { playBite } from './audio.js';

const EEL_HOMES = [
  { x: 2600, y: 1180 }, { x: 3450, y: 1300 }, { x: 4400, y: 1200 },
  { x: 4880, y: 1280 }, { x: 5200, y: 1420 }, { x: 5600, y: 1500 },
  { x: 1800, y: 1240 }, { x: 3950, y: 1380 },
];

export function spawnEels() {
  G.eels = EEL_HOMES.map((h, i) => ({
    id: i,
    homeX: h.x, homeY: h.y,
    x: h.x + (G.rng() - 0.5) * 160, y: h.y + (G.rng() - 0.5) * 120,
    vx: 0, vy: 0,
    phase: G.rng() * Math.PI * 2,
    state: 'drift',
    biteCooldown: 0,
  }));
}

export function lampRepelRadius() {
  return 120 + G.upgrades.lamp * 55;
}

export function stepEels(dt) {
  const r = G.rover;
  for (const eel of G.eels) {
    eel.phase += dt * 3.2;
    if (eel.biteCooldown > 0) eel.biteCooldown -= dt;
    const dx = r.x - eel.x;
    const dy = r.y - eel.y;
    const d = Math.hypot(dx, dy) || 1;
    const inDark = r.y > 700;
    const chaseR = HAZARDS.eelChaseRadius - G.upgrades.lamp * 28;

    if (inDark && d < chaseR && d > lampRepelRadius()) {
      eel.state = 'chase';
    } else if (d <= lampRepelRadius() && inDark) {
      eel.state = 'repelled';
    } else if (d > chaseR * 1.5) {
      eel.state = 'drift';
    }

    let tx = 0;
    let ty = 0;
    if (eel.state === 'chase') {
      tx = (dx / d) * HAZARDS.eelSpeed;
      ty = (dy / d) * HAZARDS.eelSpeed;
    } else if (eel.state === 'repelled') {
      tx = -(dx / d) * HAZARDS.eelSpeed * 0.9;
      ty = -(dy / d) * HAZARDS.eelSpeed * 0.9;
    } else {
      // Slow patrol around home, undulating.
      const hx = eel.homeX + Math.sin(eel.phase * 0.23) * 130;
      const hy = eel.homeY + Math.cos(eel.phase * 0.31) * 55;
      tx = (hx - eel.x) * 0.35;
      ty = (hy - eel.y) * 0.35;
    }
    eel.vx += (tx - eel.vx) * Math.min(1, 2.2 * dt);
    eel.vy += (ty - eel.vy) * Math.min(1, 2.2 * dt);
    eel.x += eel.vx * dt;
    eel.y += eel.vy * dt;

    // Bite: contact while chasing.
    if (d < 52 && eel.state === 'chase' && eel.biteCooldown <= 0 && r.eelHitCooldown <= 0) {
      eel.biteCooldown = HAZARDS.eelCooldown;
      r.eelHitCooldown = 0.9;
      damageHull(HAZARDS.eelDamage, 'HULL BREACH — GLASS EEL');
      applyKnockback(eel.x, eel.y, HAZARDS.eelKnockback);
      pushLog('HAZARD', `Glass eel strike! Hull ${Math.max(0, Math.round(G.hull))}. Lamp repels them.`);
      showToast('⚠ GLASS EEL STRIKE — HULL DAMAGED');
      playBite();
    }
  }
}

// Vent heat: the Ember Vent plume cooks the hull inside its core.
export function stepVentHeat(dt) {
  const vent = SITES.find((s) => s.id === 'ember-vent');
  const r = G.rover;
  const d = Math.hypot(vent.x - r.x, vent.y - 60 - r.y);
  G.ventWarning = d < HAZARDS.ventHeatRadius + 60;
  if (d < HAZARDS.ventHeatRadius) {
    damageHull(HAZARDS.ventHeatDamage * dt, 'HULL BREACH — VENT HEAT');
  }
}
