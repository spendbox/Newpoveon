"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { DrPoveBust } from "@/components/doctor-scenes";
import { Icon } from "@/components/icons";
import { useRouter } from "@/lib/router";
import type { Turn } from "@/lib/pove-call/util";

type Phase = "ready" | "idle" | "listening" | "thinking" | "speaking" | "ending";
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function CallScreen({ id, initial, secondsLeft, voice }: { id: string; initial: Turn[]; secondsLeft: number; voice: boolean }) {
  const router = useRouter();
  const calm = useReducedMotion();
  const [turns, setTurns] = useState<Turn[]>(initial);
  const [phase, setPhase] = useState<Phase>(initial.length > 1 ? "idle" : "ready");
  const [left, setLeft] = useState(secondsLeft);
  const [error, setError] = useState<string | null>(null);
  const [emergency, setEmergency] = useState(false);
  const [typing, setTyping] = useState(!voice);
  const [draft, setDraft] = useState("");
  const [showAll, setShowAll] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const rec = useRef<{ r: MediaRecorder; chunks: Blob[]; stream: MediaStream } | null>(null);
  const ending = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  /** Say something aloud. Resolves when it has finished (or straight away if sound isn't available). */
  const speak = useCallback(async (text: string) => {
    setPhase("speaking");
    try {
      if (voice) {
        const r = await fetch("/api/dr-pove/speak", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
        if (r.ok) {
          const url = URL.createObjectURL(await r.blob());
          const a = (audio.current ??= new Audio());
          a.src = url;
          await new Promise<void>((resolve) => { a.onended = () => resolve(); a.onerror = () => resolve(); a.play().catch(() => resolve()); });
          URL.revokeObjectURL(url);
          return;
        }
      }
      if ("speechSynthesis" in window) {
        await new Promise<void>((resolve) => { const u = new SpeechSynthesisUtterance(text); u.onend = () => resolve(); u.onerror = () => resolve(); window.speechSynthesis.speak(u); });
      }
    } finally { setPhase((p) => (p === "speaking" ? "idle" : p)); }
  }, [voice]);

  const finish = useCallback(async () => {
    if (ending.current) return;
    ending.current = true;
    setPhase("ending");
    audio.current?.pause();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    await fetch("/api/dr-pove/end", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => null);
    router.refresh();
  }, [id, router]);

  // The clock.
  useEffect(() => {
    if (phase === "ready" || phase === "ending") return;
    timer.current = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [phase === "ready" || phase === "ending"]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (left === 0 && phase !== "ready") void finish(); }, [left, phase, finish]);

  async function send(textRaw: string) {
    const text = textRaw.trim();
    if (!text || ending.current) return;
    setError(null);
    setTurns((t) => [...t, { role: "user", text, at: new Date().toISOString() }]);
    setPhase("thinking");
    const r = await fetch("/api/dr-pove/turn", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, text }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (!r?.ok) { setPhase("idle"); setError(d.error ?? "Something went wrong. Please try again."); if (r?.status === 400 && /ended|time is up|limit/i.test(d.error ?? "")) void finish(); return; }
    setTurns((t) => [...t, { role: "assistant", text: d.say, at: new Date().toISOString() }]);
    if (d.emergency) setEmergency(true);
    await speak(d.say);
    if (d.done) void finish();
  }

  async function begin() {
    // This tap lets the phone play sound, so the greeting can speak right away.
    const a = (audio.current ??= new Audio());
    a.muted = false;
    setPhase("speaking");
    await speak(initial[0]?.text ?? "");
    setPhase("idle");
  }

  async function startListening() {
    setError(null);
    audio.current?.pause();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "";
      const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.start();
      rec.current = { r, chunks, stream };
      setPhase("listening");
    } catch {
      setError("I can't use your microphone. Please allow it, or type instead.");
      setTyping(true);
    }
  }
  async function stopListening() {
    const cur = rec.current;
    if (!cur) return;
    rec.current = null;
    setPhase("thinking");
    await new Promise<void>((resolve) => { cur.r.onstop = () => resolve(); cur.r.stop(); });
    cur.stream.getTracks().forEach((t) => t.stop());
    const blob = new Blob(cur.chunks, { type: cur.r.mimeType || "audio/webm" });
    const form = new FormData();
    form.append("audio", blob, "speech.webm");
    form.append("id", id);
    const r = await fetch("/api/dr-pove/listen", { method: "POST", body: form }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (!r?.ok || !d.text) { setPhase("idle"); setError(d.error && d.error !== "voice_off" ? d.error : "I didn't catch that. Tap the microphone and try again, or type."); return; }
    await send(d.text);
  }
  useEffect(() => () => { rec.current?.stream.getTracks().forEach((t) => t.stop()); audio.current?.pause(); }, []);

  const last = [...turns].reverse().find((t) => t.role === "assistant")?.text ?? "";
  const status = { ready: "Ready when you are", idle: "Tap the microphone and talk", listening: "Listening… tap when you're done", thinking: "Dr Pove is thinking…", speaking: "Dr Pove is speaking…", ending: "Writing your summary…" }[phase];
  const live = phase === "listening" || phase === "speaking";

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-8rem)] max-w-xl flex-col">
      {emergency && (
        <div role="alert" className="mb-3 rounded-[var(--radius-lg)] bg-act-bg p-4 text-act-text">
          <b className="block text-[17px]">This may be an emergency.</b>
          <span className="text-[15px]">Call 112 or go to the nearest hospital now. Don&apos;t wait.</span>
          <a href="tel:112" className="mt-2 flex min-h-[48px] items-center justify-center rounded-full bg-act-text px-6 text-[16px] font-bold text-white">Call 112</a>
        </div>
      )}
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-surface px-3 py-1.5 text-[14px] font-semibold tabular-nums">{phase === "ready" ? "Not started" : fmt(left)}</span>
        {phase !== "ready" && <button type="button" onClick={() => void finish()} disabled={phase === "ending"} className="flex min-h-[44px] items-center gap-2 rounded-full bg-act-text px-5 text-[15px] font-semibold text-white disabled:opacity-60"><Icon name="phone" size={16} strokeWidth={2.4} />End call</button>}
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
        <div className="relative h-[168px] w-[168px]">
          {live && !calm && [0, 1].map((i) => <motion.span key={i} aria-hidden className="absolute inset-0 rounded-full border-2 border-brand/50" animate={{ scale: [1, 1.5], opacity: [0.6, 0] }} transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.9, ease: "easeOut" }} />)}
          <motion.span animate={phase === "thinking" && !calm ? { scale: [1, 1.04, 1] } : { scale: 1 }} transition={{ duration: 1.2, repeat: Infinity }} className="relative block h-full w-full overflow-hidden rounded-full border-4 border-white bg-[#dfe6f3] shadow-[var(--shadow-md)]"><DrPoveBust className="h-full w-full" /></motion.span>
        </div>
        <div>
          <p className="font-display text-[22px] font-bold">Dr Pove</p>
          <p role="status" className="text-[14.5px] font-semibold text-brand">{status}</p>
        </div>
        <p className="max-w-[36ch] text-[18px] leading-snug">{last}</p>
        {error && <p role="alert" className="rounded-[var(--radius-md)] bg-act-bg px-4 py-2 text-[14.5px] font-semibold text-act-text">{error}</p>}
      </div>

      {phase === "ready" ? (
        <button type="button" onClick={() => void begin()} className="flex min-h-[60px] items-center justify-center gap-2 rounded-full bg-ink px-6 text-[18px] font-semibold text-white"><Icon name="phone" size={20} strokeWidth={2.2} />Start the call</button>
      ) : (
        <div className="flex flex-col items-center gap-3">
          {voice && (
            <button type="button" onClick={() => (phase === "listening" ? void stopListening() : void startListening())} disabled={phase === "thinking" || phase === "ending"}
              aria-label={phase === "listening" ? "Send what I said" : "Talk"} className={`flex h-[76px] w-[76px] items-center justify-center rounded-full text-white shadow-[var(--shadow-md)] disabled:opacity-50 ${phase === "listening" ? "bg-act-text" : "bg-ink"}`}>
              <Icon name={phase === "listening" ? "check" : "mic"} size={32} strokeWidth={2.2} />
            </button>
          )}
          {typing ? (
            <form onSubmit={(e) => { e.preventDefault(); const t = draft; setDraft(""); void send(t); }} className="flex w-full gap-2">
              <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={600} placeholder="Type what you want to say" aria-label="Type your reply" className="min-h-[52px] min-w-0 flex-1 rounded-full border border-line-strong bg-surface px-5 text-[16px] outline-none focus:border-primary" />
              <button disabled={!draft.trim() || phase === "thinking" || phase === "ending"} className="min-h-[52px] rounded-full bg-ink px-6 font-semibold text-white disabled:opacity-50">Send</button>
            </form>
          ) : <button type="button" onClick={() => setTyping(true)} className="min-h-[44px] text-[15px] font-semibold text-primary underline">Type instead</button>}
        </div>
      )}

      {turns.length > 1 && (
        <div className="mt-4">
          <button type="button" onClick={() => setShowAll((v) => !v)} className="min-h-[44px] text-[14px] font-semibold text-muted underline">{showAll ? "Hide the conversation" : "Show the conversation"}</button>
          {showAll && (
            <ul className="mt-2 flex flex-col gap-2">
              {turns.map((t, i) => <li key={i} className={`max-w-[90%] rounded-[var(--radius-lg)] px-3.5 py-2.5 text-[14.5px] ${t.role === "assistant" ? "self-start bg-primary-soft" : "self-end border border-line bg-surface"}`}>{t.text}</li>)}
            </ul>
          )}
        </div>
      )}
      <p className="mt-4 text-center text-[12px] text-subtle">Dr Pove is an AI, not a doctor. In an emergency call 112.</p>
    </div>
  );
}
