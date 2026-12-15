"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "@/lib/router";
import clips from "@/lib/voice/dr-pove-voice.json";
import type { Turn } from "@/lib/pove-call/util";

export type Phase = "ready" | "ringing" | "idle" | "listening" | "thinking" | "speaking" | "ending";
const VOICE_LEVEL = 0.035; // how loud counts as speech
const PAUSE_MS = 1200; // this much quiet after speech means "I'm done"
const GREETING_CLIP = "/voice/dr-pove/greeting.mp3";

type Rec = { start(): void; abort(): void; lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };
const browserRecognizer = (): (new () => Rec) | null => {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/**
 * Everything a call with Dr Pove does, without how it looks: ringing, speaking in Pove's voice,
 * hands-free listening (it notices when you stop talking), typing, the clock and hanging up.
 * Listening uses ElevenLabs when the server has the key (`serverVoice`), otherwise the phone's own
 * speech recognition, otherwise typing.
 */
export function useCall({ id, initial, secondsLeft, serverVoice }: { id: string; initial: Turn[]; secondsLeft: number; serverVoice: boolean }) {
  const router = useRouter();
  const [turns, setTurns] = useState<Turn[]>(initial);
  const [phase, setPhase] = useState<Phase>(initial.length > 1 ? "idle" : "ready");
  const [left, setLeft] = useState(secondsLeft);
  const [error, setError] = useState<string | null>(null);
  const [emergency, setEmergency] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hasMic, setHasMic] = useState(false);
  const [typing, setTyping] = useState(false);
  const [sound, setSound] = useState(true);
  const [level, setLevel] = useState(0);
  const [draft, setDraft] = useState("");
  const phaseRef = useRef<Phase>(phase);
  const mutedRef = useRef(muted);
  const soundRef = useRef(sound);
  const audio = useRef<HTMLAudioElement | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const recog = useRef<Rec | null>(null);
  const mode = useRef<"server" | "browser" | null>(null);
  const listenId = useRef(0);
  const ending = useRef(false);
  const listenRef = useRef<() => Promise<void> | void>(() => {});
  useEffect(() => { phaseRef.current = phase; mutedRef.current = muted; soundRef.current = sound; });

  /* ------------------------------------------------ Speaking */
  /** Play a clip to the end. False if it couldn't play at all (so something else can read the words). */
  const play = useCallback((src: string) => new Promise<boolean>((resolve) => {
    const a = (audio.current ??= new Audio());
    let started = false;
    a.onplaying = () => { started = true; };
    a.onended = () => resolve(true); a.onerror = () => resolve(started);
    a.src = src;
    a.play().catch(() => resolve(false));
  }), []);
  const speak = useCallback(async (text: string) => {
    setPhase("speaking");
    try {
      if (!soundRef.current) { await new Promise((r) => setTimeout(r, Math.min(5000, 600 + text.length * 35))); return; }
      if (text === clips.greeting) { await play(GREETING_CLIP); return; }
      if (serverVoice) {
        // Streamed: playback starts as soon as the first sound arrives. If it fails, the phone's voice reads it.
        if (await play(`/api/dr-pove/speak?text=${encodeURIComponent(text)}`)) return;
      }
      if ("speechSynthesis" in window) await new Promise<void>((resolve) => { const u = new SpeechSynthesisUtterance(text); u.lang = "en-GB"; u.onend = () => resolve(); u.onerror = () => resolve(); window.speechSynthesis.speak(u); });
    } finally { setPhase((p) => (p === "speaking" ? "idle" : p)); }
  }, [serverVoice, play]);

  /* ------------------------------------------------ Ending */
  const stopListening = useCallback(() => { listenId.current++; try { recog.current?.abort(); } catch { /* already stopped */ } recog.current = null; setLevel(0); }, []);
  const stopEverything = useCallback(() => {
    stopListening();
    audio.current?.pause();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    void ctx.current?.close().catch(() => null);
    ctx.current = null;
  }, [stopListening]);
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
    stopListening();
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
  }, [id, speak, finish, stopListening]);

  /* ------------------------------------------------ Listening */
  // With the ElevenLabs key: record, notice when they stop talking, then turn it into text on the server.
  const listenServer = useCallback(async () => {
    const s = stream.current, an = analyser.current;
    if (!s || !an) return;
    const my = ++listenId.current;
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "";
    const rec = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const buf = new Uint8Array(an.fftSize);
    let heard = 0, lastVoice = 0;
    const began = Date.now();
    rec.start();
    setPhase("listening");
    const stop = () => new Promise<void>((res) => { rec.onstop = () => res(); if (rec.state !== "inactive") rec.stop(); else res(); });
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
      if (!((talked && now - lastVoice > PAUSE_MS) || now - began > 40_000 || (!talked && now - began > 25_000))) return;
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
    }, 100);
  }, [id, send]);

  // Without the key: the phone's own speech recognition (Chrome on Android, Safari on iPhone).
  const listenBrowser = useCallback(() => {
    const R = browserRecognizer();
    if (!R) return;
    const my = ++listenId.current;
    const r = new R();
    r.lang = "en-NG"; r.interimResults = false; r.continuous = false; r.maxAlternatives = 1;
    let got = false;
    r.onresult = (e) => { got = true; const text = e.results[0]?.[0]?.transcript ?? ""; if (my === listenId.current && text.trim()) void send(text); };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { setHasMic(false); setMuted(true); setTyping(true); setError("Your browser blocked the microphone. Allow it in your browser settings, or type to me."); }
    };
    r.onend = () => { if (!got && my === listenId.current && phaseRef.current === "listening") setPhase("idle"); };
    recog.current = r;
    try { r.start(); setPhase("listening"); } catch { setPhase("idle"); }
  }, [send]);

  const listen = useCallback(() => (mode.current === "server" ? listenServer() : listenBrowser()), [listenServer, listenBrowser]);
  useEffect(() => { listenRef.current = listen; }, [listen]);

  // Whenever it's the patient's turn, the mic is on and works, listen by itself.
  useEffect(() => {
    if (phase !== "idle" || muted || !hasMic || ending.current) return;
    const t = setTimeout(() => { if (phaseRef.current === "idle" && !mutedRef.current) void listenRef.current(); }, 350);
    return () => clearTimeout(t);
  }, [phase, muted, hasMic]);

  /** Get the microphone ready. Tries the best way first. */
  const connectMic = useCallback(async (): Promise<boolean> => {
    if (serverVoice && navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined") {
      try {
        if (!ctx.current) {
          const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          ctx.current = new AC();
        }
        await ctx.current.resume();
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        stream.current = s;
        const an = ctx.current.createAnalyser();
        an.fftSize = 1024;
        ctx.current.createMediaStreamSource(s).connect(an);
        analyser.current = an;
        mode.current = "server";
        setHasMic(true);
        return true;
      } catch (e) {
        if ((e as { name?: string })?.name === "NotAllowedError") { setError("Please allow the microphone so Dr Pove can hear you, or type instead."); return false; }
      }
    }
    if (browserRecognizer()) { mode.current = "browser"; setHasMic(true); return true; }
    setError("This phone can't listen here, so please type to Dr Pove.");
    return false;
  }, [serverVoice]);

  /* ------------------------------------------------ Buttons */
  async function placeCall() {
    // This tap is what lets the phone play sound and use the microphone.
    audio.current ??= new Audio();
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx.current = new AC();
      await ctx.current.resume();
      const c = ctx.current;
      const beep = (at: number) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 440; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.08, at + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.9); o.connect(g).connect(c.destination); o.start(at); o.stop(at + 1); };
      beep(c.currentTime); beep(c.currentTime + 1.1);
    } catch { ctx.current = null; }
    setPhase("ringing");
    const ok = await connectMic();
    if (!ok) setTyping(true);
    await new Promise((r) => setTimeout(r, 1800));
    await speak(initial[0]?.text ?? "");
  }
  async function toggleMute() {
    if (!hasMic) { setError(null); if (await connectMic()) setMuted(false); return; }
    const m = !muted;
    setMuted(m);
    if (m) { stopListening(); if (phaseRef.current === "listening") setPhase("idle"); }
  }
  function toggleSound() {
    if (sound) { audio.current?.pause(); if ("speechSynthesis" in window) window.speechSynthesis.cancel(); }
    setSound(!sound);
  }
  function submitDraft() { const t = draft; setDraft(""); void send(t); }

  const last = [...turns].reverse().find((t) => t.role === "assistant")?.text ?? "";
  const lastYou = turns[turns.length - 1]?.role === "user" ? turns[turns.length - 1].text : "";
  return { turns, phase, left, error, emergency, muted, hasMic, typing, sound, level, draft, last, lastYou, setDraft, setTyping, placeCall, toggleMute, toggleSound, finish, submitDraft };
}
