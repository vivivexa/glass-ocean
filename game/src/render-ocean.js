// render-ocean.js — the Vessa ocean itself: depth gradient, ice ceiling with
// light shafts, seabed, site landmarks, sonar rings, eels, and darkness.
// Drawn in world space under the camera transform set up by the loop.

import { SITES, ICE_HOLES, WORLD_W, WORLD_H, ICE_BOTTOM, PALETTE, DISCOVERIES } from './config.js';
import { G } from './state.js';
import { buildDecor, seabedY, zoneAt } from './world-map.js';

export function drawOcean(ctx) {
  const cam = G.camera;
  const t = G.time;
  drawWaterGradient(ctx, cam);
  drawLightShafts(ctx, cam, t);
  drawSeabed(ctx, cam);
  drawDecor(ctx, cam, t);
  drawSites(ctx, cam, t);
  drawIceCeiling(ctx, cam, t);
  drawSonarRings(ctx, cam);
  drawEels(ctx, cam, t);
  drawParticles(ctx, cam);
  drawWaypoint(ctx, cam, t);
  drawDarkness(ctx, cam);
}

function drawWaterGradient(ctx, cam) {
  const grad = ctx.createLinearGradient(0, -cam.y, 0, WORLD_H - cam.y);
  grad.addColorStop(0, '#14506b');
  grad.addColorStop(0.22, PALETTE.deepTop);
  grad.addColorStop(0.55, PALETTE.deepMid);
  grad.addColorStop(1, PALETTE.deepBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(cam.x - 20, cam.y - 20, 1320, 760);
  // Faint depth contour bands so vertical travel reads.
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.05)';
  ctx.lineWidth = 1;
  for (let y = 300; y < WORLD_H; y += 150) {
    if (y < cam.y - 10 || y > cam.y + 730) continue;
    ctx.beginPath();
    ctx.moveTo(cam.x, y);
    ctx.lineTo(cam.x + 1280, y);
    ctx.stroke();
  }
}

function drawLightShafts(ctx, cam, t) {
  for (const hole of ICE_HOLES) {
    if (hole.x < cam.x - 500 || hole.x > cam.x + 1800) continue;
    const sway = Math.sin(t * 0.4 + hole.x) * 14;
    const grad = ctx.createLinearGradient(0, ICE_BOTTOM, 0, ICE_BOTTOM + 640);
    grad.addColorStop(0, 'rgba(200, 245, 255, 0.34)');
    grad.addColorStop(1, 'rgba(200, 245, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(hole.x - 46, ICE_BOTTOM);
    ctx.lineTo(hole.x + 46, ICE_BOTTOM);
    ctx.lineTo(hole.x + 190 + sway, ICE_BOTTOM + 640);
    ctx.lineTo(hole.x - 190 + sway, ICE_BOTTOM + 640);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSeabed(ctx, cam) {
  ctx.beginPath();
  ctx.moveTo(cam.x - 20, WORLD_H + 20);
  for (let x = cam.x - 20; x <= cam.x + 1300; x += 24) {
    ctx.lineTo(x, seabedY(x));
  }
  ctx.lineTo(cam.x + 1300, WORLD_H + 20);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 1500, 0, WORLD_H);
  grad.addColorStop(0, '#0d3547');
  grad.addColorStop(1, '#03141d');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = cam.x - 20; x <= cam.x + 1300; x += 24) {
    const y = seabedY(x);
    if (x === cam.x - 20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawDecor(ctx, cam, t) {
  const decor = buildDecor(G.query.seed);
  // Rocks on the seabed.
  for (const rock of decor.rocks) {
    if (rock.x < cam.x - 80 || rock.x > cam.x + 1360) continue;
    ctx.beginPath();
    ctx.ellipse(rock.x, rock.y, rock.r, rock.r * rock.squish * 0.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0c2c3d';
    ctx.fill();
    ctx.strokeStyle = 'rgba(127,231,255,0.12)';
    ctx.stroke();
  }
  // Kelp forest band.
  for (const k of decor.kelp) {
    if (k.x < cam.x - 80 || k.x > cam.x + 1360) continue;
    const baseY = seabedY(k.x);
    const sway = Math.sin(t * 0.7 + k.phase) * 16;
    ctx.strokeStyle = 'rgba(70, 200, 140, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(k.x, baseY);
    ctx.quadraticCurveTo(k.x + sway * 0.4 + k.lean * 40, baseY - k.h * 0.55, k.x + sway + k.lean * 70, baseY - k.h);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(125, 255, 176, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(k.x, baseY);
    ctx.quadraticCurveTo(k.x + sway * 0.4, baseY - k.h * 0.5, k.x + sway * 0.8, baseY - k.h * 0.82);
    ctx.stroke();
  }
  // Crystal shards.
  for (const s of decor.shards) {
    if (s.x < cam.x - 80 || s.x > cam.x + 1360) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.tilt);
    ctx.beginPath();
    ctx.moveTo(0, -s.h);
    ctx.lineTo(s.h * 0.22, 0);
    ctx.lineTo(-s.h * 0.22, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(195, 155, 255, 0.5)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 210, 255, 0.8)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
}

function siteRemainingCount(site) {
  return site.discoveries.filter((di) => !G.collected.has(DISCOVERIES[di].id)).length;
}

function drawSites(ctx, cam, t) {
  for (const site of SITES) {
    if (site.x < cam.x - 260 || site.x > cam.x + 1540) continue;
    const revealed = G.revealed.has(site.id);
    const remaining = siteRemainingCount(site);
    const pulse = 0.75 + Math.sin(t * 2.4 + site.x * 0.01) * 0.25;
    // Glow halo (only charted sites advertise themselves).
    if (revealed) {
      const grad = ctx.createRadialGradient(site.x, site.y, 4, site.x, site.y, 150 * pulse);
      grad.addColorStop(0, hexA(site.hue, 0.4));
      grad.addColorStop(1, hexA(site.hue, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(site.x, site.y, 150 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    drawSiteLandmark(ctx, site, t, revealed);
    if (revealed) {
      // Name plate + sample pips. The vent's plume rises through the
      // standard plate position, so its plate stack sits higher, clear
      // of the plume and above the compact chimney.
      const vent = site.kind === 'vent';
      const plateY = vent ? site.y - 165 : site.y - 108;
      const textY = vent ? site.y - 144 : site.y - 87;
      const pipY = vent ? site.y - 137 : site.y - 74;
      const survY = vent ? site.y - 108 : site.y - 56;
      ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = 'rgba(2,16,24,0.75)';
      const label = site.name.toUpperCase();
      const w = ctx.measureText(label).width + 18;
      ctx.fillRect(site.x - w / 2, plateY, w, 24);
      ctx.strokeStyle = hexA(site.hue, 0.8);
      ctx.lineWidth = 1;
      ctx.strokeRect(site.x - w / 2, plateY, w, 24);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, site.x, textY);
      for (let i = 0; i < site.discoveries.length; i++) {
        const done = G.collected.has(DISCOVERIES[site.discoveries[i]].id);
        ctx.beginPath();
        ctx.arc(site.x - (site.discoveries.length - 1) * 9 + i * 18, pipY, 5, 0, Math.PI * 2);
        ctx.fillStyle = done ? PALETTE.good : site.hue;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }
      if (remaining === 0) {
        ctx.fillStyle = PALETTE.good;
        ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('✓ SURVEYED', site.x, survY);
      }
    }
  }
}

function drawSiteLandmark(ctx, site, t, revealed) {
  const { x, y } = site;
  const dim = revealed ? 1 : 0.45;
  ctx.save();
  ctx.globalAlpha = dim;
  switch (site.kind) {
    case 'vent': {
      // Black smoker cone with an ember plume. Compact silhouette: the
      // whole landmark (plume + cone) fits between its name plate and
      // the sampling point, so the glowing site reads whole in frame.
      ctx.fillStyle = '#1a2b33';
      ctx.beginPath();
      ctx.moveTo(x - 44, y - 95); ctx.lineTo(x - 13, y - 138); ctx.lineTo(x + 11, y - 146);
      ctx.lineTo(x + 34, y - 95); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff9a3c'; ctx.lineWidth = 2.4; ctx.stroke();
      for (let i = 0; i < 11; i++) {
        const rise = ((t * 30 + i * 19) % 95);
        ctx.beginPath();
        ctx.arc(x + Math.sin(t * 2 + i * 2.1) * 10, y - 108 - rise, 5 + rise * 0.11, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, ${150 + i * 8}, 60, ${0.85 - rise * 0.005})`;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(x, y - 108, 20, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffc46b';
      ctx.fill();
      break;
    }
    case 'gate': {
      // Two pylons and a lintel: a drowned doorway.
      ctx.fillStyle = '#274b5c';
      ctx.fillRect(x - 58, y - 62, 20, 90);
      ctx.fillRect(x + 38, y - 62, 20, 90);
      ctx.fillRect(x - 66, y - 84, 132, 24);
      ctx.strokeStyle = '#7fe7ff'; ctx.lineWidth = 2;
      ctx.strokeRect(x - 58, y - 62, 20, 90);
      ctx.strokeRect(x + 38, y - 62, 20, 90);
      ctx.strokeRect(x - 66, y - 84, 132, 24);
      const shimmer = 0.35 + Math.sin(t * 1.8) * 0.15;
      ctx.fillStyle = `rgba(127, 231, 255, ${shimmer})`;
      ctx.fillRect(x - 36, y - 58, 72, 82);
      ctx.fillStyle = '#eafcff';
      ctx.font = 'bold 16px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('ᚱ ᚦ ᚨ', x, y - 70);
      break;
    }
    case 'crystal': {
      for (let i = -2; i <= 2; i++) {
        const h = 78 - Math.abs(i) * 16 + Math.sin(t + i) * 2;
        ctx.save();
        ctx.translate(x + i * 30, y + 58);
        ctx.rotate(i * 0.16);
        ctx.beginPath();
        ctx.moveTo(0, -h); ctx.lineTo(13, 0); ctx.lineTo(-13, 0); ctx.closePath();
        ctx.fillStyle = 'rgba(195,155,255,0.75)';
        ctx.fill();
        ctx.strokeStyle = '#e9dcff'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'wreck': {
      // Broken hull of the Meridian, tilted on the silt.
      ctx.save();
      ctx.translate(x, y + 30);
      ctx.rotate(-0.13);
      ctx.fillStyle = '#3d4a55';
      ctx.beginPath();
      ctx.moveTo(-110, 30); ctx.lineTo(-84, -26); ctx.lineTo(70, -34); ctx.lineTo(112, 8); ctx.lineTo(96, 34);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ffd76a';
      for (let i = 0; i < 5; i++) ctx.fillRect(-72 + i * 34, -16, 15, 11);
      ctx.fillStyle = '#2b6f8e';
      ctx.fillRect(-20, -58, 26, 28);
      ctx.restore();
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MERIDIAN', x, y + 52);
      break;
    }
    case 'kelp': {
      for (let i = -3; i <= 3; i++) {
        const sway = Math.sin(t * 0.8 + i * 1.3) * 12;
        const topY = y - 108 + Math.abs(i) * 12;
        ctx.strokeStyle = 'rgba(70,200,140,0.9)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(x + i * 26, y + 74);
        ctx.quadraticCurveTo(x + i * 26 + sway * 0.4, y - 30, x + i * 22 + sway, topY);
        ctx.stroke();
        // Leaves along the strand so it reads as kelp, not a pole.
        ctx.fillStyle = 'rgba(125,255,176,0.55)';
        for (let leaf = 0; leaf < 3; leaf++) {
          const ly = y + 40 - leaf * 44;
          const lx = x + i * 24 + sway * (0.2 + leaf * 0.22);
          ctx.beginPath();
          ctx.ellipse(lx + 8, ly, 11, 4.5, -0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(lx - 8, ly - 12, 10, 4, 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.beginPath();
      ctx.arc(x, y - 6, 10 + Math.sin(t * 2) * 2, 0, Math.PI * 2);
      ctx.fillStyle = '#7dffb0';
      ctx.fill();
      break;
    }
    case 'nest': {
      ctx.strokeStyle = 'rgba(155,232,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y + 34, 76, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const ex = x - 44 + i * 22;
        const ey = y + 26 + Math.sin(t * 2.4 + i * 1.7) * 3;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 8, 12, 0.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(220,250,255,0.85)';
        ctx.fill();
        ctx.strokeStyle = '#9be8ff';
        ctx.stroke();
      }
      break;
    }
    case 'heart': {
      const beat = 1 + Math.sin(t * 2.6) * 0.08;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(beat, beat);
      ctx.beginPath();
      ctx.moveTo(0, 34);
      ctx.bezierCurveTo(-52, 2, -40, -40, -14, -40);
      ctx.bezierCurveTo(-4, -40, 0, -30, 0, -22);
      ctx.bezierCurveTo(0, -30, 4, -40, 14, -40);
      ctx.bezierCurveTo(40, -40, 52, 2, 0, 34);
      ctx.closePath();
      const grad = ctx.createRadialGradient(0, -8, 4, 0, 0, 52);
      grad.addColorStop(0, '#ffd3de');
      grad.addColorStop(0.55, '#ff7d9c');
      grad.addColorStop(1, '#c2436b');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#ffe3ec';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + t * 0.4;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 66, y + Math.sin(a) * 44, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#ff7d9c';
        ctx.fill();
      }
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

function drawIceCeiling(ctx, cam, t) {
  const decor = buildDecor(G.query.seed);
  // Space above the ice: near-black sky with stars, seen when the camera
  // rises to the surface — the reminder that this ocean is on a moon.
  ctx.fillStyle = '#010409';
  ctx.fillRect(cam.x - 20, -240, 1320, 210);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const s of decor.stars) {
    if (s.x < cam.x - 20 || s.x > cam.x + 1300) continue;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ice slab with a jagged underside; its top edge is the surface line.
  ctx.beginPath();
  ctx.moveTo(cam.x - 20, -6);
  ctx.lineTo(cam.x + 1300, -6);
  ctx.lineTo(cam.x + 1300, ICE_BOTTOM - 16);
  for (let x = cam.x + 1300; x >= cam.x - 20; x -= 42) {
    const jag = Math.sin(x * 0.021) * 9 + Math.sin(x * 0.077) * 5;
    ctx.lineTo(x, ICE_BOTTOM + jag);
  }
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 0, 0, ICE_BOTTOM + 10);
  grad.addColorStop(0, '#f4fcff');
  grad.addColorStop(0.75, PALETTE.ice);
  grad.addColorStop(1, PALETTE.iceShade);
  ctx.fillStyle = grad;
  ctx.fill();
  // Cracks.
  ctx.strokeStyle = 'rgba(70, 150, 190, 0.55)';
  for (const c of decor.cracks) {
    if (c.x < cam.x - 60 || c.x > cam.x + 1340) continue;
    ctx.lineWidth = c.w;
    ctx.beginPath();
    ctx.moveTo(c.x, 8);
    ctx.lineTo(c.x + Math.sin(c.ang) * c.len * 0.4, c.len * 0.55);
    ctx.lineTo(c.x + Math.sin(c.ang) * c.len * 0.7, c.len);
    ctx.stroke();
  }
  // Holes: dark shaft, bright rim, surface lander silhouette, label.
  for (const hole of ICE_HOLES) {
    if (hole.x < cam.x - 220 || hole.x > cam.x + 1500) continue;
    ctx.fillStyle = '#06222f';
    ctx.fillRect(hole.x - 44, -6, 88, ICE_BOTTOM + 10);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(hole.x - 44, -6, 88, ICE_BOTTOM + 10);
    // Lander standing on the surface line, legs astride the hole.
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(hole.x - 27, -36, 54, 22);
    ctx.strokeStyle = '#7a5210';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(hole.x - 27, -36, 54, 22);
    ctx.fillStyle = '#2b6f8e';
    ctx.fillRect(hole.x - 9, -50, 18, 14);
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(hole.x - 24, -14); ctx.lineTo(hole.x - 42, -5);
    ctx.moveTo(hole.x + 24, -14); ctx.lineTo(hole.x + 42, -5);
    ctx.stroke();
    ctx.fillStyle = '#eafcff';
    ctx.fillRect(hole.x - 18, -30, 10, 8);
    ctx.fillRect(hole.x + 8, -30, 10, 8);
    // Winch cable + blinking beacon.
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hole.x, -14);
    ctx.lineTo(hole.x, ICE_BOTTOM + 66);
    ctx.stroke();
    // Winch gondola hanging in the shaft below the ice: the lander's
    // working platform, visible even when the surface body rides high
    // in the frame.
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hole.x, ICE_BOTTOM + 56); ctx.lineTo(hole.x - 17, ICE_BOTTOM + 66);
    ctx.moveTo(hole.x, ICE_BOTTOM + 56); ctx.lineTo(hole.x + 17, ICE_BOTTOM + 66);
    ctx.stroke();
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(hole.x - 17, ICE_BOTTOM + 66, 34, 30);
    ctx.strokeStyle = '#7a5210';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(hole.x - 17, ICE_BOTTOM + 66, 34, 30);
    ctx.fillStyle = '#bfefff';
    ctx.fillRect(hole.x - 10, ICE_BOTTOM + 74, 20, 10);
    const blink = Math.sin(t * 4 + hole.x) > 0 ? 1 : 0.25;
    ctx.beginPath();
    ctx.arc(hole.x, -55, 4, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 90, 90, ${blink})`;
    ctx.fill();
    // Label under the ice.
    ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(2,16,24,0.8)';
    const w = ctx.measureText(hole.label).width + 14;
    ctx.fillRect(hole.x - w / 2, ICE_BOTTOM + 16, w, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(hole.label, hole.x, ICE_BOTTOM + 20);
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('O₂ REFILL · REFIT', hole.x, ICE_BOTTOM + 40);
  }
}

function drawSonarRings(ctx, cam) {
  for (const ring of G.rings) {
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(77, 232, 255, ${0.85 * ring.alpha})`;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r * 0.82, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(77, 232, 255, ${0.35 * ring.alpha})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Echo blips where the ring met a site.
    for (const id of ring.hit) {
      const site = SITES.find((s) => s.id === id);
      if (!site) continue;
      ctx.beginPath();
      ctx.arc(site.x, site.y, 16 + ring.r * 0.02, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,255,255,${0.8 * ring.alpha})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  void cam;
}

function drawEels(ctx, cam, t) {
  for (const eel of G.eels) {
    if (eel.x < cam.x - 160 || eel.x > cam.x + 1440) continue;
    const ang = Math.atan2(eel.vy, eel.vx);
    ctx.save();
    ctx.translate(eel.x, eel.y);
    ctx.rotate(ang);
    // Sinuous glass body: chained segments with a travelling wave.
    ctx.strokeStyle = eel.state === 'chase' ? 'rgba(255,150,170,0.95)' : 'rgba(180,240,255,0.8)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const segX = -i * 9;
      const segY = Math.sin(eel.phase * 2.2 - i * 0.7) * (3 + i * 0.8);
      if (i === 0) ctx.moveTo(segX, segY); else ctx.lineTo(segX, segY);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const segX = -i * 9;
      const segY = Math.sin(eel.phase * 2.2 - i * 0.7) * (3 + i * 0.8) - 2;
      if (i === 0) ctx.moveTo(segX, segY); else ctx.lineTo(segX, segY);
    }
    ctx.stroke();
    // Head + eye.
    ctx.beginPath();
    ctx.arc(4, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(220,250,255,0.9)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(7, -2, 2, 0, Math.PI * 2);
    ctx.fillStyle = eel.state === 'chase' ? '#ff3355' : '#0a2e3d';
    ctx.fill();
    ctx.restore();
    if (eel.state === 'chase') {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ EEL', eel.x, eel.y - 22);
    }
    void t;
  }
}

function drawParticles(ctx, cam) {
  for (const p of G.particles) {
    if (p.x < cam.x - 30 || p.x > cam.x + 1310) continue;
    const fade = 1 - p.age / p.life;
    if (p.kind === 'bubble') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(200,245,255,${0.75 * fade})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (p.kind === 'spark') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(125,255,176,${fade})`;
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(220,245,255,${0.4 * fade})`;
      ctx.fill();
    }
  }
}

function drawWaypoint(ctx, cam, t) {
  if (!G.waypoint) return;
  const { x, y } = G.waypoint;
  const bob = Math.sin(t * 3) * 4;
  ctx.strokeStyle = PALETTE.lamp;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x, y + bob, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y + bob - 22); ctx.lineTo(x, y + bob - 8);
  ctx.moveTo(x, y + bob + 8); ctx.lineTo(x, y + bob + 22);
  ctx.moveTo(x - 22, y + bob); ctx.lineTo(x - 8, y + bob);
  ctx.moveTo(x + 8, y + bob); ctx.lineTo(x + 22, y + bob);
  ctx.stroke();
  ctx.fillStyle = PALETTE.lamp;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WAYPOINT', x, y + bob - 28);
  void cam;
}

// Darkness vignette by depth: a soft dark wash whose centre is lifted by a
// radial light pool around the rover, so the trench feels dark but readable.
function drawDarkness(ctx, cam) {
  const zone = zoneAt(G.rover.y);
  const dark = zone.darkness;
  if (dark <= 0.02) return;
  ctx.save();
  ctx.fillStyle = `rgba(0, 4, 10, ${dark * 0.42})`;
  ctx.fillRect(cam.x - 20, cam.y - 20, 1320, 760);
  const lampR = 300 + G.upgrades.lamp * 80;
  const grad = ctx.createRadialGradient(G.rover.x, G.rover.y, 20, G.rover.x, G.rover.y, lampR);
  grad.addColorStop(0, `rgba(120, 220, 255, ${dark * 0.16})`);
  grad.addColorStop(1, 'rgba(120, 220, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(G.rover.x, G.rover.y, lampR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function hexA(hex, alpha) {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
