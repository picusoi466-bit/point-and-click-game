// Luma and the Last Light — sound: every note synthesized live with WebAudio.
// No audio files, no network: a tiny synth that clicks, chimes, creaks and celebrates.

let audioContext = null;
let muted = false;

/** Create (or reuse) the audio context. Call from a user gesture so browsers allow it. */
export function ensureAudio() {
  if (!audioContext) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  }
  if (audioContext.state === 'suspended') void audioContext.resume();
  return audioContext;
}

export function isMuted() {
  return muted;
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

/** One soft oscillator note: frequency, seconds, shape and loudness. */
function playTone(freq, seconds, type = 'sine', gain = 0.08, when = 0, slideTo = null) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

/** A soft click for walking and selecting. */
export function playClick() {
  playTone(520, 0.07, 'triangle', 0.05);
}

/** A two-note chime when something is picked up. */
export function playPickup() {
  playTone(660, 0.12, 'sine', 0.09);
  playTone(880, 0.18, 'sine', 0.09, 0.09);
}

/** A low wooden creak for the door and the drawer. */
export function playCreak() {
  playTone(140, 0.5, 'sawtooth', 0.03, 0, 70);
  playTone(210, 0.35, 'triangle', 0.03, 0.08, 120);
}

/** A warm blip when a line of dialogue opens. */
export function playTalk() {
  playTone(440, 0.09, 'sine', 0.05);
  playTone(554, 0.09, 'sine', 0.04, 0.07);
}

/** A rising arpeggio when the lamp catches fire. */
export function playSuccess() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => playTone(freq, 0.35, 'sine', 0.09, i * 0.13));
  playTone(1319, 0.6, 'sine', 0.07, notes.length * 0.13);
}

/** A dull thud for a use that does not work. */
export function playNope() {
  playTone(180, 0.12, 'square', 0.03, 0, 120);
}
