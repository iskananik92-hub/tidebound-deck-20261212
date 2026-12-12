// audio.js — tiny WebAudio synth: no audio files, everything is oscillators.
let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

export const sfx = {
  card() { tone(520, 0.09, 'triangle', 0.08, 760); },
  hit(big = false) { tone(big ? 140 : 220, 0.16, 'square', big ? 0.16 : 0.1, 60); },
  block() { tone(330, 0.12, 'triangle', 0.1, 240); },
  heal() { tone(523, 0.18, 'sine', 0.1); tone(784, 0.22, 'sine', 0.1, null, 0.09); },
  burn() { tone(900, 0.2, 'sawtooth', 0.05, 300); },
  turn() { tone(392, 0.1, 'triangle', 0.08); },
  hurt() { tone(180, 0.2, 'sawtooth', 0.12, 90); },
  reward() { [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.1, null, i * 0.08)); },
  victory() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, null, i * 0.12)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'sine', 0.11, null, i * 0.16)); },
  click() { tone(660, 0.05, 'triangle', 0.05); },
};
