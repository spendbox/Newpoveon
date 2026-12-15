"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Pove } from "@/app/check/pove";
import { Icon, type IconName } from "@/components/icons";
import { useRouter } from "@/lib/router";
import type { Turn } from "@/lib/pove-call/util";

type Phase = "ready" | "ringing" | "idle" | "listening" | "thinking" | "speaking" | "ending";
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const VOICE_LEVEL = 0.035; // how loud counts as speech
const PAUSE_MS = 1500; // this much quiet after speech means "I'm done"

function RoundButton({ icon, label, on, onClick, disabled }: { icon: IconName; label: string; on?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} aria-label={label} className={`flex h-[64px] w-[64px] items-center justify-center rounded-full transition active:scale-95 disabled:opacity-40 ${on ? "bg-white text-night" : "bg-white/15 text-white"}`}>
        <Icon name={icon} size={26} strokeWidth={2} />
      </button>
      <span className="text-[12.5px] font-medium text-white/80">{label}</span>
    </div>
  );
}

/** A proper phone call with Dr Pove: it rings, connects, listens by itself, answers aloud, and ends with a red button. */
export function CallScreen({ id, initial, secondsLeft, voice }: { id: string; initial: Turn[]; secondsLeft: number; voice: boolean }) {
  const router = useRouter();
  const calm = useReducedMotion();
  const [turns, setTurns] = useState<Turn[]>(initial);
  const [phase, setPhase] = useState<Phase>(initial.length > 1 ? "idle" : "ready");
  const [left, setLeft] = useState(secondsLeft);
  const [error, setError] = useState<string | null>(null);
  const [emergency, setEmergency] = useState(false);
  const [muted, setMuted] = useState(!voice);
  const [typing, setTyping] = useState(false);
  const [sound, setSound] = useState(true);
  const [draft, setDraft] = useState("");
  const [level, setLevel] = useState(0);
  const [hasMic, setHasMic] = useState(false);
  const phaseRef = useRef<Phase>(phase);
  const audio = useRef<HTMLAudioElement | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const listenId = useRef(0);
  const ending = useRef(false);
  const mutedRef = useRef(muted);
  const soundRef = useRef(sound);
  const listenRef = useRef<() => Promise<void>>(async () => {});
  useEffect(() => { phaseRef.current = phase; mutedRef.current = muted; soundRef.current = sound; });

  /* ------------------------------------------------ Speaking */
  const speak = useCallback(async (text: string) => {
    setPhase("speaking");
    try {
      if (voice && soundRef.current) {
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
      if (soundRef.current && "speechSynthesis" in window) {
        await new Promise<void>((resolve) => { const u = new SpeechSynthesisUtterance(text); u.onend = () => resolve(); u.onerror = () => resolve(); window.speechSynthesis.speak(u); });
      } else await new Promise((r) => setTimeout(r, Math.min(6000, 800 + text.length * 40)));
    } finally { setPhase((p) => (p === "speaking" ? "idle" : p)); }
  }, [voice]);

  /* ------------------------------------------------ Ending */
  const stopEverything = useCallback(() => {
    listenId.current++;
    audio.current?.pause();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    void ctx.current?.close().catch(() => null);
    ctx.current = null;
  }, []);
  const finish = useCallback(async () => {
    if (ending.current) return;
    ending.current = true;
    setPhase("ending");
    stopEverything();
    await fetch("/api/dr-pove/end", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => null);
    router.refresh();
  }, [id, router, stopEverything]);
  useEffect(() => () => stopEverything(), [stopEverything]);

  /* ------------------------------------------------ The clock */
  const running = phase !== "ready" && phase !== "ringing" && phase !== "ending";
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => { if (left === 0 && running) void finish(); }, [left, running, finish]);

  /* ------------------------------------------------ Talking to the server */
  const send = useCallback(async (textRaw: string) => {
    const text = textRaw.trim();
    if (!text || ending.current) return;
    setError(null);
    setTurns((t) => [...t, { role: "user", text, at: new Date().toISOString() }]);
    setPhase("thinking");
    const r = await fetch("/api/dr-pove/turn", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, text }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (!r?.ok) {
      setPhase("idle");
      setError(d.error ?? "Something went wrong. Please try again.");
      if (r?.status === 400 && /ended|time is up|limit/i.test(d.error ?? "")) void finish();
      return;
    }
    setTurns((t) => [...t, { role: "assistant", text: d.say, at: new Date().toISOString() }]);
    if (d.emergency) setEmergency(true);
    await speak(d.say);
    if (d.done) void finish();
  }, [id, speak, finish]);

  /* ------------------------------------------------ Listening (it hears when you stop talking) */
  const listenOnce = useCallback(async () => {
    const s = stream.current;
    const an = analyser.current;
    if (!s || !an) return;
    const my = ++listenId.current;
    const mime = typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "";
    const rec = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const buf = new Uint8Array(an.fftSize);
    let heard = 0, lastVoice = 0;
    const began = Date.now();
    rec.start();
    setPhase("listening");
    const stop = (): Promise<void> => new Promise((res) => { rec.onstop = () => res(); if (rec.state !== "inactive") rec.stop(); else res(); });
    const tick = setInterval(async () => {
      if (my !== listenId.current) { clearInterval(tick); void stop(); return; }
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) { const x = (v - 128) / 128; sum += x * x; }
      const rms = Math.sqrt(sum / buf.length);
      setLevel(Math.min(1, rms * 6));
      const now = Date.now();
      if (rms > VOICE_LEVEL) { heard++; lastVoice = now; }
      const talked = heard >= 3;
      const quiet = now - lastVoice > PAUSE_MS;
      const tooLong = now - began > 40_000;
      const idleTooLong = !talked && now - began > 25_000;
      if ((talked && quiet) || tooLong || idleTooLong) {
        clearInterval(tick);
        await stop();
        if (my !== listenId.current) return;
        setLevel(0);
        if (!talked) { void listenRef.current(); return; } // nobody spoke: keep waiting
        setPhase("thinking");
        const form = new FormData();
        form.append("audio", new Blob(chunks, { type: rec.mimeType || "audio/webm" }), "speech.webm");
        form.append("id", id);
        const r = await fetch("/api/dr-pove/listen", { method: "POST", body: form }).catch(() => null);
        const d = r ? await r.json().catch(() => ({})) : {};
        if (!r?.ok || !d.text) { setError("I didn't catch that. Please say it again."); setPhase("idle"); return; }
        await send(d.text);
      }
    }, 100);
  }, [id, send]);
  useEffect(() => { listenRef.current = listenOnce; }, [listenOnce]);

  // Whenever it is the patient's turn and they haven't muted, start listening by itself.
  useEffect(() => {
    if (phase !== "idle" || muted || !hasMic || ending.current) return;
    const t = setTimeout(() => { if (phaseRef.current === "idle" && !mutedRef.current) void listenOnce(); }, 350);
    return () => clearTimeout(t);
  }, [phase, muted, hasMic, listenOnce]);

  /* ------------------------------------------------ Placing the call */
  async function ringTone() {
    const c = ctx.current;
    if (!c) return;
    const beep = (at: number) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 440; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.08, at + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.9); o.connect(g).connect(c.destination); o.start(at); o.stop(at + 1); };
    beep(c.currentTime); beep(c.currentTime + 1.1);
  }
  async function placeCall() {
    // This tap lets the phone use sound and the microphone.
    audio.current ??= new Audio();
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx.current = new AC();
      await ctx.current.resume();
    } catch { ctx.current = null; }
    setPhase("ringing");
    void ringTone();
    if (voice && ctx.current && navigator.mediaDevices?.getUserMedia) {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        stream.current = s;
        const an = ctx.current.createAnalyser();
        an.fftSize = 1024;
        ctx.current.createMediaStreamSource(s).connect(an);
        analyser.current = an;
        setHasMic(true);
      } catch { setMuted(true); setTyping(true); setError("I can't use your microphone, so you can type to me."); }
    } else { setMuted(true); setTyping(true); }
    await new Promise((r) => setTimeout(r, 2400));
    await speak(initial[0]?.text ?? "");
  }

  /* ------------------------------------------------ What's on screen */
  const last = [...turns].reverse().find((t) => t.role === "assistant")?.text ?? "";
  const lastYou = turns[turns.length - 1]?.role === "user" ? turns[turns.length - 1].text : "";
  const status = { ready: "Ready to call", ringing: "Calling…", idle: muted ? "You're muted. Tap the mic to talk" : "Your turn", listening: "Listening…", thinking: "Thinking…", speaking: "Speaking", ending: "Writing your summary…" }[phase];
  const connected = phase !== "ready" && phase !== "ringing";

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[radial-gradient(120%_80%_at_50%_0%,#24396b_0%,#14203d_55%,#0c1a2e_100%)] pt-[max(env(safe-area-inset-top),16px)] pb-[max(env(safe-area-inset-bottom),20px)] text-white">
      {emergency && (
        <div role="alert" className="mx-4 mt-2 rounded-[var(--radius-lg)] bg-act-bg p-4 text-act-text">
          <b className="block text-[17px]">This may be an emergency.</b>
          <span className="text-[15px]">Call 112 or go to the nearest hospital now. Don&apos;t wait.</span>
          <a href="tel:112" className="mt-2 flex min-h-[48px] items-center justify-center rounded-full bg-act-text px-6 text-[16px] font-bold text-white">Call 112</a>
        </div>
      )}

      <div className="px-6 pt-3 text-center">
        <p className="text-[13px] font-semibold tracking-wide text-white/60 uppercase">Poveon</p>
        <h1 className="mt-1 font-display text-[30px] leading-tight font-bold">Dr Pove</h1>
        <p className="mx-auto mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12.5px] font-semibold text-white/85"><Icon name="shield" size={13} strokeWidth={2.4} />AI doctor model · not a human doctor</p>
        <p role="status" className="mt-3 text-[17px] font-medium text-white/90 tabular-nums">{connected ? `${status} · ${fmt(left)}` : status}</p>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 px-6">
        <div className="relative flex h-[230px] w-[230px] items-center justify-center">
          {!calm && (phase === "ringing" || phase === "speaking") && [0, 1, 2].map((i) => <motion.span key={i} aria-hidden className="absolute inset-0 rounded-full border-2 border-white/30" animate={{ scale: [0.78, 1.25], opacity: [0.7, 0] }} transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.7, ease: "easeOut" }} />)}
          <span aria-hidden className="absolute inset-0 rounded-full border-2 border-[#8FD3BF]/70 transition-transform duration-100" style={{ transform: `scale(${0.8 + level * 0.35})`, opacity: phase === "listening" ? 0.4 + level * 0.6 : 0 }} />
          <span className="relative flex h-[190px] w-[190px] items-center justify-center rounded-full bg-[linear-gradient(160deg,#eef3fb,#cfe3dc)] shadow-[0_20px_50px_-10px_rgba(0,0,0,0.6)]"><Pove size={150} doctor talking={phase === "speaking"} /></span>
        </div>
        <div className="min-h-[96px] max-w-[34ch] text-center">
          {error ? <p role="alert" className="rounded-[var(--radius-md)] bg-act-bg px-4 py-2 text-[14.5px] font-semibold text-act-text">{error}</p> : (
            <>
              <p className="text-[18px] leading-snug text-white/95">{phase === "ready" ? "Ask about a symptom, a worry, or how you feel. I'll ask questions and tell you if you need to see a doctor." : last}</p>
              {lastYou && phase === "thinking" && <p className="mt-2 text-[13.5px] text-white/55">You: {lastYou}</p>}
            </>
          )}
        </div>
      </div>

      {typing && connected && (
        <form onSubmit={(e) => { e.preventDefault(); const t = draft; setDraft(""); void send(t); }} className="mx-4 mb-3 flex gap-2">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={600} placeholder="Type what you want to say" aria-label="Type your reply" className="min-h-[52px] min-w-0 flex-1 rounded-full bg-white px-5 text-[16px] text-ink outline-none" />
          <button disabled={!draft.trim() || phase === "thinking" || phase === "ending"} className="min-h-[52px] rounded-full bg-[#2FA88A] px-6 font-semibold text-white disabled:opacity-50">Send</button>
        </form>
      )}

      {phase === "ready" ? (
        <div className="flex flex-col items-center gap-3 px-6 pb-2">
          <button type="button" onClick={() => void placeCall()} aria-label="Call Dr Pove" className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-[#2FA88A] shadow-[0_10px_30px_-6px_rgba(47,168,138,0.8)] transition active:scale-95"><Icon name="phone" size={32} strokeWidth={2.2} /></button>
          <span className="text-[15px] font-semibold">Tap to call Dr Pove</span>
          <p className="max-w-[32ch] text-center text-[12.5px] text-white/60">You can talk or type. Allow the microphone when asked.</p>
        </div>
      ) : (
        <div className="px-6">
          <div className="mx-auto flex max-w-sm items-start justify-between">
            <RoundButton icon={muted ? "micOff" : "mic"} label={muted ? "Unmute" : "Mute"} on={muted} disabled={!voice || phase === "ringing" || phase === "ending" || !hasMic} onClick={() => { const m = !muted; setMuted(m); if (m) listenId.current++; }} />
            <RoundButton icon="edit" label="Type" on={typing} disabled={phase === "ringing" || phase === "ending"} onClick={() => setTyping((v) => !v)} />
            <RoundButton icon={sound ? "sound" : "mute"} label="Sound" on={!sound} disabled={phase === "ringing" || phase === "ending"} onClick={() => { setSound((v) => !v); if (sound) { audio.current?.pause(); if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } }} />
          </div>
          <div className="mt-5 flex justify-center">
            <button type="button" onClick={() => void finish()} disabled={phase === "ending"} aria-label="End call" className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#E0382A] shadow-[0_10px_30px_-6px_rgba(224,56,42,0.8)] transition active:scale-95 disabled:opacity-60"><Icon name="phone" size={30} strokeWidth={2.2} className="rotate-[135deg]" /></button>
          </div>
        </div>
      )}
      <p className="mt-3 px-6 text-center text-[11.5px] text-white/45">Dr Pove is an AI, not a human doctor. In an emergency call 112.</p>
    </div>
  );
}
