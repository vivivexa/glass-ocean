// oxygen.js — the route-decision resource.
// O2 drains with time, harder thrust, depth, and trench pressure. At an ice
// hole it refills fast. Zero O2 (or zero hull) ends the dive.

import { OXYGEN } from './config.js';
import { G, o2Percent, tankCapacity, pushLog, showToast } from './state.js';
import { isAtHole } from './world-map.js';
import { playAlarm } from './audio.js';

export function currentDrainPerSecond() {
  const r = G.rover;
  const depthM = Math.max(0, (r.y - 150) * 0.9);
  let drain = OXYGEN.baseDrain;
  if (G.thrusting) drain += OXYGEN.thrustDrain * Math.hypot(G.thrustVec.x, G.thrustVec.y);
  drain += (depthM / 1000) * OXYGEN.depthDrainPer1000m;
  if (r.y > 1250) drain += OXYGEN.trenchDrain;
  if (G.query.fast) drain *= 2.6;
  return drain;
}

export function stepOxygen(dt) {
  const r = G.rover;
  const hole = isAtHole(r.x, r.y);
  if (hole && G.screen === 'dive') {
    // Surfacing into the hole shaft: O2 floods back, refit becomes available.
    G.o2 = Math.min(tankCapacity(), G.o2 + OXYGEN.refillRate * dt);
    if (G.o2 >= tankCapacity() * 0.98) G.lowO2Warned = false;
    return;
  }
  G.o2 -= currentDrainPerSecond() * dt;
  const pct = o2Percent();
  if (pct <= OXYGEN.lowWarning && !G.lowO2Warned) {
    G.lowO2Warned = true;
    pushLog('O₂ WARNING', `Oxygen at ${Math.round(pct)}%. Return to an ice hole.`);
    showToast('⚠ O₂ LOW — RETURN TO AN ICE HOLE');
    playAlarm();
  }
  if (pct > OXYGEN.lowWarning + 8) G.lowO2Warned = false;
  if (G.o2 <= 0) {
    G.o2 = 0;
    endDive('OXYGEN EXHAUSTED');
  }
}

export function damageHull(amount, reason) {
  if (G.screen !== 'dive') return;
  G.hull -= amount;
  if (G.hull <= 0) {
    G.hull = 0;
    endDive(reason || 'HULL BREACH');
  }
}

export function endDive(reason) {
  if (G.screen !== 'dive') return;
  G.screen = 'gameover';
  G.loseReason = reason;
  G.finalStats = {
    samples: G.collected.size,
    time: G.time,
    pings: G.pingCount,
    reason,
  };
  pushLog('RESCUE', `${reason}. Surface crew hauls PELAGIC-9 home by winch.`);
}

export function winSurvey() {
  G.screen = 'win';
  G.finalStats = {
    samples: G.collected.size,
    time: G.time,
    pings: G.pingCount,
    reason: 'SURVEY COMPLETE',
  };
}
