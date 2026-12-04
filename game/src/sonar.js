// sonar.js — the PING: an expanding ring that answers back.
// Sites inside sonar range are charted permanently; the HUD then quotes the
// O2 cost to reach the nearest charted site with samples remaining.

import { SITES, SONAR, DISCOVERIES } from './config.js';
import { G, pushLog, showToast } from './state.js';
import { distanceToSite, oxygenCostPercent, bearingDegrees } from './world-map.js';
import { playPing } from './audio.js';

export function sonarRange() {
  return SONAR.rangeBase + G.upgrades.sonar * SONAR.rangePerLevel;
}

export function firePing() {
  if (G.pingCooldown > 0 || G.screen !== 'dive') return false;
  G.pingCooldown = SONAR.cooldown;
  G.pingCount += 1;
  const r = G.rover;
  G.rings.push({ x: r.x, y: r.y, r: 12, maxR: sonarRange(), alpha: 1, hit: new Set() });
  playPing();
  return true;
}

export function stepSonar(dt) {
  if (G.pingCooldown > 0) G.pingCooldown -= dt;
  for (let i = G.rings.length - 1; i >= 0; i--) {
    const ring = G.rings[i];
    ring.r += SONAR.ringSpeed * dt;
    ring.alpha = Math.max(0, 1 - ring.r / ring.maxR);
    // The ring "answers" as its edge crosses a site: chart it with a blip.
    for (const site of SITES) {
      if (ring.hit.has(site.id)) continue;
      const d = Math.hypot(site.x - ring.x, site.y - ring.y);
      if (d <= ring.r && d <= ring.maxR) {
        ring.hit.add(site.id);
        if (!G.revealed.has(site.id)) {
          G.revealed.add(site.id);
          const remaining = site.discoveries.filter((di) => !G.collected.has(DISCOVERIES[di].id)).length;
          pushLog('SONAR', `Echo: ${site.name} charted — bearing ${String(bearingDegrees(ring.x, ring.y, site.x, site.y)).padStart(3, '0')}°, ${remaining} sample${remaining === 1 ? '' : 's'} uncollected.`);
          showToast(`SONAR ECHO — ${site.name}`);
        }
      }
    }
    if (ring.r >= ring.maxR) G.rings.splice(i, 1);
  }
}

// Nearest charted site that still holds an uncollected discovery.
export function nearestOpenSite() {
  const r = G.rover;
  let best = null;
  let bestD = Infinity;
  for (const site of SITES) {
    if (!G.revealed.has(site.id)) continue;
    const open = site.discoveries.some((di) => !G.collected.has(DISCOVERIES[di].id));
    if (!open) continue;
    const d = distanceToSite(r.x, r.y, site);
    if (d < bestD) { bestD = d; best = site; }
  }
  if (!best) return null;
  return {
    site: best,
    distance: bestD,
    o2Cost: oxygenCostPercent(bestD, r.y, best.y),
    bearing: bearingDegrees(r.x, r.y, best.x, best.y),
  };
}

// Nearest site regardless of chart state (autopilot's "log bearing" knowledge:
// every discovery clue points at the next site, so this stays honest).
export function nearestUnfinishedSite() {
  const r = G.rover;
  let best = null;
  let bestD = Infinity;
  for (const site of SITES) {
    const open = site.discoveries.some((di) => !G.collected.has(DISCOVERIES[di].id));
    if (!open) continue;
    const d = distanceToSite(r.x, r.y, site);
    if (d < bestD) { bestD = d; best = site; }
  }
  return best ? { site: best, distance: bestD } : null;
}

export function siteRemaining(site) {
  return site.discoveries.filter((di) => !G.collected.has(DISCOVERIES[di].id)).length;
}
