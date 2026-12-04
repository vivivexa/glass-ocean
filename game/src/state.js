// state.js — the single mutable game state (G) plus seeded randomness.
// Every other module reads and writes G; nothing keeps private game state.

import { ICE_HOLES, OXYGEN, HAZARDS, parseQuery } from './config.js';

// Deterministic RNG (mulberry32) so ?seed= reproduces a run exactly.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const G = {
  query: parseQuery(typeof location !== 'undefined' ? location.search : ''),
  rng: null,
  screen: 'title',        // title | dive | refit | gameover | win
  paused: false,
  staged: false,          // true in ?shot= mode: ambient anim only
  time: 0,                // expedition clock, seconds
  frame: 0,
  rover: null,
  camera: { x: 0, y: 0 },
  o2: 100,
  hull: 100,
  cores: 0,               // spendable sample cores
  upgrades: { sonar: 0, tank: 0, thruster: 0, lamp: 0, hull: 0 },
  revealed: new Set(),    // site ids found by sonar
  collected: new Set(),   // discovery ids sampled
  log: [],                // {t, kind, text}
  rings: [],              // sonar rings {x,y,r,maxR,alpha}
  particles: [],          // marine snow + bubbles
  eels: [],
  pingCooldown: 0,
  pingCount: 0,
  sampleProgress: 0,
  sampleSiteId: '',
  discoveryCard: null,    // {discovery, until}
  toast: null,            // {text, until}
  waypoint: null,         // {x,y}
  explored: null,         // chart grid Uint8Array
  chartW: 62,
  chartH: 19,
  auto: { mode: 'seek', targetSiteId: '', refitDone: false, pingTimer: 0 },
  keys: new Set(),
  mouse: { x: 640, y: 360, down: false, worldX: 0, worldY: 0 },
  thrusting: false,
  thrustVec: { x: 0, y: 0 },
  lowO2Warned: false,
  loseReason: '',
  finalStats: null,
  refitCursor: 0,
  shake: 0,
  ventWarning: false,
};

export function tankCapacity() {
  return OXYGEN.tankBase + G.upgrades.tank * OXYGEN.tankPerLevel;
}

export function hullCapacity() {
  return HAZARDS.hullBase + G.upgrades.hull * HAZARDS.hullPerLevel;
}

export function o2Percent() {
  return Math.max(0, Math.min(100, (G.o2 / tankCapacity()) * 100));
}

export function resetRun(seed) {
  G.rng = makeRng(seed);
  G.screen = 'dive';
  G.paused = false;
  G.staged = false;
  G.time = 0;
  G.frame = 0;
  const startHole = ICE_HOLES[0];
  G.rover = {
    x: startHole.x, y: 300, vx: 0, vy: 0,
    facing: 0.35, lampAngle: 0.35, bubbleTimer: 0, eelHitCooldown: 0,
  };
  G.camera = { x: Math.max(0, startHole.x - 640), y: 0 };
  G.o2 = tankCapacity();
  G.hull = hullCapacity();
  G.cores = 0;
  G.upgrades = { sonar: 0, tank: 0, thruster: 0, lamp: 0, hull: 0 };
  G.revealed = new Set();
  G.collected = new Set();
  G.log = [];
  G.rings = [];
  G.particles = [];
  G.eels = [];
  G.pingCooldown = 0;
  G.pingCount = 0;
  G.sampleProgress = 0;
  G.sampleSiteId = '';
  G.discoveryCard = null;
  G.toast = null;
  G.waypoint = null;
  G.explored = new Uint8Array(G.chartW * G.chartH);
  G.auto = { mode: 'seek', targetSiteId: '', refitDone: false, pingTimer: 0 };
  G.thrusting = false;
  G.thrustVec = { x: 0, y: 0 };
  G.lowO2Warned = false;
  G.loseReason = '';
  G.finalStats = null;
  G.shake = 0;
  G.ventWarning = false;
  pushLog('EXPEDITION', 'PELAGIC-9 released under the ice of Vessa. Survey 12 discoveries.');
  pushLog('SONAR', 'Press SPACE to ping. Echoes chart named sites within range.');
  markExploredAround(G.rover.x, G.rover.y, 260);
}

export function pushLog(kind, text) {
  G.log.push({ t: G.time, kind, text });
  if (G.log.length > 40) G.log.splice(0, G.log.length - 40);
}

export function markExploredAround(x, y, radiusPx) {
  if (!G.explored) return;
  const cellW = 6200 / G.chartW;
  const cellH = 1900 / G.chartH;
  const cx = Math.floor(x / cellW);
  const cy = Math.floor(y / cellH);
  const r = Math.ceil(radiusPx / cellW);
  for (let j = cy - r; j <= cy + r; j++) {
    for (let i = cx - r; i <= cx + r; i++) {
      if (i < 0 || j < 0 || i >= G.chartW || j >= G.chartH) continue;
      const dx = (i + 0.5) * cellW - x;
      const dy = (j + 0.5) * cellH - y;
      if (dx * dx + dy * dy <= radiusPx * radiusPx) G.explored[j * G.chartW + i] = 1;
    }
  }
}

export function exploredFraction() {
  if (!G.explored) return 0;
  let n = 0;
  for (let i = 0; i < G.explored.length; i++) if (G.explored[i]) n++;
  return n / G.explored.length;
}

export function showToast(text, seconds = 3.2) {
  G.toast = { text, until: G.time + seconds };
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function depthMetres(y) {
  return Math.max(0, Math.round((y - 150) * 0.9));
}
