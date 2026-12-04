// shots.js — deterministic staged states for ?shot=cover|refit|deep|chart.
// Each staging freezes gameplay (ambient animation continues) and arranges
// rover, O2, samples, log, chart, and camera for one honest screenshot.

import { SITES, DISCOVERIES } from './config.js';
import { G, resetRun, pushLog, markExploredAround, tankCapacity, hullCapacity } from './state.js';
import { spawnEels } from './creatures.js';

function reveal(ids) {
  for (const id of ids) G.revealed.add(id);
}

function collect(count) {
  G.collected = new Set(DISCOVERIES.slice(0, count).map((d) => d.id));
  G.cores = Math.max(0, count - 3);
}

function exploreBand(x0, x1, y0, y1, step = 150) {
  for (let x = x0; x <= x1; x += step) {
    for (let y = y0; y <= y1; y += step) markExploredAround(x, y, step * 0.85);
  }
}

function placeRover(x, y, facing) {
  G.rover.x = x;
  G.rover.y = y;
  G.rover.vx = 40;
  G.rover.vy = 6;
  G.rover.facing = facing;
  G.rover.lampAngle = facing;
  G.camera.x = Math.max(0, Math.min(6200 - 1280, x - 560));
  G.camera.y = Math.max(-120, Math.min(1900 - 720, y - 330));
}

export function applyShot(name) {
  resetRun(G.query.seed);
  spawnEels();
  G.staged = true;
  G.screen = 'dive';
  G.time = 214; // 03:34 on the expedition clock

  if (name === 'cover') {
    // The money frame, restaged as a route decision: Ember Vent surveyed
    // and glowing whole at frame left, Sunken Gate whole at frame right,
    // ice ceiling + Hole A lander above, and the readout quoting the
    // Wreck of the Meridian at 13% O2 against a 4% return to Hole A
    // with 58% in the tank — push east or top up first. Ember, Gate,
    // and Crystal Reef are sampled (5/12), so the nearest charted site
    // with samples left is the distant Wreck, charted by an earlier
    // ping from Crystal Reef (894 px, inside sonar range).
    G.collected = new Set(['d01', 'd02', 'd03', 'd04', 'd05']);
    G.cores = 3; // 5 earned, 2 spent on Sonar + Thruster level 1
    reveal(['ember-vent', 'sunken-gate', 'crystal-reef', 'wreck-meridian']);
    G.upgrades = { sonar: 1, tank: 0, thruster: 1, lamp: 0, hull: 0 };
    G.o2 = tankCapacity() * 0.58;
    G.hull = hullCapacity() - 8;
    G.pingCount = 12;
    placeRover(1330, 540, 0.19);
    G.camera.x = 470;
    G.camera.y = -78;
    // Ring mid-answer: its edge has just crossed the Sunken Gate
    // (326 px away) and has not yet reached Ember Vent (364 px).
    G.rings = [{ x: 1330, y: 540, r: 300, maxR: 1040, alpha: 0.72, hit: new Set(['sunken-gate']) }];
    G.thrusting = true;
    G.thrustVec = { x: 0.98, y: 0.19 };
    exploreBand(200, 3400, 200, 1250);
    G.log = [];
    pushLog('DISCOVERY', 'SPECIES: Reef lantern fish @ Crystal Reef (5/12)');
    pushLog('CLUE', 'Crystal hum matches Meridian hull — wreck lies SE, deeper.');
    pushLog('SONAR', 'Echo: Sunken Gate confirmed. Wreck bearing 107° on chart.');
    G.waypoint = { x: 1650, y: 600 };
    G.toast = { text: 'SONAR ECHO — Sunken Gate', until: G.time + 999 };
    // Three glass eels drifting through the mid-frame water so the
    // centre of the frame carries living ocean, not empty dark.
    if (G.eels.length > 2) {
      G.eels[0].x = 1150; G.eels[0].y = 320; G.eels[0].vx = 30; G.eels[0].vy = 4;
      G.eels[0].phase = 1.2; G.eels[0].state = 'drift';
      G.eels[1].x = 860; G.eels[1].y = 480; G.eels[1].vx = 24; G.eels[1].vy = -3;
      G.eels[1].phase = 3.4; G.eels[1].state = 'drift';
      G.eels[2].x = 1500; G.eels[2].y = 430; G.eels[2].vx = -26; G.eels[2].vy = 3;
      G.eels[2].phase = 5.1; G.eels[2].state = 'drift';
    }
  } else if (name === 'refit') {
    collect(6);
    reveal(['ember-vent', 'sunken-gate', 'crystal-reef', 'wreck-meridian']);
    G.upgrades = { sonar: 1, tank: 1, thruster: 1, lamp: 0, hull: 0 };
    G.cores = 3;
    G.o2 = tankCapacity();
    G.hull = hullCapacity() - 22;
    G.pingCount = 14;
    placeRover(3100, 230, -0.4);
    G.camera.x = 2460;
    G.camera.y = 0;
    exploreBand(200, 3600, 200, 1300);
    G.log = [];
    pushLog('DISCOVERY', 'ARTIFACT: Meridian flight recorder @ Wreck of the Meridian (6/12)');
    pushLog('CLUE', 'Recorder: "glass eels nest where the trench turns black." Upgrade HULL.');
    pushLog('REFIT', 'Docked at HOLE B — CACHE. O₂ refilling, refit bay open.');
    G.screen = 'refit';
  } else if (name === 'deep') {
    collect(11);
    reveal(SITES.map((s) => s.id));
    G.upgrades = { sonar: 2, tank: 2, thruster: 2, lamp: 1, hull: 1 };
    G.o2 = tankCapacity() * 0.58;
    G.hull = hullCapacity() - 30;
    G.pingCount = 31;
    placeRover(5470, 1480, 0.25);
    G.camera.x = 4920;
    G.camera.y = 1180;
    exploreBand(200, 5900, 200, 1750, 170);
    const heart = SITES.find((s) => s.id === 'deep-heart');
    G.discoveryCard = { discovery: DISCOVERIES[10], site: heart, until: G.time + 999 };
    G.log = [];
    pushLog('DISCOVERY', 'SPECIES: Glass eel egg case @ Glass Eel Nest (10/12)');
    pushLog('CLUE', 'Egg cases pulse in time with a heartbeat below. THE DEEP HEART is close, SE.');
    pushLog('DISCOVERY', 'SPECIES: Heart coral polyp @ The Deep Heart (11/12)');
    // Park two eels visibly near the Heart.
    if (G.eels.length > 5) {
      G.eels[5].x = 5380; G.eels[5].y = 1600; G.eels[5].state = 'chase';
      G.eels[4].x = 5780; G.eels[4].y = 1520; G.eels[4].state = 'drift';
    }
  } else if (name === 'chart') {
    collect(11);
    reveal(SITES.map((s) => s.id));
    G.upgrades = { sonar: 2, tank: 2, thruster: 2, lamp: 2, hull: 1 };
    G.o2 = tankCapacity() * 0.83;
    G.hull = hullCapacity() - 12;
    G.pingCount = 36;
    placeRover(3920, 690, 0.3);
    G.camera.x = 3520;
    G.camera.y = 360;
    G.rings = [{ x: 3920, y: 690, r: 420, maxR: 1360, alpha: 0.6, hit: new Set(['kelp-cathedral']) }];
    G.waypoint = { x: 5620, y: 1560 };
    exploreBand(150, 5950, 180, 1780, 140);
    G.log = [];
    pushLog('DISCOVERY', 'SPECIES: Pilgrim crab shell @ Kelp Cathedral (9/12)');
    pushLog('CLUE', 'Crabs migrate toward the Glass Eel Nest — and the eels know it. Stay lit.');
    pushLog('SURVEY', 'Chart 92% complete. One sample remains: The Deep Heart.');
    G.toast = { text: 'CHART 92% — ONE SAMPLE REMAINS', until: G.time + 999 };
  } else {
    // Unknown shot name: fall back to cover staging.
    return applyShot('cover');
  }
  // Seed ambient particles so the frame is alive on first paint.
  for (let i = 0; i < 90; i++) {
    G.particles.push({
      kind: i % 5 === 0 ? 'bubble' : 'snow',
      x: G.camera.x + G.rng() * 1280, y: G.camera.y + G.rng() * 720,
      vx: -6 - G.rng() * 8, vy: 8 + G.rng() * 12,
      r: 0.9 + G.rng() * 2, life: 8 + G.rng() * 6, age: G.rng() * 4,
    });
  }
  if (name === 'cover') {
    // Cover-only density: bubbles rising off the Ember plume, thicker
    // marine snow through the mid-frame, bubbles in the Gate shimmer.
    for (let i = 0; i < 26; i++) {
      G.particles.push({
        kind: 'bubble',
        x: 980 + (G.rng() - 0.5) * 56, y: 470 + G.rng() * 80,
        vx: -4 - G.rng() * 5, vy: -(14 + G.rng() * 16),
        r: 1.2 + G.rng() * 2.2, life: 9 + G.rng() * 5, age: G.rng() * 3,
      });
    }
    for (let i = 0; i < 46; i++) {
      G.particles.push({
        kind: 'snow',
        x: 700 + G.rng() * 1050, y: 240 + G.rng() * 380,
        vx: -6 - G.rng() * 8, vy: 8 + G.rng() * 12,
        r: 0.9 + G.rng() * 2, life: 9 + G.rng() * 6, age: G.rng() * 4,
      });
    }
    for (let i = 0; i < 14; i++) {
      G.particles.push({
        kind: 'bubble',
        x: 1650 + (G.rng() - 0.5) * 90, y: 540 + G.rng() * 90,
        vx: -3 - G.rng() * 4, vy: -(8 + G.rng() * 10),
        r: 1 + G.rng() * 1.8, life: 9 + G.rng() * 5, age: G.rng() * 3,
      });
    }
  }
}
