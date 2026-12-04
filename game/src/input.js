// input.js — keyboard + mouse capture. The loop reads intents from here;
// no game logic lives in event handlers beyond queuing one-shot actions.

import { G } from './state.js';
import { ensureAudio } from './audio.js';

const pressedOnce = new Set();

export function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    ensureAudio();
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (!G.keys.has(k)) pressedOnce.add(k);
    G.keys.add(k);
  });
  window.addEventListener('keyup', (e) => {
    G.keys.delete(e.key.toLowerCase());
  });
  window.addEventListener('blur', () => G.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    G.mouse.x = ((e.clientX - rect.left) / rect.width) * 1280;
    G.mouse.y = ((e.clientY - rect.top) / rect.height) * 720;
  });
  canvas.addEventListener('mousedown', (e) => {
    ensureAudio();
    G.mouse.down = true;
    pressedOnce.add('mouse-click');
    const rect = canvas.getBoundingClientRect();
    G.mouse.x = ((e.clientX - rect.left) / rect.width) * 1280;
    G.mouse.y = ((e.clientY - rect.top) / rect.height) * 720;
  });
  window.addEventListener('mouseup', () => { G.mouse.down = false; });
  canvas.addEventListener('touchstart', (e) => {
    ensureAudio();
    const t = e.touches[0];
    if (!t) return;
    const rect = canvas.getBoundingClientRect();
    G.mouse.x = ((t.clientX - rect.left) / rect.width) * 1280;
    G.mouse.y = ((t.clientY - rect.top) / rect.height) * 720;
    pressedOnce.add('mouse-click');
  }, { passive: true });
}

export function wasPressed(key) {
  if (pressedOnce.has(key)) {
    pressedOnce.delete(key);
    return true;
  }
  return false;
}

export function clearPressed() {
  pressedOnce.clear();
}

export function isDown(...keys) {
  return keys.some((k) => G.keys.has(k));
}

// Desired swim vector from WASD / arrows.
export function swimVector() {
  let x = 0;
  let y = 0;
  if (isDown('a', 'arrowleft')) x -= 1;
  if (isDown('d', 'arrowright')) x += 1;
  if (isDown('w', 'arrowup')) y -= 1;
  if (isDown('s', 'arrowdown')) y += 1;
  const m = Math.hypot(x, y);
  if (m > 1) { x /= m; y /= m; }
  return { x, y };
}

export function updateMouseWorld() {
  G.mouse.worldX = G.camera.x + G.mouse.x;
  G.mouse.worldY = G.camera.y + G.mouse.y;
}
