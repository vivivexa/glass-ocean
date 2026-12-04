// world-map.js — geography of the Vessa ocean: zones, currents, ice holes,
// site lookup, and the deterministic scatter used by the renderer.

import { SITES, ICE_HOLES, ZONES, WORLD_W, WORLD_H, ICE_BOTTOM, SEABED_BASE } from './config.js';
import { makeRng, G } from './state.js';

export function zoneAt(y) {
  for (const z of ZONES) if (y >= z.y0 && y < z.y1) return z;
  return ZONES[ZONES.length - 1];
}

export function currentAt(x, y) {
  const z = zoneAt(y);
  // Gentle sinusoidal shear so drift feels alive, still deterministic.
  const sway = Math.sin((x * 0.0016) + (y * 0.0021)) * 4;
  return { x: z.currentX + sway, y: z.currentY };
}

export function siteById(id) {
  return SITES.find((s) => s.id === id) || null;
}

export function nearestHole(x, y) {
  let best = null;
  let bestD = Infinity;
  for (const h of ICE_HOLES) {
    const d = Math.hypot(h.x - x, ICE_BOTTOM + 40 - y);
    if (d < bestD) { bestD = d; best = h; }
  }
  return { hole: best, distance: bestD };
}

export function holeTarget(hole) {
  return { x: hole.x, y: ICE_BOTTOM + 46 };
}

export function isAtHole(x, y) {
  for (const h of ICE_HOLES) {
    if (Math.abs(x - h.x) < 95 && y < ICE_BOTTOM + 120) return h;
  }
  return null;
}

export function distanceToSite(x, y, site) {
  return Math.hypot(site.x - x, site.y - y);
}

// Rough O2 cost (percent of a base tank) to swim a distance: the number the
// HUD quotes so every route becomes a decision, not a guess.
export function oxygenCostPercent(distancePx, fromY, toY) {
  const cruiseSpeed = 185; // px/s typical
  const seconds = distancePx / cruiseSpeed;
  const avgDepth = ((fromY + toY) / 2 - ICE_BOTTOM) * 0.9;
  let drain = 0.62 + 0.3 + Math.max(0, avgDepth) / 1000 * 0.35 + (toY > 1250 ? 0.5 : 0);
  if (G.query.fast) drain *= 2.6; // quote honestly in accelerated playtests
  return Math.max(1, Math.round(seconds * drain));
}

export function bearingDegrees(fromX, fromY, toX, toY) {
  const deg = Math.atan2(toX - fromX, -(toY - fromY)) * 180 / Math.PI;
  return ((Math.round(deg) % 360) + 360) % 360;
}

// Seabed height profile: smooth deterministic ridge so the trench reads deep.
export function seabedY(x) {
  const ridge = Math.sin(x * 0.0011) * 70 + Math.sin(x * 0.0037 + 1.7) * 34;
  const trenchDip = x > 4700 ? Math.min(120, (x - 4700) * 0.09) : 0;
  return SEABED_BASE + ridge + trenchDip;
}

// Deterministic decoration scatter (kelp, rocks, crystals, snow anchors).
// Generated once per seed; the renderer only reads it.
let decorCache = null;
let decorSeed = -1;

export function buildDecor(seed) {
  if (decorCache && decorSeed === seed) return decorCache;
  const rng = makeRng(seed * 7919 + 13);
  const rocks = [];
  const kelp = [];
  const shards = [];
  const cracks = [];
  for (let i = 0; i < 90; i++) {
    const x = rng() * WORLD_W;
    rocks.push({ x, y: seabedY(x) - 4 - rng() * 18, r: 12 + rng() * 42, squish: 0.45 + rng() * 0.3 });
  }
  for (let i = 0; i < 46; i++) {
    const x = 3600 + rng() * 1500; // kelp forest band
    kelp.push({ x, h: 120 + rng() * 220, lean: (rng() - 0.5) * 0.5, phase: rng() * 6.28 });
  }
  for (let i = 0; i < 40; i++) {
    const x = 2100 + rng() * 900; // crystal reef band
    shards.push({ x, y: seabedY(x) - 10, h: 30 + rng() * 90, tilt: (rng() - 0.5) * 0.6 });
  }
  for (let i = 0; i < 60; i++) {
    cracks.push({ x: rng() * WORLD_W, len: 40 + rng() * 150, ang: (rng() - 0.5) * 0.9, w: 1 + rng() * 2.4 });
  }
  const stars = [];
  for (let i = 0; i < 90; i++) stars.push({ x: rng() * WORLD_W, y: -190 + rng() * 165, r: 0.6 + rng() * 1.6 });
  decorCache = { rocks, kelp, shards, cracks, stars };
  decorSeed = seed;
  return decorCache;
}

export function clampToWorld(x, y) {
  return {
    x: Math.max(50, Math.min(WORLD_W - 50, x)),
    y: Math.max(ICE_BOTTOM + 34, Math.min(WORLD_H - 60, y)),
  };
}
