"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "@/lib/router";
import clips from "@/lib/voice/dr-pove-voice.json";
import { takeSentences, type Turn } from "@/lib/pove-call/util";

export type Phase = "ready" | "ringing" | "idle" | "listening" | "thinking" | "speaking" | "ending";
const VOICE_LEVEL = 0.035; // how loud counts as speech
const PAUSE_MS = 700; // this much quiet after speech means "I'm done"
const GREETING_CLIP = "/voice/dr-pove/greeting.mp3";
const ACK_CLIPS = clips.acks.map((_, i) => `/voice/dr-pove/ack-${i}.mp3`);
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));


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
    a.onplaying = () => { started = true; if (phaseRef.current === "thinking") setPhase("speaking"); };
    a.onended = () => resolve(true); a.onerror = () => resolve(started);
    a.src = src;
    a.play().catch(() => resolve(false));
  }), []);
  const synth = useCallback((text: string) => new Promise<void>((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    const u = new SpeechSynthesisUtterance(text.replace(/\b112\b/g, "1 1 2"));
    u.lang = "en-GB"; u.onstart = () => setPhase((p) => (p === "thinking" ? "speaking" : p)); u.onend = () => resolve(); u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  }), []);
  const speakJob = useRef({ cancelled: false });
  const lastAck = useRef(-1);

  /**
   * Dr Pove's reply, spoken sentence by sentence as the words arrive: the first sentence plays while the
   * rest is still being written, and the next sentence's audio is fetched while the current one plays.
   */
  const startSpeaker = useCallback(() => {
    speakJob.current.cancelled = true;
    const job = { cancelled: false };
    speakJob.current = job;
    let chain: Promise<void> = Promise.resolve();
    let prev = "";
    let queued = 0; // clips waiting or playing
    const then = (f: () => Promise<unknown> | unknown) => { queued++; chain = chain.then(async () => { try { await f(); } finally { queued--; } }); };
    const url = (t: string, p: string) => `/api/dr-pove/speak?text=${encodeURIComponent(t)}${p ? `&prev=${encodeURIComponent(p)}` : ""}`;
    return {
      /** "Okay." / "Mm-hmm." the moment they stop talking, so it never feels silent. */
      ack() {
        if (!soundRef.current) return;
        let i = Math.floor(Math.random() * ACK_CLIPS.length);
        if (i === lastAck.current) i = (i + 1) % ACK_CLIPS.length;
        lastAck.current = i;
        then(async () => { if (!job.cancelled) await play(ACK_CLIPS[i]); });
      },
      add(sentence: string) {
        if (!soundRef.current) { then(() => (job.cancelled ? undefined : wait(Math.min(6000, 400 + sentence.length * 55)))); return; }
        if (!serverVoice) { then(() => (job.cancelled ? undefined : synth(sentence))); return; }
        // Nothing playing: stream it straight into the player. Something playing: download it meanwhile.
        const src = url(sentence, prev);
        const ready: Promise<string> = queued === 0 ? Promise.resolve(src)
          : fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => URL.createObjectURL(b)).catch(() => src);
        prev = sentence;
        then(async () => {
          if (job.cancelled) return;
          const s = await ready;
          const ok = await play(s);
          if (s.startsWith("blob:")) URL.revokeObjectURL(s);
          // Never switch to the phone's own robot voice mid-call: try Dr Pove's voice once more, and if
          // that fails too, the words are still on screen.
          if (!ok && !job.cancelled) {
            const again = await fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => URL.createObjectURL(b)).catch(() => null);
            if (again && !job.cancelled) { await play(again); URL.revokeObjectURL(again); }
          }
        });
      },
      done: () => chain,
      cancel() { job.cancelled = true; audio.current?.pause(); if ("speechSynthesis" in window) window.speechSynthesis.cancel(); },
    };
  }, [serverVoice, play, synth]);

  /** The greeting (a recorded clip) or any single line. */
  const speak = useCallback(async (text: string) => {
    setPhase("speaking");
    try {
      if (!soundRef.current) { await wait(Math.min(5000, 600 + text.length * 35)); return; }
      if (text === clips.greeting && (await play(GREETING_CLIP))) return;
      const sp = startSpeaker();
      for (const x of takeSentences(text, true).out) sp.add(x);
      await sp.done();
    } finally { setPhase((p) => (p === "speaking" ? "idle" : p)); }
  }, [play, startSpeaker]);

  /* ------------------------------------------------ Ending */
  const stopListening = useCallback(() => { listenId.current++; try { recog.current?.abort(); } catch { /* already stopped */ } recog.current = null; setLevel(0); }, []);
  const stopEverything = useCallback(() => {
    stopListening();
    speakJob.current.cancelled = true;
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
  /** Send what they said (typed or heard words, or a recording) and speak the answer as it streams in. */
  const send = useCallback(async (input: string | Blob) => {
    if (ending.current) return;
    const recording = typeof input !== "string";
    const text = recording ? "" : input.trim();
    if (!recording && !text) return;
    stopListening();
    setError(null);
    const at = () => new Date().toISOString();
    if (!recording) setTurns((t) => [...t, { role: "user", text, at: at() }]);
    setPhase("thinking");
    const sp = startSpeaker();
    sp.ack();
    let body: BodyInit, headers: HeadersInit | undefined;
    if (recording) { const f = new FormData(); f.append("audio", input, "speech.webm"); f.append("id", id); body = f; }
    else { body = JSON.stringify({ id, text }); headers = { "content-type": "application/json" }; }
    const r = await fetch("/api/dr-pove/turn", { method: "POST", headers, body }).catch(() => null);
    if (!r?.ok || !r.body) {
      const d = r ? await r.json().catch(() => ({})) : {};
      sp.cancel();
      setPhase("idle");
      setError(d.error ?? "Something went wrong. Please try again.");
      if (r?.status === 400 && /ended|time is up|limit/i.test(d.error ?? "")) void finish();
      return;
    }
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let lines = "", reply = "", pending = "", started = false;
    let info: { emergency?: boolean; end?: boolean } = {};
    for (;;) {
      const { value, done } = await reader.read().catch(() => ({ value: undefined, done: true }));
      if (value) lines += dec.decode(value, { stream: true });
      let nl;
      while ((nl = lines.indexOf("\n")) >= 0) {
        const line = lines.slice(0, nl); lines = lines.slice(nl + 1);
        let ev: { heard?: string; t?: string; done?: boolean; emergency?: boolean; end?: boolean };
        try { ev = JSON.parse(line); } catch { continue; }
        if (ev.heard) setTurns((t) => [...t, { role: "user", text: ev.heard!, at: at() }]);
        if (ev.t) {
          reply += ev.t;
          const shown = reply;
          setTurns((t) => (started ? [...t.slice(0, -1), { role: "assistant", text: shown, at: t[t.length - 1].at }] : [...t, { role: "assistant", text: shown, at: at() }]));
          started = true;
          const { out, rest } = takeSentences(pending + ev.t);
          pending = rest;
          out.forEach((x) => sp.add(x));
        }
        if (ev.done) info = ev;
      }
      if (done) break;
    }
    takeSentences(pending, true).out.forEach((x) => sp.add(x));
    if (info.emergency) setEmergency(true);
    if (!started) { sp.cancel(); setPhase("idle"); setError("Something went wrong. Please try again."); return; }
    await sp.done();
    setPhase((p) => (p === "speaking" || p === "thinking" ? "idle" : p));
    if (info.end) void finish();
  }, [id, startSpeaker, finish, stopListening]);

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
      // One trip: the recording goes with the turn, and the reply streams back.
      await send(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
    }, 100);
  }, [send]);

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
