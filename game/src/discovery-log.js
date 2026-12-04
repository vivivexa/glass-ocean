// discovery-log.js — the expedition log strip and the discovery card.
// The log is gameplay, not flavour: every clue re-aims the next route.

import { PALETTE, TOTAL_DISCOVERIES } from './config.js';
import { G, formatClock } from './state.js';

export function recentLog(count = 3) {
  return G.log.slice(-count);
}

export function logKindColor(kind) {
  switch (kind) {
    case 'DISCOVERY': return PALETTE.good;
    case 'CLUE': return '#ffe9a8';
    case 'SONAR': return PALETTE.sonar;
    case 'HAZARD': return PALETTE.danger;
    case 'O₂ WARNING': return PALETTE.danger;
    case 'REFIT': return PALETTE.lamp;
    case 'RESCUE': return PALETTE.danger;
    case 'SURVEY': return PALETTE.good;
    default: return PALETTE.dim;
  }
}

// Draws the bottom log strip: last entries with timestamps and kind tags.
export function drawLogStrip(ctx, x, y, w) {
  const rows = recentLog(3);
  const rowH = 21;
  const h = rows.length * rowH + 12;
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  rows.forEach((entry, i) => {
    const ry = y + 8 + i * rowH + rowH / 2 - 2;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(formatClock(entry.t), x + 10, ry);
    ctx.fillStyle = logKindColor(entry.kind);
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(entry.kind, x + 52, ry);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    const text = truncate(ctx, entry.text, w - 190);
    ctx.fillText(text, x + 168, ry);
  });
  return h;
}

// The discovery card: lands centre-right when a sample is secured.
export function drawDiscoveryCard(ctx) {
  const card = G.discoveryCard;
  if (!card || G.time > card.until) return;
  const remain = card.until - G.time;
  const slide = remain >= 5.2 ? 1 : Math.min(1, (5.2 - remain) * 4);
  const w = 380;
  const h = 148;
  const x = 1280 - w - 24 + (1 - slide) * 60;
  const y = 368;
  ctx.save();
  ctx.globalAlpha = remain < 0.4 ? Math.max(0, remain / 0.4) : Math.min(1, slide + 0.2);
  ctx.fillStyle = 'rgba(3, 34, 30, 0.94)';
  ctx.strokeStyle = PALETTE.good;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.good;
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`✦ DISCOVERY ${G.collected.size}/${TOTAL_DISCOVERIES} — ${card.discovery.kind}`, x + 16, y + 12);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(card.discovery.name, x + 16, y + 34);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`@ ${card.site.name} · +1 sample core`, x + 16, y + 64);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  wrapText(ctx, `CLUE: ${card.discovery.clue}`, x + 16, y + 88, w - 32, 17, 3);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function truncate(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 4 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out}…`;
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      line = word;
      if (lines >= maxLines) return;
    } else {
      line = trial;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}
