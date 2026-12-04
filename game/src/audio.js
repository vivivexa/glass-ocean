// audio.js — WebAudio synth: sonar ping, sample chime, alarms, refit clunks.
// Everything is generated at runtime; the context starts on first gesture
// and every call is wrapped so audio can never break the game.

let ctx = null;
let master = null;

export function ensureAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type = 'sine', gain = 0.5, slideTo = null, delay = 0) {
  try {
    if (!ctx || !master) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Audio is decoration; silence is always acceptable.
  }
}

export function playPing() {
  tone(1180, 0.5, 'sine', 0.5, 880);
  tone(2360, 0.22, 'sine', 0.16, 1760, 0.02);
}

export function playSampleChime() {
  tone(660, 0.18, 'triangle', 0.4);
  tone(880, 0.22, 'triangle', 0.4, null, 0.09);
  tone(1320, 0.34, 'sine', 0.35, null, 0.18);
}

export function playAlarm() {
  tone(440, 0.16, 'square', 0.22);
  tone(440, 0.16, 'square', 0.22, null, 0.22);
}

export function playBite() {
  tone(180, 0.2, 'sawtooth', 0.4, 70);
  tone(90, 0.28, 'square', 0.25, 50, 0.03);
}

export function playRefit() {
  tone(220, 0.12, 'square', 0.25);
  tone(330, 0.14, 'square', 0.25, null, 0.1);
  tone(520, 0.2, 'triangle', 0.35, null, 0.2);
}

export function playClick() {
  tone(760, 0.06, 'triangle', 0.25);
}

export function playWin() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.35, null, i * 0.13));
}
