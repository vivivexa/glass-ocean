// render-rover.js — PELAGIC-9 herself: amber submersible with a glass dome,
// sample arm, thruster wash, and the lamp cone that sells the dark zones.
// Also draws the sampling progress ring and the off-screen site arrow.

import { PALETTE, SAMPLING } from './config.js';
import { G } from './state.js';
import { siteInReach } from './sampling.js';
import { nearestOpenSite } from './sonar.js';

export function drawRover(ctx) {
  const r = G.rover;
  const t = G.time;
  drawLampCone(ctx, r, t);
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.facing);
  drawThrusterWash(ctx, t);
  // Hull: rounded pressure body.
  const hullGrad = ctx.createLinearGradient(0, -20, 0, 20);
  hullGrad.addColorStop(0, '#ffe9a8');
  hullGrad.addColorStop(0.5, PALETTE.roverBody);
  hullGrad.addColorStop(1, '#d99a2b');
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = hullGrad;
  ctx.fill();
  ctx.strokeStyle = '#7a5210';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Tail fin + skids.
  ctx.fillStyle = PALETTE.roverTrim;
  ctx.beginPath();
  ctx.moveTo(-30, 0); ctx.lineTo(-48, -14); ctx.lineTo(-44, 0); ctx.lineTo(-48, 14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PALETTE.roverTrim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-16, 18); ctx.lineTo(18, 18);
  ctx.moveTo(-10, 14); ctx.lineTo(-10, 20);
  ctx.moveTo(12, 14); ctx.lineTo(12, 20);
  ctx.stroke();
  // Glass dome with pilot silhouette.
  ctx.beginPath();
  ctx.arc(10, -8, 13, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(180, 240, 255, 0.85)';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(10, -10, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#123f52';
  ctx.fill();
  // Portholes.
  for (const px of [-14, 0]) {
    ctx.beginPath();
    ctx.arc(px, 2, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#bfefff';
    ctx.fill();
    ctx.strokeStyle = '#7a5210';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  // Lamp housing at the nose.
  ctx.fillStyle = '#fff3c4';
  ctx.fillRect(30, -4, 7, 8);
  ctx.strokeStyle = '#7a5210';
  ctx.strokeRect(30, -4, 7, 8);
  // Sample arm reaching down-forward; extends while sampling.
  const reach = G.sampleProgress > 0 ? 26 : 14;
  ctx.strokeStyle = '#e8f6ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(16, 12);
  ctx.lineTo(26, 12 + reach * 0.5);
  ctx.lineTo(34, 12 + reach);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(34, 12 + reach, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.good;
  ctx.fill();
  // Name on the hull.
  ctx.fillStyle = '#5a3c08';
  ctx.font = 'bold 8px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PELAGIC-9', -2, 12);
  ctx.restore();

  drawSampleRing(ctx, r);
  drawSiteArrow(ctx, r, t);
}

function drawThrusterWash(ctx, t) {
  if (!G.thrusting) return;
  const flicker = 0.7 + Math.sin(t * 34) * 0.3;
  ctx.save();
  ctx.globalAlpha = 0.55 * flicker;
  const grad = ctx.createRadialGradient(-38, 0, 2, -38, 0, 30);
  grad.addColorStop(0, 'rgba(200,245,255,0.9)');
  grad.addColorStop(1, 'rgba(200,245,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(-44, 0, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLampCone(ctx, r, t) {
  const range = 330 + G.upgrades.lamp * 80;
  const spread = 0.42 + G.upgrades.lamp * 0.05;
  const a = r.lampAngle;
  ctx.save();
  const grad = ctx.createRadialGradient(r.x, r.y, 10, r.x, r.y, range);
  grad.addColorStop(0, 'rgba(255, 200, 110, 0.30)');
  grad.addColorStop(0.7, 'rgba(255, 180, 80, 0.10)');
  grad.addColorStop(1, 'rgba(255, 180, 80, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(r.x, r.y);
  ctx.arc(r.x, r.y, range, a - spread, a + spread);
  ctx.closePath();
  ctx.fill();
  // Bright core beam.
  ctx.strokeStyle = `rgba(255, 230, 170, ${0.35 + Math.sin(t * 3) * 0.05})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(r.x, r.y);
  ctx.lineTo(r.x + Math.cos(a) * range * 0.8, r.y + Math.sin(a) * range * 0.8);
  ctx.stroke();
  // Halo around the hull so the rover pops in the dark.
  const halo = ctx.createRadialGradient(r.x, r.y, 4, r.x, r.y, 90);
  halo.addColorStop(0, 'rgba(255, 220, 150, 0.35)');
  halo.addColorStop(1, 'rgba(255, 220, 150, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(r.x, r.y, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSampleRing(ctx, r) {
  const site = siteInReach();
  if (!site) return;
  // Reach ring on the site + progress arc over the rover.
  ctx.save();
  ctx.strokeStyle = 'rgba(125, 255, 176, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(site.x, site.y, SAMPLING.reach, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (G.sampleProgress > 0) {
    ctx.beginPath();
    ctx.arc(r.x, r.y - 52, 17, -Math.PI / 2, -Math.PI / 2 + G.sampleProgress * Math.PI * 2);
    ctx.strokeStyle = PALETTE.good;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SAMPLING…', r.x, r.y - 74);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOLD E — SAMPLE', r.x, r.y - 58);
  }
  ctx.restore();
}

// Edge arrow toward the nearest charted site when it is off-screen.
function drawSiteArrow(ctx, r, t) {
  const near = nearestOpenSite();
  if (!near) return;
  const { site } = near;
  const cam = G.camera;
  const onScreen = site.x > cam.x + 30 && site.x < cam.x + 1250 && site.y > cam.y + 30 && site.y < cam.y + 690;
  if (onScreen) return;
  const ang = Math.atan2(site.y - r.y, site.x - r.x);
  const ax = r.x + Math.cos(ang) * 86;
  const ay = r.y + Math.sin(ang) * 86 + Math.sin(t * 3) * 3;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(ang);
  ctx.fillStyle = site.hue;
  ctx.beginPath();
  ctx.moveTo(14, 0); ctx.lineTo(-8, -8); ctx.lineTo(-8, 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(site.name.toUpperCase(), ax, ay - 16);
}
