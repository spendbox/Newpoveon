"use client";
/**
 * Calming background sounds for tinnitus (sound enrichment): rain, ocean waves, a fan and a warm
 * tone. All made on the phone from noise and filters, so there are no files to download and
 * nothing ever jumps when it repeats. One sound plays at a time.
 */
import { audioCtx } from "@/components/video/player";

export type Scape = "rain" | "ocean" | "fan" | "tone";
export const SCAPES: { id: Scape; name: string; sub: string }[] = [
  { id: "rain", name: "Rain", sub: "Steady, soft rain" },
  { id: "ocean", name: "Ocean waves", sub: "Slow waves rolling in" },
  { id: "fan", name: "Fan", sub: "A low, even hum" },
  { id: "tone", name: "Warm tone", sub: "A gentle, slow chord" },
];

let playing: { kind: Scape; master: GainNode; nodes: AudioScheduledSourceNode[] } | null = null;
const noiseCache = new Map<string, AudioBuffer>();

/** Eight seconds of noise: "pink" is softer than white, "brown" deeper still. */
function noise(c: AudioContext, colour: "pink" | "brown"): AudioBuffer {
  const hit = noiseCache.get(colour);
  if (hit) return hit;
  const len = c.sampleRate * 8;
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (colour === "pink") {
        b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11;
      } else {
        last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2;
      }
    }
    // Blend the last half second into the start, so the loop point can't be heard.
    const fade = c.sampleRate / 2;
    for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = d[i] * k + d[len - fade + i] * (1 - k); }
  }
  noiseCache.set(colour, buf);
  return buf;
}

function build(c: AudioContext, kind: Scape, out: AudioNode): AudioScheduledSourceNode[] {
  const t = c.currentTime;
  const loop = (colour: "pink" | "brown") => { const s = c.createBufferSource(); s.buffer = noise(c, colour); s.loop = true; s.loopEnd = 7.5; return s; };
  const filter = (type: BiquadFilterType, f: number, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  if (kind === "rain") {
    const s = loop("pink"); const hp = filter("highpass", 500); const lp = filter("lowpass", 7000);
    s.connect(hp); hp.connect(lp); lp.connect(out); s.start(t); return [s];
  }
  if (kind === "fan") {
    const s = loop("brown"); const lp = filter("lowpass", 450); const g = c.createGain(); g.gain.value = 1.4;
    s.connect(lp); lp.connect(g); g.connect(out); s.start(t); return [s];
  }
  if (kind === "ocean") {
    // Deep noise whose loudness and brightness rise and fall, about one wave every 9 seconds.
    const s = loop("brown"); const lp = filter("lowpass", 700); const g = c.createGain(); g.gain.value = 0.55;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.11;
    const depth = c.createGain(); depth.gain.value = 0.45; lfo.connect(depth); depth.connect(g.gain);
    const fdepth = c.createGain(); fdepth.gain.value = 350; lfo.connect(fdepth); fdepth.connect(lp.frequency);
    s.connect(lp); lp.connect(g); g.connect(out); s.start(t); lfo.start(t); return [s, lfo];
  }
  // Warm tone: a soft chord that swells every 16 seconds.
  const swell = c.createGain(); swell.gain.value = 0.7;
  const lfo = c.createOscillator(); lfo.frequency.value = 1 / 16; const depth = c.createGain(); depth.gain.value = 0.3;
  lfo.connect(depth); depth.connect(swell.gain); const lp = filter("lowpass", 1000); swell.connect(lp); lp.connect(out);
  const oscs = [[110, 0.3], [164.8, 0.2], [220, 0.15], [277.2, 0.08], [329.6, 0.06]].map(([f, v]) => {
    const o = c.createOscillator(); o.frequency.value = f; const g = c.createGain(); g.gain.value = v; o.connect(g); g.connect(swell); o.start(t); return o;
  });
  lfo.start(t);
  return [...oscs, lfo];
}

/** Plays a sound (stopping any other), fading in. volume is 0 to 1. */
export function playScape(kind: Scape, volume: number) {
  const c = audioCtx();
  if (!c) return;
  void c.resume();
  stopScape(0.8);
  const master = c.createGain();
  master.gain.setValueAtTime(0, c.currentTime);
  master.gain.linearRampToValueAtTime(level(volume), c.currentTime + 2);
  master.connect(c.destination);
  playing = { kind, master, nodes: build(c, kind, master) };
}

/** Quiet at the bottom of the slider, so the "mixing point" is easy to find. */
const level = (v: number) => Math.max(0, Math.min(1, v)) ** 2 * 0.9;

export function setScapeVolume(volume: number) {
  const c = audioCtx();
  if (!c || !playing) return;
  playing.master.gain.setTargetAtTime(level(volume), c.currentTime, 0.1);
}

export function stopScape(fade = 2) {
  const c = audioCtx();
  if (!c || !playing) { playing = null; return; }
  const { master, nodes } = playing;
  playing = null;
  const t = c.currentTime;
  master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + fade);
  for (const n of nodes) { try { n.stop(t + fade + 0.1); } catch {} }
}

export const scapePlaying = () => playing?.kind ?? null;
