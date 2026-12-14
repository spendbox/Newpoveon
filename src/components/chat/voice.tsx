"use client";
/**
 * Pove reading the check aloud. Once the person has chosen audio (on the welcome screen), every
 * question is read as it appears, and it stops the moment they answer. They can switch it off from
 * the speaker button in the chat. Recordings come from public/voice/questions/, and a line is only
 * played if its recording matches its current words (see src/lib/voice/lines).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import manifest from "@/lib/voice/question-voice.json";

const KEY = "poveon.voice.v1";
export type VoicePref = "on" | "off" | null;
const CLIPS = manifest as Record<string, string>;
export const hasClip = (key: string, text: string) => CLIPS[key] === text;

// One audio element for the whole visit: phones let it keep playing once a tap has started it.
let el: HTMLAudioElement | null = null;
const audio = () => (el ??= new Audio());
const listeners = new Set<() => void>();
const read = (): VoicePref => { try { const v = window.localStorage.getItem(KEY); return v === "on" || v === "off" ? v : null; } catch { return null; } };

export function useVoice(enabled = true) {
  const [pref, setPref] = useState<VoicePref>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const queue = useRef<string[]>([]);
  const gen = useRef(0); // bumps on every new request, so an interrupted play never wipes the next one
  const nextRef = useRef<() => void>(() => {});

  useEffect(() => {
    const sync = () => setPref(read());
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved choice once on the phone
    sync(); setReady(true);
    listeners.add(sync);
    return () => { listeners.delete(sync); };
  }, []);

  const next = useCallback(() => {
    const a = audio();
    const src = queue.current.shift();
    if (!src) { setPlaying(false); return; }
    const mine = gen.current;
    a.src = src;
    a.onended = () => nextRef.current();
    a.onerror = () => nextRef.current();
    setPlaying(true);
    a.play().catch((e: unknown) => {
      if (mine !== gen.current || (e as { name?: string })?.name === "AbortError") return;
      queue.current = []; setPlaying(false);
    });
  }, []);
  useEffect(() => { nextRef.current = next; }, [next]);

  const stop = useCallback(() => {
    gen.current++;
    queue.current = [];
    if (el) { el.onended = null; el.onerror = null; el.pause(); }
    setPlaying(false);
  }, []);

  /** Plays the recordings in order (those that exist and match their words). */
  const say = useCallback((lines: { key: string; text: string }[]) => {
    stop();
    queue.current = lines.filter((l) => hasClip(l.key, l.text)).map((l) => `/voice/questions/${l.key}.mp3`);
    next();
  }, [next, stop]);

  /** Save the choice (inside a tap, so the phone lets the voice play from then on). */
  const choose = useCallback((on: boolean) => {
    try { window.localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* private mode */ }
    setPref(on ? "on" : "off");
    listeners.forEach((f) => f());
    if (!on) stop();
  }, [stop]);

  useEffect(() => stop, [stop]);
  return { pref: enabled ? pref : ("off" as VoicePref), ready, playing, say, stop, choose };
}

/** The speaker button in the chat header: switches Pove's voice on or off. */
export function VoiceToggle({ on, onToggle, dark }: { on: boolean; onToggle: () => void; dark?: boolean }) {
  return (
    <button type="button" onClick={onToggle} aria-label={on ? "Turn the voice off" : "Turn the voice on"} aria-pressed={on}
      className={`relative flex h-10 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] font-bold ${dark ? "hover:bg-white/10" : "hover:bg-surface-2"} ${on ? "" : "opacity-60"}`}>
      <span className="relative flex h-5 w-5 items-center justify-center">
        <Icon name="sound" size={20} strokeWidth={2} />
        {!on && <span className="absolute h-[2px] w-6 rotate-45 rounded bg-current" aria-hidden="true" />}
      </span>
      <span className="hidden min-[360px]:inline">{on ? "Voice on" : "Voice off"}</span>
    </button>
  );
}
