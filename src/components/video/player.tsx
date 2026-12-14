"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons";
import type { Timeline } from "@/lib/video/timeline";

/** One sound context for the visit. Phones only allow sound that starts from a tap, so the
 *  button that opens a video calls primeAudio() straight away, in the tap itself. */
let shared: AudioContext | null = null;
export function audioCtx(): AudioContext | null {
  if (shared || typeof window === "undefined") return shared;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  try { shared = AC ? new AC() : null; } catch { shared = null; }
  return shared;
}
export function primeAudio() { void audioCtx()?.resume(); }

/** Decoded voice clips, kept for the visit so replays and other videos reuse them. */
const decoded = new Map<string, Promise<AudioBuffer | null>>();
export function load(ctx: AudioContext, src: string) {
  let p = decoded.get(src);
  if (!p) {
    p = fetch(src).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((b) => ctx.decodeAudioData(b)).catch(() => null);
    decoded.set(src, p);
  }
  return p;
}

type Status = "loading" | "playing" | "paused" | "ended";

/**
 * Full-screen player for videos drawn live in the browser. `render(t)` draws the picture for
 * moment t (seconds); the voice clips play on the same clock, so picture and voice stay in step.
 * Tap the picture to pause. Captions are always on, so it works with the sound off too.
 */
export function VideoPlayer({ timeline, render, label, onClose, onEnded, bg = "#161B22" }: {
  timeline: Timeline; render: (t: number) => ReactNode; label: string; onClose: () => void; bg?: string;
  /** Called when the video plays to its end. */ onEnded?: () => void;
}) {
  const [t, setT] = useState(0);
  const [status, setStatus] = useState<Status>("loading");
  const ctx = useRef<AudioContext | null>(null);
  const zero = useRef(0); // the audio clock's time at t = 0
  const sources = useRef<AudioBufferSourceNode[]>([]);
  const out = useRef<GainNode[]>([]);
  const raf = useRef(0);
  const fallback = useRef<{ base: number; at: number } | null>(null); // clock when audio isn't available
  const closeBtn = useRef<HTMLButtonElement>(null);
  const D = timeline.duration;
  const endedCb = useRef(onEnded);
  useEffect(() => { endedCb.current = onEnded; });
  useEffect(() => { if (status === "ended") endedCb.current?.(); }, [status]);

  const now = useCallback(() => {
    if (ctx.current) return ctx.current.currentTime - zero.current;
    const f = fallback.current; return f ? f.base + (performance.now() - f.at) / 1000 : 0;
  }, []);

  // The frame loop lives in a ref so it can schedule itself.
  const tick = useRef<() => void>(() => {});
  useEffect(() => {
    tick.current = () => {
      const x = now();
      if (x >= D) { setT(D); setStatus("ended"); return; }
      setT(x); raf.current = requestAnimationFrame(tick.current);
    };
  }, [D, now]);
  const loop = () => { raf.current = requestAnimationFrame(tick.current); };

  const stopAll = useCallback(() => {
    sources.current.forEach((s) => { try { s.stop(); } catch {} });
    out.current.forEach((g) => g.disconnect());
    sources.current = []; out.current = [];
  }, []);

  const start = useCallback(async () => {
    cancelAnimationFrame(raf.current);
    stopAll();
    ctx.current = audioCtx();
    const c = ctx.current;
    if (c) {
      void c.resume();
      const bufs = await Promise.all(timeline.clips.map((x) => load(c, x.src)));
      const music = await load(c, "/voice/bed.mp3");
      const at0 = c.currentTime + 0.15;
      zero.current = at0;
      const voice = c.createGain(); voice.gain.value = 1; voice.connect(c.destination); out.current = [voice];
      // Each sentence fades in and out over a few milliseconds, so joins between sentences never click.
      bufs.forEach((b, i) => {
        if (!b) return;
        const at = at0 + timeline.clips[i].at, end = at + b.duration;
        const env = c.createGain(); env.connect(voice);
        env.gain.setValueAtTime(0, at); env.gain.linearRampToValueAtTime(1, at + 0.015);
        env.gain.setValueAtTime(1, Math.max(at + 0.015, end - 0.06)); env.gain.linearRampToValueAtTime(0, end);
        const s = c.createBufferSource(); s.buffer = b; s.connect(env); s.start(at); sources.current.push(s); out.current.push(env);
      });
      if (music) {
        const g = c.createGain(); g.connect(c.destination); out.current.push(g);
        g.gain.setValueAtTime(0, at0); g.gain.linearRampToValueAtTime(0.16, at0 + 1.2);
        g.gain.setValueAtTime(0.16, at0 + D - 2.2); g.gain.linearRampToValueAtTime(0, at0 + D);
        const s = c.createBufferSource(); s.buffer = music; s.loop = true; s.connect(g); s.start(at0); s.stop(at0 + D + 0.1); sources.current.push(s);
      }
    } else {
      fallback.current = { base: 0, at: performance.now() };
    }
    setStatus("playing");
    raf.current = requestAnimationFrame(tick.current);
  }, [timeline, D, stopAll]);

  const toggle = () => {
    if (status === "ended") { primeAudio(); setStatus("loading"); setT(0); void start(); return; }
    if (status === "playing") {
      cancelAnimationFrame(raf.current);
      if (ctx.current) void ctx.current.suspend(); else fallback.current = { base: now(), at: performance.now() };
      setStatus("paused");
    } else if (status === "paused") {
      if (ctx.current) void ctx.current.resume(); else fallback.current = { base: t, at: performance.now() };
      setStatus("playing"); loop();
    }
  };

  useEffect(() => {
    // Starting is async: state only changes once the voice has loaded.
    const go = start; void Promise.resolve().then(go);
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const html = document.documentElement, prev = html.style.overflow; html.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(raf.current);
      stopAll();
      window.removeEventListener("keydown", onKey);
      html.style.overflow = prev;
    };
    // Start once when opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cap = timeline.lines.find((l) => t >= l.at - 0.05 && t < l.end + 0.35);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#07130F]/85 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={label}>
      <div className="relative aspect-[9/16] h-[min(92dvh,calc((100vw-24px)*16/9))] overflow-hidden rounded-[28px] shadow-[0_30px_80px_rgba(0,0,0,0.45)]" style={{ background: bg }}>
        <button type="button" onClick={toggle} className="absolute inset-0 block h-full w-full cursor-pointer text-left" aria-label={status === "playing" ? "Pause" : status === "ended" ? "Play again" : "Play"}>
          <div className="pointer-events-none absolute inset-0 [container-type:size]">{render(t)}</div>
        </button>

        {/* Captions */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[7%] flex justify-center px-[6%]" aria-live="polite">
          {cap && status !== "loading" && (
            <p className="rounded-2xl bg-[#07130F]/80 px-4 py-2 text-center text-[clamp(13px,4cqw,17px)] leading-snug font-semibold text-white">{cap.text}</p>
          )}
        </div>

        {/* Progress */}
        <div className="pointer-events-none absolute inset-x-[6%] bottom-[3%] h-1 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-[#FFD166]" style={{ width: `${(Math.min(t, D) / D) * 100}%` }} />
        </div>

        <button ref={closeBtn} type="button" onClick={onClose} className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#07130F]/55 text-white transition hover:bg-[#07130F]/80" aria-label="Close video">
          <Icon name="close" size={18} strokeWidth={2.6} />
        </button>

        {status !== "playing" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="flex items-center gap-2 rounded-full bg-[#FFD166] px-5 py-3 text-[15px] font-bold whitespace-nowrap text-[#161B22] shadow-[0_10px_30px_rgba(0,0,0,0.3)]">
              {status === "loading" ? "Loading…" : status === "ended" ? <><ReplayGlyph /> Play again</> : <><PlayGlyph /> Play</>}
            </span>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

export const PlayGlyph = ({ size = 16, fill = "currentColor" }: { size?: number; fill?: string }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill={fill} aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>
);
const ReplayGlyph = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" /></svg>
);
