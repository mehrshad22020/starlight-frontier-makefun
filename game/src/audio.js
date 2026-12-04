// Starlight Frontier — synthesized sound effects.
// No audio files: every sound is a small WebAudio oscillator phrase, so the
// game stays static files only. M toggles mute.

export function createAudio() {
  const audio = { ctx: null, muted: false };
  return audio;
}

function ensureContext(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
    return audio.ctx;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audio.ctx = new Ctor();
    return audio.ctx;
  } catch {
    return null;
  }
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur + 0.02);
}

export function playScan(audio) {
  tone(audio, 880, 0.35, 'sine', 0.14, 1760);
  setTimeout(() => tone(audio, 1320, 0.25, 'sine', 0.1, 1980), 90);
}

export function playPickup(audio) {
  tone(audio, 520, 0.12, 'triangle', 0.12, 780);
}

export function playDock(audio) {
  tone(audio, 330, 0.3, 'triangle', 0.12, 495);
  setTimeout(() => tone(audio, 495, 0.35, 'triangle', 0.12, 660), 140);
}

export function playAlarm(audio) {
  tone(audio, 220, 0.4, 'square', 0.06, 160);
}

export function playWin(audio) {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => tone(audio, f, 0.5, 'triangle', 0.14), i * 160);
  });
}

export function playLose(audio) {
  [392, 330, 262, 196].forEach((f, i) => {
    setTimeout(() => tone(audio, f, 0.5, 'sawtooth', 0.08), i * 180);
  });
}

export function playClick(audio) {
  tone(audio, 660, 0.07, 'sine', 0.08);
}
