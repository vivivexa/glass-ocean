// config.js — every tuning number for GLASS OCEAN in one place.
// The fiction: submersible rover PELAGIC-9 surveys the ocean under the ice
// shell of Vessa, an ice moon. All distances are world pixels; depth is
// converted to metres for the HUD at 1 px = 0.9 m.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_W = 6200;
export const WORLD_H = 1900;
export const ICE_BOTTOM = 150;          // underside of the ice ceiling
export const SEABED_BASE = 1720;        // seabed silhouette baseline
export const METRES_PER_PX = 0.9;

// Depth zones: [name, yStart, yEnd, currentX, currentY, darkness]
export const ZONES = [
  { name: 'SHALLOWS', y0: 150, y1: 620, currentX: 6, currentY: 0, darkness: 0.05 },
  { name: 'MIDWATER', y0: 620, y1: 1250, currentX: -14, currentY: 2, darkness: 0.35 },
  { name: 'THE TRENCH', y0: 1250, y1: 1900, currentX: 10, currentY: 4, darkness: 0.72 },
];

// Ice holes: surface stations where the rover refills O2 and refits.
export const ICE_HOLES = [
  { id: 'hole-a', x: 620, label: 'HOLE A — LANDER' },
  { id: 'hole-b', x: 3100, label: 'HOLE B — CACHE' },
  { id: 'hole-c', x: 5250, label: 'HOLE C — RELAY' },
];

// The seven named survey sites. discoveries: indices into DISCOVERIES.
export const SITES = [
  { id: 'ember-vent', name: 'Ember Vent', x: 980, y: 640, hue: '#ff9a3c', kind: 'vent', discoveries: [0, 1] },
  { id: 'sunken-gate', name: 'Sunken Gate', x: 1650, y: 600, hue: '#7fe7ff', kind: 'gate', discoveries: [2] },
  { id: 'crystal-reef', name: 'Crystal Reef', x: 2480, y: 760, hue: '#c39bff', kind: 'crystal', discoveries: [3, 4] },
  { id: 'wreck-meridian', name: 'Wreck of the Meridian', x: 3300, y: 1120, hue: '#ffd76a', kind: 'wreck', discoveries: [5, 6] },
  { id: 'kelp-cathedral', name: 'Kelp Cathedral', x: 4180, y: 860, hue: '#7dffb0', kind: 'kelp', discoveries: [7, 8] },
  { id: 'glass-eel-nest', name: 'Glass Eel Nest', x: 4880, y: 1280, hue: '#9be8ff', kind: 'nest', discoveries: [9] },
  { id: 'deep-heart', name: 'The Deep Heart', x: 5620, y: 1560, hue: '#ff7d9c', kind: 'heart', discoveries: [10, 11] },
];

// Twelve discoveries. Each one pushes a log clue that changes the next move:
// a bearing to the next site, a current warning, or a predator note.
export const DISCOVERIES = [
  { id: 'd01', name: 'Ember shrimp colony', kind: 'SPECIES', site: 'ember-vent', clue: 'Shrimp drift EAST on the midwater current — follow it toward the Sunken Gate.' },
  { id: 'd02', name: 'Black smoker mineral', kind: 'MINERAL', site: 'ember-vent', clue: 'Vent heat thins the ice above. HOLE B cache marked on chart, far EAST.' },
  { id: 'd03', name: 'Gate glyph tablet', kind: 'ARTIFACT', site: 'sunken-gate', clue: 'Glyphs point NE: a crystal reef sings at shallow depth. Bearing 040°.' },
  { id: 'd04', name: 'Singing crystal shard', kind: 'MINERAL', site: 'crystal-reef', clue: 'Crystal hum matches Meridian hull resonance — wreck lies SE, deeper.' },
  { id: 'd05', name: 'Reef lantern fish', kind: 'SPECIES', site: 'crystal-reef', clue: 'Lantern fish flee EAST currents at mid-depth. Kelp forest reported beyond.' },
  { id: 'd06', name: 'Meridian flight recorder', kind: 'ARTIFACT', site: 'wreck-meridian', clue: 'Recorder: "glass eels nest where the trench turns black." Upgrade HULL.' },
  { id: 'd07', name: 'Meridian seed vault', kind: 'ARTIFACT', site: 'wreck-meridian', clue: 'Vault chart shows HOLE C relay above the trench. Kelp Cathedral NE.' },
  { id: 'd08', name: 'Cathedral kelp frond', kind: 'SPECIES', site: 'kelp-cathedral', clue: 'Kelp roots grip a warm current running SE into the trench. Ride it down.' },
  { id: 'd09', name: 'Pilgrim crab shell', kind: 'SPECIES', site: 'kelp-cathedral', clue: 'Crabs migrate toward the Glass Eel Nest — and the eels know it. Stay lit.' },
  { id: 'd10', name: 'Glass eel egg case', kind: 'SPECIES', site: 'glass-eel-nest', clue: 'Egg cases pulse in time with a heartbeat below. THE DEEP HEART is close, SE.' },
  { id: 'd11', name: 'Heart coral polyp', kind: 'SPECIES', site: 'deep-heart', clue: 'The Heart breathes. One more sample completes the survey of Vessa.' },
  { id: 'd12', name: 'Vessa core sample', kind: 'MINERAL', site: 'deep-heart', clue: 'Core confirms a living ocean. SURVEY COMPLETE — ascend to the lander.' },
];

export const TOTAL_DISCOVERIES = DISCOVERIES.length;

// Rover handling.
export const ROVER = {
  radius: 26,
  thrustAccel: 260,        // px/s^2 at level 0
  thrustPerLevel: 55,
  maxSpeed: 235,
  dragPerSecond: 0.55,     // fraction of velocity kept per second (water drag)
  turnRate: 7.5,           // rad/s facing ease
};

// Oxygen: percent of tank per second.
export const OXYGEN = {
  baseDrain: 0.62,
  thrustDrain: 0.55,       // extra while thrusting hard
  depthDrainPer1000m: 0.35,
  trenchDrain: 0.5,        // extra below 1250 px (pressure)
  refillRate: 60,          // %/s at an ice hole
  lowWarning: 25,
  tankBase: 100,
  tankPerLevel: 30,
};

export const SONAR = {
  rangeBase: 720,
  rangePerLevel: 320,
  ringSpeed: 640,          // px/s expansion
  cooldown: 0.9,           // s between pings
  revealLinger: 9999,      // revealed sites stay on the chart
};

export const SAMPLING = {
  reach: 105,              // px from site centre to sample
  duration: 1.7,           // s of holding E
};

export const HAZARDS = {
  eelChaseRadius: 300,
  eelSpeed: 150,
  eelDamage: 16,
  eelKnockback: 260,
  eelCooldown: 1.2,
  ventHeatRadius: 130,
  ventHeatDamage: 3.2,     // hull/s inside the plume core
  hullBase: 100,
  hullPerLevel: 35,
};

// Upgrade catalogue: five refit tracks, three levels each, paid in sample cores.
export const UPGRADES = [
  { id: 'sonar', name: 'Sonar Range', key: '1', costs: [1, 2, 3], blurb: '+320 px ping reach per level' },
  { id: 'tank', name: 'O₂ Tank', key: '2', costs: [1, 2, 3], blurb: '+30% oxygen capacity per level' },
  { id: 'thruster', name: 'Thruster', key: '3', costs: [1, 2, 2], blurb: 'Faster swim, cheaper long routes' },
  { id: 'lamp', name: 'Lamp', key: '4', costs: [1, 1, 2], blurb: 'Wider light cone, eels keep distance' },
  { id: 'hull', name: 'Hull Plating', key: '5', costs: [1, 2, 2], blurb: '+35 hull integrity per level' },
];

// Palette: black-teal depths, bright ice ceiling, cyan sonar, amber lamp.
export const PALETTE = {
  deepTop: '#0a2e3d',
  deepMid: '#06222f',
  deepBottom: '#020c12',
  ice: '#dff6ff',
  iceShade: '#9fd8ee',
  sonar: '#4de8ff',
  lamp: '#ffb347',
  roverBody: '#ffd76a',
  roverTrim: '#2b6f8e',
  ink: '#eafcff',
  dim: '#8fc7d9',
  danger: '#ff6b6b',
  good: '#7dffb0',
  panel: 'rgba(4, 26, 36, 0.88)',
  panelEdge: 'rgba(77, 232, 255, 0.55)',
};

export function parseQuery(search) {
  const q = new URLSearchParams(search || '');
  const seed = Number.parseInt(q.get('seed') || '1', 10);
  return {
    seed: Number.isFinite(seed) ? seed : 1,
    auto: q.get('auto') === '1',
    fast: q.get('fast') === '1',
    shot: q.get('shot') || '',
  };
}
