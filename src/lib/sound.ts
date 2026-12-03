/**
 * Small, soft sounds for the chapter breaks, made in the browser (no audio files to download).
 * Browsers only allow sound after a tap, so unlockSound() is called on every answer tap; after that
 * the breaks can play. People can switch sound off, and the choice is remembered on their phone.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  return ctx;
}

/** Call from a tap: creates or wakes the audio so later sounds are allowed. */
export function unlockSound() {
  try {
    const c = audio();
    if (c && c.state === "suspended") void c.resume();
  } catch {}
}

const KEY = "pv.sound";
export function soundOn(): boolean {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export function setSoundOn(on: boolean) {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch {}
}

/** One soft note with a quick rise and a gentle fade. */
function note(freq: number, at: number, dur: number, { type = "sine" as OscillatorType, vol = 0.12, to }: { type?: OscillatorType; vol?: number; to?: number } = {}) {
  const c = audio();
  if (!c || !master) return;
  const t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** A soft, short "tap" of filtered noise (footsteps). */
function tap(at: number, vol = 0.08) {
  const c = audio();
  if (!c || !master) return;
  const t = c.currentTime + at;
  const len = Math.floor(c.sampleRate * 0.08);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf;
  f.type = "lowpass";
  f.frequency.value = 700;
  g.gain.value = vol;
  s.connect(f).connect(g).connect(master);
  s.start(t);
}

/** "Lub-dub": two low, soft thumps. */
export function heartbeat() {
  note(70, 0, 0.16, { vol: 0.5, to: 42 });
  note(140, 0, 0.06, { vol: 0.08, to: 80 });
  note(82, 0.2, 0.14, { vol: 0.35, to: 50 });
}

/** A gentle two-note chime. */
export function chime() {
  note(784, 0, 0.9, { type: "triangle", vol: 0.07 });
  note(1175, 0.14, 1.1, { type: "triangle", vol: 0.06 });
}

/** One footstep. */
export function footstep() {
  tap(0, 0.07);
}

/** A quiet, slow lullaby of three falling notes. */
export function lullaby() {
  note(523, 0, 1.4, { vol: 0.06 });
  note(440, 0.7, 1.4, { vol: 0.055 });
  note(392, 1.4, 2, { vol: 0.05 });
}

/** A small, bright celebration for the end. */
export function celebrate() {
  [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.11, 0.6, { type: "triangle", vol: 0.08 }));
  note(1568, 0.5, 0.9, { type: "sine", vol: 0.04 });
}
