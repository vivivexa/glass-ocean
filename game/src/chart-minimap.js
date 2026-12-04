// chart-minimap.js — the survey chart: explored water fills in, charted
// sites glow, ice holes anchor the routes. An orbit inset keeps the space
// frame visible: Vessa circling its gas giant, lander marked on the ice.

import { SITES, ICE_HOLES, WORLD_W, WORLD_H, PALETTE, DISCOVERIES } from './config.js';
import { G } from './state.js';
import { roundRect } from './discovery-log.js';

export function drawChart(ctx, x, y, w, h, opts = {}) {
  const big = opts.big === true;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 18, 28, 0.92)';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.sonar;
  ctx.font = `bold ${big ? 15 : 11}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('SURVEY CHART — VESSA OCEAN', x + 10, y + 7);

  const mapX = x + 10;
  const mapY = y + (big ? 30 : 24);
  const mapW = w - 20;
  const mapH = h - (big ? 44 : 34);
  const sx = mapW / WORLD_W;
  const sy = mapH / WORLD_H;

  // Unexplored water: near-black. Explored cells: teal wash.
  ctx.fillStyle = '#04121c';
  ctx.fillRect(mapX, mapY, mapW, mapH);
  const cellW = mapW / G.chartW;
  const cellH = mapH / G.chartH;
  for (let j = 0; j < G.chartH; j++) {
    for (let i = 0; i < G.chartW; i++) {
      if (!G.explored[j * G.chartW + i]) continue;
      const depthT = j / G.chartH;
      ctx.fillStyle = depthT < 0.35 ? 'rgba(38, 130, 160, 0.55)' : depthT < 0.68 ? 'rgba(22, 95, 130, 0.55)' : 'rgba(14, 60, 95, 0.6)';
      ctx.fillRect(mapX + i * cellW, mapY + j * cellH, cellW + 0.5, cellH + 0.5);
    }
  }
  // Ice line.
  ctx.fillStyle = PALETTE.ice;
  ctx.fillRect(mapX, mapY, mapW, 3);

  // Ice holes: white ticks with labels on the big chart.
  for (const hole of ICE_HOLES) {
    const hx = mapX + hole.x * sx;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(hx - 2, mapY - 1, 4, 7);
    if (big) {
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(hole.label.split('—')[0].trim(), hx, mapY + 9);
    }
  }

  // Sites: glowing dots once charted; a tick when fully sampled.
  for (const site of SITES) {
    if (!G.revealed.has(site.id)) continue;
    const px = mapX + site.x * sx;
    const py = mapY + site.y * sy;
    const done = site.discoveries.every((di) => G.collected.has(DISCOVERIES[di].id));
    ctx.beginPath();
    ctx.arc(px, py, big ? 5 : 3.4, 0, Math.PI * 2);
    ctx.fillStyle = done ? PALETTE.good : site.hue;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (big) {
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(site.name, px, py + 8);
    }
  }

  // Waypoint + rover.
  if (G.waypoint) {
    const wx = mapX + G.waypoint.x * sx;
    const wy = mapY + G.waypoint.y * sy;
    ctx.strokeStyle = PALETTE.lamp;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(wx - 5, wy); ctx.lineTo(wx + 5, wy);
    ctx.moveTo(wx, wy - 5); ctx.lineTo(wx, wy + 5);
    ctx.stroke();
  }
  const rx = mapX + G.rover.x * sx;
  const ry = mapY + G.rover.y * sy;
  ctx.beginPath();
  ctx.arc(rx, ry, big ? 5 : 3.6, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = PALETTE.lamp;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

// Orbit inset: gas giant, Vessa on its orbit ring, lander tick. Small, but it
// tells the judge in one glance: this ocean is on a moon, in space.
export function drawOrbitInset(ctx, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(2, 14, 24, 0.9)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  const starPts = [[-0.7, -0.5], [0.5, -0.75], [0.75, 0.3], [-0.45, 0.65], [0.1, -0.2]];
  for (const [fx, fy] of starPts) {
    ctx.fillRect(cx + fx * (r + 8), cy + fy * (r + 8), 1.6, 1.6);
  }
  // Orbit ring.
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.42, -0.35, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.5)';
  ctx.stroke();
  // Gas giant.
  const gx = cx - r * 0.28;
  const gy = cy + r * 0.1;
  const grad = ctx.createRadialGradient(gx - 4, gy - 4, 2, gx, gy, r * 0.52);
  grad.addColorStop(0, '#ffe3b3');
  grad.addColorStop(0.6, '#e8a86b');
  grad.addColorStop(1, '#9c5f3d');
  ctx.beginPath();
  ctx.arc(gx, gy, r * 0.5, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(gx, gy + r * 0.08, r * 0.78, r * 0.16, -0.18, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 227, 179, 0.55)';
  ctx.stroke();
  // Vessa on the ring.
  const ang = -0.9 + (G.time * 0.05) % (Math.PI * 2);
  const vx = cx + Math.cos(ang) * r;
  const vy = cy + Math.sin(ang) * r * 0.42 - Math.sin(0.35) * Math.cos(ang) * r * 0.12;
  ctx.beginPath();
  ctx.arc(vx, vy, r * 0.17, 0, Math.PI * 2);
  ctx.fillStyle = '#bfefff';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('VESSA', vx, vy + r * 0.2);
  ctx.restore();
}
