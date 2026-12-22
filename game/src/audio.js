// audio.js — procedural WebAudio: clicks, keypad beeps, locks, bells, water.
// No audio files; every sound is synthesized so the game loads offline.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (muted || !ensureContext()) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, gain = 0.08, when = 0, lowpass = 900) {
  if (muted || !ensureContext()) return;
  const t = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  click() { tone(660, 0.06, 'triangle', 0.07); },
  pickup() { tone(523, 0.09, 'sine', 0.1); tone(784, 0.12, 'sine', 0.1, 0.07); },
  beep(digit) { tone(620 + digit * 45, 0.09, 'square', 0.045); },
  deny() { tone(196, 0.22, 'sawtooth', 0.07); tone(165, 0.28, 'sawtooth', 0.07, 0.1); },
  unlock() {
    noiseBurst(0.08, 0.12, 0, 2400);
    tone(392, 0.14, 'triangle', 0.11, 0.05);
    tone(587, 0.2, 'triangle', 0.11, 0.16);
    tone(880, 0.3, 'sine', 0.09, 0.3);
  },
  bell() { tone(1046, 1.4, 'sine', 0.14); tone(1568, 0.9, 'sine', 0.05); tone(1046, 1.2, 'sine', 0.1, 0.55); },
  valve() { noiseBurst(0.35, 0.1, 0, 1600); tone(240, 0.3, 'sine', 0.06, 0, 140); },
  splash() { noiseBurst(0.7, 0.13, 0, 700); tone(180, 0.6, 'sine', 0.05, 0, 90); },
  page() { noiseBurst(0.18, 0.06, 0, 3200); },
  creak() { tone(140, 0.5, 'sawtooth', 0.035, 0, 210); },
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.45, 'triangle', 0.12, i * 0.16)); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }
