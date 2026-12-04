// upgrades.js — the refit bay at an ice hole.
// Sample cores buy five tracks; each level is felt immediately on the next dive.

import { UPGRADES } from './config.js';
import { G, tankCapacity, hullCapacity, pushLog, showToast } from './state.js';
import { playRefit } from './audio.js';

export function upgradeLevel(id) {
  return G.upgrades[id] || 0;
}

export function nextCost(track) {
  const lvl = upgradeLevel(track.id);
  if (lvl >= track.costs.length) return null;
  return track.costs[lvl];
}

export function canAfford(track) {
  const cost = nextCost(track);
  return cost !== null && G.cores >= cost;
}

export function buyUpgrade(track) {
  const cost = nextCost(track);
  if (cost === null) {
    showToast(`${track.name} already at MAX`);
    return false;
  }
  if (G.cores < cost) {
    showToast(`Need ${cost} cores for ${track.name} (have ${G.cores})`);
    return false;
  }
  G.cores -= cost;
  G.upgrades[track.id] += 1;
  // Tank and hull purchases take effect at once: the bay tops both up.
  if (track.id === 'tank') G.o2 = tankCapacity();
  if (track.id === 'hull') G.hull = hullCapacity();
  pushLog('REFIT', `${track.name} → Lv${G.upgrades[track.id]}. ${track.blurb}.`);
  showToast(`REFIT — ${track.name} Lv${G.upgrades[track.id]}`);
  playRefit();
  return true;
}

// Autopilot refit policy: survival first, then reach, then speed.
export function autopilotRefit() {
  const priority = ['tank', 'sonar', 'thruster', 'hull', 'lamp'];
  let bought = false;
  for (const id of priority) {
    const track = UPGRADES.find((u) => u.id === id);
    if (track && canAfford(track)) {
      buyUpgrade(track);
      bought = true;
      break;
    }
  }
  G.o2 = tankCapacity();
  G.hull = hullCapacity();
  return bought;
}

export function refitSummary() {
  return UPGRADES.map((u) => `${u.name} Lv${upgradeLevel(u.id)}`).join(' · ');
}
