// screens.js — title, refit bay, rescue (game over), and survey-complete.
// Each screen is a full-frame overlay drawn over the live ocean scene.

import { PALETTE, UPGRADES, TOTAL_DISCOVERIES } from './config.js';
import { G, formatClock, tankCapacity, hullCapacity, exploredFraction } from './state.js';
import { roundRect, wrapText } from './discovery-log.js';
import { drawChart, drawOrbitInset } from './chart-minimap.js';
import { nextCost, upgradeLevel } from './upgrades.js';
import { refitSummary } from './upgrades.js';

export function drawTitleScreen(ctx) {
  ctx.save();
  // Dim the ocean behind, keep it visible: the title sells the place.
  ctx.fillStyle = 'rgba(2, 12, 20, 0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.sonar;
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('V E S S A  ·  I C E  M O O N  S U R V E Y', 640, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 92px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GLASS OCEAN', 640, 116);
  ctx.fillStyle = PALETTE.lamp;
  ctx.font = 'italic bold 24px Georgia, serif';
  ctx.fillText('a space exploration game', 640, 218);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Pilot rover PELAGIC-9 through the ocean under Vessa\'s ice.', 640, 262);
  ctx.fillText('Ping sonar, chart 7 named sites, sample 12 discoveries — and mind your O₂.', 640, 286);

  // How-to panel.
  const px = 340;
  const py = 332;
  const pw = 600;
  const ph = 196;
  ctx.fillStyle = 'rgba(3, 26, 38, 0.92)';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.6;
  roundRect(ctx, px, py, pw, ph, 14);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.sonar;
  ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('HOW TO DIVE', px + 24, py + 16);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  const lines = [
    'WASD / arrows — swim with thrust + drift (currents push you)',
    'SPACE — sonar ping: echoes chart named sites',
    'Hold E at a site — sample a discovery, read its clue',
    'Ice holes — refill O₂ and refit upgrades with sample cores',
    'Mouse aims the lamp · click sets a waypoint · P pause · R restart',
  ];
  lines.forEach((line, i) => ctx.fillText(line, px + 24, py + 46 + i * 26));
  ctx.fillStyle = PALETTE.good;
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Win: 12/12 discoveries, ending at The Deep Heart.', px + 24, py + 46 + lines.length * 26 + 4);

  const pulse = 0.65 + Math.sin(G.time * 3) * 0.35;
  ctx.textAlign = 'center';
  ctx.fillStyle = `rgba(255,255,255,${pulse})`;
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO DIVE', 640, 566);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Deterministic seed via ?seed= · autopilot demo via ?auto=1', 640, 600);
  drawOrbitInset(ctx, 1120, 130, 46);
  ctx.restore();
}

export function drawRefitScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 12, 20, 0.5)';
  ctx.fillRect(0, 0, 1280, 720);
  const px = 290;
  const py = 96;
  const pw = 700;
  const ph = 500;
  ctx.fillStyle = 'rgba(3, 26, 38, 0.96)';
  ctx.strokeStyle = PALETTE.lamp;
  ctx.lineWidth = 2;
  roundRect(ctx, px, py, pw, ph, 16);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.lamp;
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('REFIT BAY — ICE HOLE', px + 28, py + 20);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`O₂ topped to ${Math.round(G.o2)}/${tankCapacity()} · Hull ${Math.round(G.hull)}/${hullCapacity()} · Sample cores: ${G.cores}`, px + 28, py + 60);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press 1–5 or click a track to install. ENTER / E launches back into the ocean.', px + 28, py + 84);

  UPGRADES.forEach((track, i) => {
    const ry = py + 120 + i * 64;
    const lvl = upgradeLevel(track.id);
    const cost = nextCost(track);
    const afford = cost !== null && G.cores >= cost;
    ctx.fillStyle = afford ? 'rgba(20, 70, 92, 0.9)' : 'rgba(10, 34, 48, 0.9)';
    ctx.strokeStyle = afford ? PALETTE.sonar : 'rgba(127,231,255,0.25)';
    ctx.lineWidth = 1.4;
    roundRect(ctx, px + 24, ry, pw - 48, 54, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`[${track.key}] ${track.name}`, px + 40, ry + 8);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(track.blurb, px + 40, ry + 31);
    // Level pips.
    for (let p = 0; p < 3; p++) {
      ctx.beginPath();
      ctx.arc(px + pw - 190 + p * 22, ry + 27, 7, 0, Math.PI * 2);
      ctx.fillStyle = p < lvl ? PALETTE.good : 'rgba(255,255,255,0.18)';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = cost === null ? PALETTE.good : afford ? PALETTE.lamp : PALETTE.danger;
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(cost === null ? 'MAX' : `${cost} core${cost === 1 ? '' : 's'}`, px + pw - 40, ry + 18);
    ctx.textAlign = 'left';
  });

  ctx.fillStyle = PALETTE.good;
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▶  ENTER — LAUNCH DIVE', 640, py + ph - 36);
  ctx.restore();
}

export function refitRowAt(mouseX, mouseY) {
  const px = 290;
  const py = 96;
  const pw = 700;
  for (let i = 0; i < UPGRADES.length; i++) {
    const ry = py + 120 + i * 64;
    if (mouseX >= px + 24 && mouseX <= px + pw - 24 && mouseY >= ry && mouseY <= ry + 54) return UPGRADES[i];
  }
  return null;
}

export function drawGameOverScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 4, 8, 0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('S U R F A C E  R E S C U E', 640, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('DIVE LOST', 640, 178);
  ctx.fillStyle = PALETTE.lamp;
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(G.loseReason || 'SIGNAL LOST', 640, 256);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  const stats = G.finalStats || { samples: G.collected.size, time: G.time, pings: G.pingCount };
  ctx.fillText(`The winch hauls PELAGIC-9 home through the ice. The ocean keeps its secrets — this time.`, 640, 300);
  ctx.fillText(`Discoveries secured: ${stats.samples}/${TOTAL_DISCOVERIES} · Expedition time ${formatClock(stats.time)} · Sonar pings ${stats.pings}`, 640, 330);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(refitSummary(), 640, 360);
  const pulse = 0.65 + Math.sin(G.time * 3) * 0.35;
  ctx.fillStyle = `rgba(255,255,255,${pulse})`;
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS R — NEW EXPEDITION', 640, 430);
  ctx.restore();
}

export function drawWinScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 18, 14, 0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.good;
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('V E S S A  O C E A N  S U R V E Y', 640, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SURVEY COMPLETE', 640, 80);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  const stats = G.finalStats || { samples: TOTAL_DISCOVERIES, time: G.time, pings: G.pingCount };
  ctx.fillText(`12/12 discoveries — from Ember Vent to The Deep Heart, the Glass Ocean is charted.`, 640, 152);
  ctx.fillText(`Expedition time ${formatClock(stats.time)} · Sonar pings ${stats.pings} · Chart coverage ${Math.round(exploredFraction() * 100)}%`, 640, 178);
  drawChart(ctx, 290, 216, 700, 330, { big: true });
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(refitSummary(), 640, 560);
  const pulse = 0.65 + Math.sin(G.time * 3) * 0.35;
  ctx.fillStyle = `rgba(255,255,255,${pulse})`;
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS R — SURVEY AGAIN', 640, 596);
  ctx.restore();
}
