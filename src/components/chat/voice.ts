"use client";
/**
 * Pove reading the check aloud. It is off until the person says yes (the choice is remembered on
 * this phone), it stops the moment they answer, and recordings come from public/voice/questions/.
 * A question is only read if its recording matches its current words (see src/lib/voice/lines).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import manifest from "@/lib/voice/question-voice.json";

const KEY = "poveon.voice.v1";
export type VoicePref = "on" | "off" | null;
const CLIPS = manifest as Record<string, string>;
export const hasClip = (key: string, text: string) => CLIPS[key] === text;

// One audio element for the whole visit: phones allow it to keep playing once a tap has started it.
let el: HTMLAudioElement | null = null;
const audio = () => (el ??= new Audio());

export function useVoice(enabled = true) {
  const [pref, setPref] = useState<VoicePref>(null);
  const [ready, setReady] = useState(false);
  const queue = useRef<string[]>([]);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved choice once on the phone
    try { const v = window.localStorage.getItem(KEY); setPref(v === "on" || v === "off" ? v : null); } catch { /* private mode */ }
    setReady(true);
  }, []);

  const nextRef = useRef<() => void>(() => {});
  const next = useCallback(() => {
    const a = audio();
    const src = queue.current.shift();
    if (!src) { setPlaying(false); return; }
    a.src = src;
    a.onended = () => nextRef.current();
    a.onerror = () => nextRef.current();
    setPlaying(true);
    void a.play().catch(() => { queue.current = []; setPlaying(false); });
  }, []);

  useEffect(() => { nextRef.current = next; }, [next]);

  const stop = useCallback(() => {
    queue.current = [];
    if (el) { el.onended = null; el.pause(); }
    setPlaying(false);
  }, []);

  /** Plays the recordings in order (those that exist and match their words). */
  const say = useCallback((lines: { key: string; text: string }[]) => {
    stop();
    queue.current = lines.filter((l) => hasClip(l.key, l.text)).map((l) => `/voice/questions/${l.key}.mp3`);
    next();
  }, [next, stop]);

  /** Must run inside a tap, so the phone lets the voice play from then on. */
  const choose = useCallback((on: boolean, intro?: { key: string; text: string }) => {
    try { window.localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* private mode */ }
    setPref(on ? "on" : "off");
    if (on && intro) say([intro]); else stop();
  }, [say, stop]);

  useEffect(() => stop, [stop]);
  return { pref: enabled ? pref : "off" as VoicePref, ready, playing, say, stop, choose, canAsk: enabled && ready && pref === null };
}
