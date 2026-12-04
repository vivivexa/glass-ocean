// loop.js — entry point: wires input, simulation, and rendering together.
// Screens: title → dive ⇄ refit → gameover | win. ?auto=1 flies the demo
// pilot; ?fast=1 triples the simulation rate; ?shot= stages screenshots.

import { UPGRADES } from './config.js';
import { G, resetRun, o2Percent, depthMetres, pushLog, showToast } from './state.js';
import { initInput, swimVector, wasPressed, isDown, clearPressed, updateMouseWorld } from './input.js';
import { stepRover, stepCamera, stepParticles } from './rover-physics.js';
import { firePing, stepSonar } from './sonar.js';
import { stepOxygen } from './oxygen.js';
import { stepSampling } from './sampling.js';
import { stepEels, stepVentHeat, spawnEels } from './creatures.js';
import { buyUpgrade } from './upgrades.js';
import { markExploredAround } from './state.js';
import { isAtHole } from './world-map.js';
import { drawOcean } from './render-ocean.js';
import { drawRover } from './render-rover.js';
import { drawHud } from './hud.js';
import { drawTitleScreen, drawRefitScreen, drawGameOverScreen, drawWinScreen, refitRowAt } from './screens.js';
import { applyShot } from './shots.js';
import { autopilotIntent, autopilotDoRefit } from './autopilot.js';
import { playClick, playWin } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let wasAtHole = false;
let winSoundPlayed = false;
let lastTimestamp = 0;

function startExpedition() {
  resetRun(G.query.seed);
  spawnEels();
  winSoundPlayed = false;
  wasAtHole = false;
}

function handleTitleInput() {
  if (wasPressed('enter') || wasPressed(' ') || wasPressed('mouse-click')) {
    playClick();
    startExpedition();
  }
}

function handleRefitInput() {
  for (const track of UPGRADES) {
    if (wasPressed(track.key)) buyUpgrade(track);
  }
  if (wasPressed('mouse-click')) {
    const track = refitRowAt(G.mouse.x, G.mouse.y);
    if (track) buyUpgrade(track);
  }
  if (wasPressed('enter') || wasPressed('e') || wasPressed('escape')) {
    G.screen = 'dive';
    playClick();
  }
}

function handleEndInput() {
  if (wasPressed('r') || wasPressed('enter')) startExpedition();
}

function stepDive(dt) {
  updateMouseWorld();
  let vec = swimVector();
  let sampling = isDown('e');

  if (G.query.auto) {
    const intent = autopilotIntent(dt);
    vec = intent.vec;
    sampling = intent.sampling;
    // Autopilot refit: dock, refit, wait for a full tank, dive again.
    const hole = isAtHole(G.rover.x, G.rover.y);
    if (hole && G.auto.mode === 'home') {
      if (!G.auto.refitDone) {
        autopilotDoRefit();
        G.auto.refitDone = true;
      }
      if (o2Percent() > 97) {
        G.auto.mode = 'seek';
        G.auto.refitDone = false;
      }
    }
  } else {
    if (wasPressed(' ')) firePing();
    if (wasPressed('mouse-click')) {
      // Click = waypoint marker (lamp already follows the mouse).
      G.waypoint = { x: G.mouse.worldX, y: G.mouse.worldY };
      showToast('Waypoint set');
    }
    const hole = isAtHole(G.rover.x, G.rover.y);
    if (hole && !wasAtHole) showToast(`Docked at ${hole.label} — press E for REFIT`);
    wasAtHole = Boolean(hole);
    if (hole && (wasPressed('e') || wasPressed('enter'))) {
      G.screen = 'refit';
      playClick();
      return;
    }
  }

  stepRover(dt, vec);
  stepSonar(dt);
  stepSampling(dt, sampling);
  stepEels(dt);
  stepVentHeat(dt);
  stepOxygen(dt);
  stepParticles(dt);
  stepCamera(dt);
  markExploredAround(G.rover.x, G.rover.y, 240);
}

function stepStaged(dt) {
  // Screenshot staging: ambient motion only, state stays frozen.
  G.time += dt * 0.25;
  for (const ring of G.rings) {
    ring.r += dt * 26;
    if (ring.r > ring.maxR * 0.62) ring.r = ring.maxR * 0.32;
    ring.alpha = 0.72;
  }
  stepParticles(dt);
  for (const eel of G.eels) eel.phase += dt * 3;
  G.rover.x += Math.sin(G.time * 0.8) * dt * 3;
  G.rover.y += Math.cos(G.time * 0.6) * dt * 2;
}

function simulate(dt) {
  G.frame += 1;
  if (G.staged) {
    stepStaged(dt);
    clearPressed();
    return;
  }
  if (wasPressed('p') && (G.screen === 'dive' || G.paused)) {
    G.paused = !G.paused;
  }
  if (G.paused) {
    if (wasPressed('r')) startExpedition();
    clearPressed();
    return;
  }

  switch (G.screen) {
    case 'title':
      G.time += dt;
      stepParticles(dt);
      stepCamera(dt);
      handleTitleInput();
      if (G.query.auto && G.time > 0.4) startExpedition();
      break;
    case 'dive':
      G.time += dt;
      stepDive(dt);
      if (wasPressed('r') && !G.query.auto) startExpedition();
      break;
    case 'refit':
      G.time += dt;
      stepOxygen(dt);
      stepParticles(dt);
      if (G.query.auto) {
        autopilotDoRefit();
        G.screen = 'dive';
      } else {
        handleRefitInput();
      }
      break;
    case 'gameover':
      G.time += dt;
      stepParticles(dt);
      handleEndInput();
      break;
    case 'win':
      G.time += dt;
      stepParticles(dt);
      if (!winSoundPlayed) {
        winSoundPlayed = true;
        playWin();
        pushLog('SURVEY', 'SURVEY COMPLETE — Vessa ocean charted end to end.');
      }
      handleEndInput();
      break;
    default:
      break;
  }
  clearPressed();
}

function render() {
  ctx.save();
  ctx.fillStyle = '#020c12';
  ctx.fillRect(0, 0, 1280, 720);
  if (G.shake > 0) {
    ctx.translate((G.rng() - 0.5) * G.shake * 10, (G.rng() - 0.5) * G.shake * 10);
  }
  ctx.translate(-G.camera.x, -G.camera.y);
  drawOcean(ctx);
  drawRover(ctx);
  ctx.restore();

  if (G.screen === 'title') {
    drawTitleScreen(ctx);
    return;
  }
  drawHud(ctx);
  if (G.screen === 'refit') drawRefitScreen(ctx);
  if (G.screen === 'gameover') drawGameOverScreen(ctx);
  if (G.screen === 'win') drawWinScreen(ctx);
}

function frame(timestamp) {
  const dtRaw = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
  lastTimestamp = timestamp;
  const steps = G.query.fast ? 3 : 1;
  for (let i = 0; i < steps; i++) simulate(dtRaw);
  render();
  requestAnimationFrame(frame);
}

// Playtest surface: the driver reads this; it is also handy in devtools.
window.__gameState = function gameState() {
  return {
    screen: G.screen,
    paused: G.paused,
    o2: Math.round(o2Percent() * 10) / 10,
    hull: Math.round(G.hull),
    samples: G.collected.size,
    discovered: G.collected.size,
    sitesFound: G.revealed.size,
    logCount: G.log.length,
    depth: depthMetres(G.rover.y),
    won: G.screen === 'win',
    lost: G.screen === 'gameover',
    time: Math.round(G.time),
    pings: G.pingCount,
    cores: G.cores,
    x: Math.round(G.rover.x),
    y: Math.round(G.rover.y),
  };
};

// Minimal debug hooks for automated playtests (O2-starvation scenario etc.).
window.__gameDebug = {
  setO2(percent) { G.o2 = (percent / 100) * 100; },
  setHull(v) { G.hull = v; },
  setCores(v) { G.cores = v; },
  start() { startExpedition(); },
};

// Boot: staged shot, autopilot title-skip, or the normal title screen.
initInput(canvas);
resetRun(G.query.seed);
spawnEels();
G.screen = 'title';
G.time = 0;
if (G.query.shot) applyShot(G.query.shot);
requestAnimationFrame(frame);
