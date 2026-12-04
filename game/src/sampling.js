// sampling.js — holding E beside a site lands a discovery:
// a card pops, the log gains a clue, and a sample core is banked for refits.

import { SITES, DISCOVERIES, SAMPLING, TOTAL_DISCOVERIES } from './config.js';
import { G, pushLog, showToast } from './state.js';
import { distanceToSite } from './world-map.js';
import { playSampleChime } from './audio.js';
import { winSurvey } from './oxygen.js';

export function siteInReach() {
  const r = G.rover;
  for (const site of SITES) {
    const open = site.discoveries.some((di) => !G.collected.has(DISCOVERIES[di].id));
    if (!open) continue;
    if (distanceToSite(r.x, r.y, site) <= SAMPLING.reach) return site;
  }
  return null;
}

export function nextDiscoveryAt(site) {
  for (const di of site.discoveries) {
    const d = DISCOVERIES[di];
    if (!G.collected.has(d.id)) return d;
  }
  return null;
}

// holding: true while E is held (or the autopilot is sampling).
export function stepSampling(dt, holding) {
  const site = siteInReach();
  if (!site || !holding) {
    G.sampleProgress = Math.max(0, G.sampleProgress - dt * 1.4);
    if (!site) G.sampleSiteId = '';
    return;
  }
  if (G.sampleSiteId !== site.id) {
    G.sampleSiteId = site.id;
    G.sampleProgress = 0;
  }
  // Sampling needs a near-hover: fast drift breaks the sample arm's grip.
  const speed = Math.hypot(G.rover.vx, G.rover.vy);
  if (speed > 120) {
    G.sampleProgress = Math.max(0, G.sampleProgress - dt * 0.8);
    return;
  }
  G.sampleProgress += dt / SAMPLING.duration;
  if (G.sampleProgress >= 1) {
    G.sampleProgress = 0;
    landDiscovery(site);
  }
}

export function landDiscovery(site) {
  const discovery = nextDiscoveryAt(site);
  if (!discovery) return;
  G.collected.add(discovery.id);
  G.cores += 1;
  G.revealed.add(site.id);
  G.discoveryCard = { discovery, site, until: G.time + 5.2 };
  pushLog('DISCOVERY', `${discovery.kind}: ${discovery.name} @ ${site.name} (${G.collected.size}/${TOTAL_DISCOVERIES})`);
  pushLog('CLUE', discovery.clue);
  showToast(`SAMPLE SECURED — ${discovery.name} · +1 CORE`);
  playSampleChime();
  // Sample sparkle burst so the moment lands visually.
  for (let i = 0; i < 22; i++) {
    const a = G.rng() * Math.PI * 2;
    const sp = 30 + G.rng() * 90;
    G.particles.push({
      kind: 'spark', x: site.x, y: site.y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 14,
      r: 1.4 + G.rng() * 2.2, life: 0.7 + G.rng() * 0.6, age: 0,
    });
  }
  if (G.collected.size >= TOTAL_DISCOVERIES) {
    pushLog('SURVEY', 'All 12 discoveries secured. Vessa ocean charted end to end.');
    winSurvey();
  }
}
