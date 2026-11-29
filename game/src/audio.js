// Topple Yard sounds: short synthesized blips and thuds with WebAudio.
// No audio files, no network. Everything is created after the player's
// first gesture, so autoplay rules never block the game.
let audioCtx = null;
let lastThud = 0;

export function unlockAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext ?? window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
  } catch {
    audioCtx = null;
  }
}

function tone(freq, dur, type, gain) {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const amp = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.5), now + dur);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(amp).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + dur);
}

function noise(dur, gain, low) {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const len = Math.floor(audioCtx.sampleRate * dur);
  const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = low;
  const amp = audioCtx.createGain();
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(filter).connect(amp).connect(audioCtx.destination);
  src.start(now);
}

// A thud whose pitch follows the impact strength. Throttled: at most one
// every 60 ms, so a collapsing tower is a rumble, not a stutter.
export function playThud(strength) {
  if (!audioCtx) return;
  const now = performance.now();
  if (now - lastThud < 60) return;
  lastThud = now;
  const v = Math.min(1, strength / 900);
  noise(0.09, 0.12 + v * 0.25, 300 + v * 500);
  tone(90 + v * 60, 0.1, 'sine', 0.1 + v * 0.15);
}

export function playClick() {
  tone(660, 0.06, 'triangle', 0.12);
}

export function playBoom() {
  noise(0.5, 0.5, 900);
  tone(70, 0.5, 'sine', 0.4);
}

export function playWin() {
  tone(523, 0.12, 'triangle', 0.2);
  setTimeout(() => tone(659, 0.12, 'triangle', 0.2), 110);
  setTimeout(() => tone(784, 0.22, 'triangle', 0.22), 220);
}
