"use client";
/**
 * Sound for the tools: a calm voice that guides breathing and exercises, a soft chime, and a quiet
 * music bed underneath. One on/off switch for all of it, remembered on this phone.
 * Phones only play sound that starts from a tap, so every guide starts from a button.
 */
import { useSyncExternalStore } from "react";
import { audioCtx, load } from "@/components/video/player";

const PREF = "poveon.sound.v1";
const listeners = new Set<() => void>();

export function soundOn(): boolean {
  try { return window.localStorage.getItem(PREF) !== "off"; } catch { return true; }
}
export function setSoundOn(on: boolean) {
  try { window.localStorage.setItem(PREF, on ? "on" : "off"); } catch {}
  if (!on) stopBed(0.4);
  listeners.forEach((l) => l());
}
/** The switch's current state, for components. */
export function useSoundOn() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, soundOn, () => true);
}

const CUES = "/audio/tools/cues/";
let voiceOut: GainNode | null = null;

/** Says one of the recorded guide lines (src/lib/tools/guide-cues.json). */
export async function say(key: string) {
  if (!soundOn()) return;
  const c = audioCtx();
  if (!c) return;
  void c.resume();
  const b = await load(c, `${CUES}${key}.mp3`);
  if (!b || !soundOn()) return;
  if (!voiceOut) { voiceOut = c.createGain(); voiceOut.gain.value = 0.95; voiceOut.connect(c.destination); }
  const s = c.createBufferSource();
  s.buffer = b; s.connect(voiceOut); s.start();
}

/** A soft bell, made on the phone (no file): used once the voice has done the first few breaths. */
export function chime(high = false) {
  if (!soundOn()) return;
  const c = audioCtx();
  if (!c) return;
  void c.resume();
  const t = c.currentTime;
  const g = c.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
  g.connect(c.destination);
  for (const [f, v] of [[high ? 659 : 523, 1], [high ? 1318 : 1046, 0.25]] as const) {
    const o = c.createOscillator(); const og = c.createGain();
    o.type = "sine"; o.frequency.value = f; og.gain.value = v;
    o.connect(og); og.connect(g); o.start(t); o.stop(t + 2.5);
  }
}

let bed: { stop: (at: number) => void; gain: GainNode } | null = null;

/** A warm, slow chord (A, E, A, C sharp, E), made on the phone so it never jumps when it repeats. */
const BED_NOTES: [number, number][] = [[110, 0.05], [164.8, 0.035], [220, 0.025], [277.2, 0.012], [329.6, 0.01]];

/** Starts the quiet music bed, fading in. It gently swells and settles every 16 seconds. */
export async function startBed(level = 0.55) {
  if (!soundOn() || bed) return;
  const c = audioCtx();
  if (!c) return;
  await c.resume().catch(() => {});
  if (bed || !soundOn()) return;
  const t = c.currentTime;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(level * 6, t + 3);
  gain.connect(c.destination);
  const swell = c.createGain(); swell.gain.value = 0.72;
  const lfo = c.createOscillator(); lfo.frequency.value = 1 / 16;
  const depth = c.createGain(); depth.gain.value = 0.28;
  lfo.connect(depth); depth.connect(swell.gain);
  const filter = c.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 900;
  swell.connect(filter); filter.connect(gain);
  const oscs = BED_NOTES.map(([f, v]) => {
    const o = c.createOscillator(); o.type = "sine"; o.frequency.value = f;
    const g = c.createGain(); g.gain.value = v; o.connect(g); g.connect(swell); o.start(t);
    return o;
  });
  lfo.start(t);
  bed = { gain, stop: (at) => { for (const o of [...oscs, lfo]) { try { o.stop(at); } catch {} } } };
}

/** Fades the music bed out. */
export function stopBed(fade = 2.5) {
  const c = audioCtx();
  if (!bed || !c) { bed = null; return; }
  const { stop, gain } = bed;
  bed = null;
  const t = c.currentTime;
  gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(0, t + fade);
  stop(t + fade + 0.1);
}

// Phones only let sound start inside a tap. Unlock it on the first tap anywhere on the page, so a
// guide that starts a moment later (after a button press) can still be heard.
if (typeof window !== "undefined") {
  const unlock = () => { void audioCtx()?.resume(); };
  for (const ev of ["pointerdown", "touchend", "keydown"]) window.addEventListener(ev, unlock, { capture: true, passive: true });
}
