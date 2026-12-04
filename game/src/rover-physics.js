// rover-physics.js — thrust, inertia, water drag, current drift, collisions.
// The feel target: thrust answers instantly, drift carries visibly, and the
// zone current is always quietly pushing the rover off a straight line.

import { ROVER, ICE_BOTTOM, WORLD_W } from './config.js';
import { G } from './state.js';
import { currentAt, seabedY } from './world-map.js';

export function thrustAccel() {
  return ROVER.thrustAccel + G.upgrades.thruster * ROVER.thrustPerLevel;
}

// inputVec: {x,y} desired swim direction, each -1..1 (already normalised-ish).
export function stepRover(dt, inputVec) {
  const r = G.rover;
  const accel = thrustAccel();
  const mag = Math.hypot(inputVec.x, inputVec.y);
  G.thrusting = mag > 0.12;
  G.thrustVec = { x: inputVec.x, y: inputVec.y };

  if (G.thrusting) {
    r.vx += inputVec.x * accel * dt;
    r.vy += inputVec.y * accel * dt;
    // Face the swim direction, easing so turns feel weighted.
    const target = Math.atan2(inputVec.y, inputVec.x);
    let diff = target - r.facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    r.facing += diff * Math.min(1, ROVER.turnRate * dt);
  }

  // Current drift: the water itself moves; the rover is carried with it.
  const cur = currentAt(r.x, r.y);
  r.vx += cur.x * dt * 1.6;
  r.vy += cur.y * dt * 1.6;

  // Water drag: exponential decay keeps a glide after thrust stops.
  const keep = Math.pow(ROVER.dragPerSecond, dt);
  r.vx *= keep;
  r.vy *= keep;

  // Speed cap (slightly above cruise so drift can add a little).
  const sp = Math.hypot(r.vx, r.vy);
  const cap = ROVER.maxSpeed + G.upgrades.thruster * 22;
  if (sp > cap) {
    r.vx = (r.vx / sp) * cap;
    r.vy = (r.vy / sp) * cap;
  }

  r.x += r.vx * dt;
  r.y += r.vy * dt;

  // Boundaries: ice ceiling, seabed, world walls. Soft bounce, no sticking.
  if (r.y < ICE_BOTTOM + ROVER.radius) { r.y = ICE_BOTTOM + ROVER.radius; r.vy = Math.abs(r.vy) * 0.35; }
  const floor = seabedY(r.x) - ROVER.radius * 0.7;
  if (r.y > floor) { r.y = floor; r.vy = -Math.abs(r.vy) * 0.3; }
  if (r.x < 60) { r.x = 60; r.vx = Math.abs(r.vx) * 0.4; }
  if (r.x > WORLD_W - 60) { r.x = WORLD_W - 60; r.vx = -Math.abs(r.vx) * 0.4; }

  // Lamp follows the mouse in world space; in auto mode it follows facing.
  if (G.query.auto || G.staged) {
    r.lampAngle = r.facing;
  } else {
    r.lampAngle = Math.atan2(G.mouse.worldY - r.y, G.mouse.worldX - r.x);
  }

  // Bubble trail while thrusting.
  r.bubbleTimer -= dt;
  if (G.thrusting && r.bubbleTimer <= 0) {
    r.bubbleTimer = 0.05;
    const back = r.facing + Math.PI;
    G.particles.push({
      kind: 'bubble',
      x: r.x + Math.cos(back) * 24, y: r.y + Math.sin(back) * 24,
      vx: Math.cos(back) * 40 + (G.rng() - 0.5) * 20,
      vy: Math.sin(back) * 40 - 26,
      r: 1.6 + G.rng() * 2.6, life: 0.9 + G.rng() * 0.5, age: 0,
    });
  }
  if (r.eelHitCooldown > 0) r.eelHitCooldown -= dt;
}

export function applyKnockback(fromX, fromY, strength) {
  const r = G.rover;
  const dx = r.x - fromX;
  const dy = r.y - fromY;
  const d = Math.hypot(dx, dy) || 1;
  r.vx += (dx / d) * strength;
  r.vy += (dy / d) * strength;
  G.shake = Math.min(1, G.shake + 0.55);
}

// Camera: smooth follow with a little look-ahead along velocity.
export function stepCamera(dt) {
  const r = G.rover;
  const targetX = r.x + r.vx * 0.35 - 640;
  const targetY = r.y + r.vy * 0.3 - 360;
  const ease = Math.min(1, 3.2 * dt);
  G.camera.x += (targetX - G.camera.x) * ease;
  G.camera.y += (targetY - G.camera.y) * ease;
  G.camera.x = Math.max(0, Math.min(6200 - 1280, G.camera.x));
  G.camera.y = Math.max(-120, Math.min(1900 - 720, G.camera.y));
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 1.8);
}

export function stepParticles(dt) {
  const r = G.rover;
  // Marine snow drifting through the view.
  if (G.particles.length < 240 && G.rng() < 0.5) {
    G.particles.push({
      kind: 'snow',
      x: G.camera.x + G.rng() * 1280, y: G.camera.y + G.rng() * 720,
      vx: -4 - G.rng() * 8, vy: 7 + G.rng() * 12,
      r: 0.8 + G.rng() * 1.9, life: 6 + G.rng() * 6, age: 0,
    });
  }
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const p = G.particles[i];
    p.age += dt;
    if (p.age > p.life) { G.particles.splice(i, 1); continue; }
    const cur = currentAt(p.x, p.y);
    p.x += (p.vx + cur.x * 0.4) * dt;
    p.y += (p.vy + cur.y * 0.4) * dt;
    if (p.kind === 'bubble') p.vy -= 30 * dt;
    void r;
  }
}
