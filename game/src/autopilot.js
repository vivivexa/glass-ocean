// autopilot.js — the ?auto=1 demo pilot. It plays the real game honestly:
// ping to chart sites, follow log bearings to unfinished sites, sample on
// arrival, and run for an ice hole when the return O2 quote says so.

import { G, o2Percent, pushLog } from './state.js';
import { firePing, nearestUnfinishedSite } from './sonar.js';
import { siteInReach } from './sampling.js';
import { nearestHole, holeTarget, oxygenCostPercent, isAtHole } from './world-map.js';
import { autopilotRefit } from './upgrades.js';
import { tankCapacity } from './state.js';

export function autopilotIntent(dt) {
  const r = G.rover;
  const auto = G.auto;
  auto.pingTimer -= dt;

  // Refit handling: autopilotRefit is called by the loop when screen=refit.
  const home = nearestHole(r.x, r.y);
  const returnCost = oxygenCostPercent(home.distance, r.y, 196);
  const pct = o2Percent();
  const tankScale = 100 / tankCapacity();

  // Decide: head home when O2 no longer covers return + margin, or when the
  // next site is a one-way trip (go + return-from-site exceeds the tank).
  if (auto.mode !== 'home' && pct <= returnCost * tankScale + 18) {
    auto.mode = 'home';
    pushLog('AUTOPILOT', `O₂ ${Math.round(pct)}% vs return ≈${Math.round(returnCost * tankScale)}% — heading to ${home.hole.label}.`);
  }
  if (auto.mode === 'seek') {
    const next = nearestUnfinishedSite();
    if (next) {
      const goCost = oxygenCostPercent(next.distance, r.y, next.site.y) * tankScale;
      const siteHome = nearestHole(next.site.x, next.site.y);
      const backCost = oxygenCostPercent(siteHome.distance, next.site.y, 196) * tankScale;
      if (pct < goCost + backCost + 16 && next.distance > 160) {
        auto.mode = 'home';
        pushLog('AUTOPILOT', `${next.site.name} is a one-way trip at O₂ ${Math.round(pct)}% — refit first.`);
      }
    }
  }
  if (auto.mode === 'home' && isAtHole(r.x, r.y)) {
    auto.mode = 'seek';
  }

  let target = null;
  let sampling = false;
  if (auto.mode === 'home') {
    target = holeTarget(home.hole);
  } else {
    const near = nearestUnfinishedSite();
    if (near) {
      target = { x: near.site.x, y: near.site.y };
      auto.targetSiteId = near.site.id;
      // Ping when the target is uncharted and in plausible range.
      if (!G.revealed.has(near.site.id) && auto.pingTimer <= 0) {
        if (firePing()) auto.pingTimer = 1.4;
      }
      if (siteInReach()) sampling = true;
    }
  }
  if (!target) return { vec: { x: 0, y: 0 }, sampling: false };

  // PD steering: desired velocity toward target, capped near the goal so
  // the sample arm can grip (sampling needs speed < 120).
  const dx = target.x - r.x;
  const dy = target.y - r.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nearGoal = dist < 130;
  const desiredSpeed = nearGoal ? Math.max(24, dist * 0.9) : 215;
  const dvx = (dx / dist) * desiredSpeed - r.vx;
  const dvy = (dy / dist) * desiredSpeed - r.vy;
  const dm = Math.hypot(dvx, dvy) || 1;
  const strength = Math.min(1, dm / 160);
  return { vec: { x: (dvx / dm) * strength, y: (dvy / dm) * strength }, sampling };
}

export function autopilotDoRefit() {
  autopilotRefit();
}
