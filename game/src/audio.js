// audio.js - all sound is synthesized with WebAudio, no files.
let ctx = null, muted = false, engineOsc = null, engineGain = null, sirenTimer = 0;
export function initAudio() {
  if (ctx) return;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
}
export function sfx(name) {
  if (!ctx || muted) return;
  if (name === 'pickup') { tone(660, 0.12, 'square', 0.12); setTimeout(() => tone(990, 0.16, 'square', 0.12), 70); }
  else if (name === 'crash') tone(120, 0.25, 'sawtooth', 0.25, -70);
  else if (name === 'door') tone(220, 0.1, 'triangle', 0.14);
  else if (name === 'punch') tone(180, 0.09, 'square', 0.18, -60);
  else if (name === 'cash') { tone(880, 0.1, 'triangle', 0.15); setTimeout(() => tone(1320, 0.18, 'triangle', 0.15), 80); }
  else if (name === 'fail') tone(200, 0.4, 'sawtooth', 0.16, -120);
  else if (name === 'complete') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.16), i * 110));
}
export function engine(speedRatio, dt) {
  if (!ctx || muted) { if (engineGain) engineGain.gain.value = 0; return; }
  if (!engineOsc) {
    engineOsc = ctx.createOscillator(); engineGain = ctx.createGain();
    engineOsc.type = 'sawtooth'; engineGain.gain.value = 0;
    engineOsc.connect(engineGain).connect(ctx.destination); engineOsc.start();
  }
  engineOsc.frequency.value = 55 + Math.abs(speedRatio) * 130;
  engineGain.gain.value = 0.015 + Math.abs(speedRatio) * 0.035;
}
export function stopEngine() { if (engineGain) engineGain.gain.value = 0; }
export function siren(active, dt) {
  if (!active || !ctx || muted) return;
  sirenTimer -= dt;
  if (sirenTimer <= 0) { tone(720, 0.28, 'triangle', 0.05, 260); sirenTimer = 0.55; }
}
