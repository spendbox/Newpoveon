"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "@/lib/router";
import clips from "@/lib/voice/dr-pove-voice.json";
import { takeSentences, type Turn } from "@/lib/pove-call/util";

export type Phase = "ready" | "ringing" | "idle" | "listening" | "thinking" | "speaking" | "ending";
const VOICE_LEVEL = 0.035; // how loud counts as speech
const PAUSE_MS = 700; // this much quiet after speech means "I'm done"
/** The greetings are recorded clips, so the first words always sound right. */
const GREETING_CLIPS: Record<string, string> = { [clips.greeting]: "/voice/dr-pove/greeting.mp3", [clips.guestGreeting]: "/voice/dr-pove/guest-greeting.mp3" };
const SILENCE = "/voice/silence.mp3";
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));


type Rec = { start(): void; abort(): void; lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };
const browserRecognizer = (): (new () => Rec) | null => {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/**
 * Everything a call with Dr. Pove does, without how it looks: ringing, speaking in Pove's voice,
 * hands-free listening (it notices when you stop talking), typing, the clock and hanging up.
 * Listening uses ElevenLabs when the server has the key (`serverVoice`), otherwise the phone's own
 * speech recognition, otherwise typing.
 */
export type CallControls = ReturnType<typeof useCall>;

export function useCall({ id, initial, secondsLeft, serverVoice, onEnded }: { id: string; initial: Turn[]; secondsLeft: number; serverVoice: boolean; onEnded?: () => void }) {
  const router = useRouter();
  const [turns, setTurns] = useState<Turn[]>(initial);
  // A new call, or one just picked up again, starts with the "Place call" tap; Dr. Pove then speaks first.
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
  const endedRef = useRef(onEnded);
  const wake = useRef<{ release(): Promise<void> } | null>(null);
  /** The microphone stopped and only a tap can bring it back (phones ask for one after a sleep). */
  const [needTap, setNeedTap] = useState(false);
  const needTapRef = useRef(false);
  /** Bring a stopped microphone back: true if it works again. Set further down. */
  const healRef = useRef<() => Promise<boolean>>(async () => false);
  useEffect(() => { phaseRef.current = phase; mutedRef.current = muted; soundRef.current = sound; endedRef.current = onEnded; needTapRef.current = needTap; });

  /* ------------------------------------------------ Speaking */
  // Dr. Pove must always be heard. Each sentence is played on one audio player that the first tap
  // unlocked; a player that stalls, errors or gets paused by the phone is noticed and retried; and if
  // the phone blocks sound, a big "Tap to hear Dr. Pove" button appears instead of silence.
  const [blocked, setBlocked] = useState(false);
  const [voiceTrouble, setVoiceTrouble] = useState(false);
  const tapWaiters = useRef<(() => void)[]>([]);
  const stopCurrent = useRef<(() => void) | null>(null);
  const player = useCallback(() => {
    if (!audio.current) { const a = new Audio(); a.setAttribute("playsinline", ""); a.preload = "auto"; audio.current = a; }
    const a = audio.current; a.muted = false; a.volume = 1;
    return a;
  }, []);
  /** Stop whatever is playing, on purpose (so it isn't mistaken for the phone pausing it). */
  const stopAudio = useCallback(() => { stopCurrent.current?.(); audio.current?.pause(); }, []);
  /** Play a clip to the end: "ok", "failed" (try again), "blocked" (the phone wants a tap) or "stopped". */
  const play = useCallback((src: string) => new Promise<"ok" | "failed" | "blocked" | "stopped">((resolve) => {
    stopCurrent.current?.();
    const a = player();
    let settled = false, started = false, lastT = -1, lastMove = Date.now(), pausedAt = 0;
    const t0 = Date.now();
    const done = (r: "ok" | "failed" | "blocked" | "stopped") => {
      if (settled) return;
      settled = true; clearInterval(dog);
      a.onplaying = a.onended = a.onerror = a.onpause = null;
      if (stopCurrent.current === stop) stopCurrent.current = null;
      resolve(r);
    };
    const stop = () => done("stopped");
    stopCurrent.current = stop;
    a.onplaying = () => { started = true; pausedAt = 0; if (phaseRef.current === "thinking") setPhase("speaking"); };
    a.onended = () => done("ok");
    a.onerror = () => done(started && a.duration > 0 && a.currentTime / a.duration > 0.85 ? "ok" : "failed");
    // The phone paused it (a notification, another app, the screen): carry on.
    a.onpause = () => { if (!settled && !a.ended) { pausedAt = Date.now(); setTimeout(() => { if (!settled && a.paused && !a.ended) a.play().catch(() => undefined); }, 250); } };
    const dog = setInterval(() => {
      const now = Date.now();
      if (a.currentTime !== lastT) { lastT = a.currentTime; lastMove = now; }
      if (!started && now - t0 > 12_000) return done("failed"); // never started
      if (started && !a.paused && now - lastMove > 6_000) return done("failed"); // stuck
      if (pausedAt && now - pausedAt > 4_000) return done("blocked"); // the phone won't let it carry on
    }, 400);
    a.src = src;
    a.play().catch((e: { name?: string }) => done(e?.name === "NotAllowedError" ? "blocked" : "failed"));
  }), [player]);
  /** The phone refused to play sound: show the button and wait for the tap. */
  const waitForTap = useCallback(() => new Promise<void>((res) => { setBlocked(true); tapWaiters.current.push(res); }), []);
  /** The "Tap to hear Dr. Pove" button. Playing inside the tap unlocks sound for the rest of the call. */
  const unblock = useCallback(() => {
    const a = player();
    a.play().catch(() => undefined);
    setBlocked(false);
    const w = tapWaiters.current; tapWaiters.current = [];
    w.forEach((f) => f());
  }, [player]);
  const report = useCallback((what: string) => {
    void fetch("/api/dr-pove/log", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, what, ua: navigator.userAgent.slice(0, 160) }), keepalive: true }).catch(() => null);
  }, [id]);
  /** Play a clip, trying again (with a fresh download) until it's heard. True if it was heard. */
  const playSure = useCallback(async (first: string | Promise<string | null>, again: () => Promise<string | null>, cancelled: () => boolean) => {
    let src: string | null = await first;
    for (let attempt = 0, taps = 0; attempt < 4 && !cancelled(); ) {
      if (src) {
        const r = await play(src);
        if (src.startsWith("blob:")) URL.revokeObjectURL(src);
        if (r === "ok") { setVoiceTrouble(false); return true; }
        if (r === "stopped" || cancelled()) return false;
        if (r === "blocked" && taps++ < 5) { report("blocked"); await waitForTap(); src = await again(); continue; }
      }
      attempt++;
      if (attempt < 4) { await wait(350 * attempt); src = await again(); }
    }
    if (!cancelled()) { setVoiceTrouble(true); report("failed"); }
    return false;
  }, [play, waitForTap, report]);
  const fetchClip = useCallback(async (src: string) => {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 15_000);
    try {
      const r = await fetch(src, { signal: ac.signal });
      if (!r.ok) return null;
      const b = await r.blob();
      return b.size > 200 ? URL.createObjectURL(b) : null;
    } catch { return null; } finally { clearTimeout(t); }
  }, []);
  const speakJob = useRef({ cancelled: false });

  /**
   * Dr. Pove's reply, spoken sentence by sentence as the words arrive: the first sentence plays while the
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
      add(sentence: string) {
        if (!soundRef.current || !serverVoice) { then(() => (job.cancelled ? undefined : wait(Math.min(6000, 400 + sentence.length * 55)))); return; }
        // Nothing playing: stream it straight into the player. Something playing: download it meanwhile.
        const src = url(sentence, prev);
        const ready: Promise<string | null> = queued === 0 ? Promise.resolve(src) : fetchClip(src).then((b) => b ?? src);
        prev = sentence;
        then(() => (job.cancelled ? undefined : playSure(ready, () => fetchClip(src), () => job.cancelled)));
      },
      done: () => chain,
      cancel() { job.cancelled = true; stopAudio(); },
    };
  }, [serverVoice, playSure, fetchClip, stopAudio]);

  /** The greeting (a recorded clip) or any single line. */
  const speak = useCallback(async (text: string) => {
    setPhase("speaking");
    try {
      if (!soundRef.current) { await wait(Math.min(5000, 600 + text.length * 35)); return; }
      const clip = GREETING_CLIPS[text];
      if (clip && (await playSure(clip, async () => clip, () => ending.current))) return;
      const sp = startSpeaker();
      for (const x of takeSentences(text, true).out) sp.add(x);
      await sp.done();
    } finally { setPhase((p) => (p === "speaking" ? "idle" : p)); }
  }, [playSure, startSpeaker]);

  /* ------------------------------------------------ Ending */
  const stopListening = useCallback(() => { listenId.current++; try { recog.current?.abort(); } catch { /* already stopped */ } recog.current = null; setLevel(0); }, []);
  const stopEverything = useCallback(() => {
    stopListening();
    speakJob.current.cancelled = true;
    stopAudio();
    const w = tapWaiters.current; tapWaiters.current = []; w.forEach((f) => f());
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    void wake.current?.release().catch(() => null);
    wake.current = null;
    void ctx.current?.close().catch(() => null);
    ctx.current = null;
  }, [stopListening, stopAudio]);
  const finish = useCallback(async () => {
    if (ending.current) return;
    ending.current = true;
    setPhase("ending");
    stopEverything();
    await fetch("/api/dr-pove/end", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => null);
    if (endedRef.current) endedRef.current(); else router.refresh();
  }, [id, router, stopEverything]);
  useEffect(() => () => stopEverything(), [stopEverything]);

  /* ------------------------------------------------ The clock */
  // The clock starts once Dr. Pove has finished introducing himself (the call's time on the server also
  // starts at the patient's first words). It counts against the real time, so if the phone sleeps for a
  // while, it is right again the moment the screen comes back.
  const [clockOn, setClockOn] = useState(initial.length > 1);
  const deadline = useRef(0);
  // Leaving the browser pauses the call: phones stop the page, so the clock stops too and the time away isn't counted.
  const [paused, setPaused] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const running = clockOn && !paused && phase !== "ready" && phase !== "ringing" && phase !== "ending";
  useEffect(() => {
    if (!running) return;
    deadline.current = Date.now() + left * 1000;
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000))), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the deadline is set once, when the clock starts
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
    setClockOn(true); // if they speak over the introduction, the clock starts then
    if (!recording) setTurns((t) => [...t, { role: "user", text, at: at() }]);
    setPhase("thinking");
    const sp = startSpeaker();
    let body: BodyInit, headers: HeadersInit | undefined;
    if (recording) { const f = new FormData(); f.append("audio", input, `speech.${/mp4/.test(input.type) ? "mp4" : /ogg/.test(input.type) ? "ogg" : "webm"}`); f.append("id", id); body = f; }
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
    // Never sit at "Your turn" with a dead microphone: check it first, and bring it back if it stopped.
    const healthy = () => stream.current?.getAudioTracks()[0]?.readyState === "live" && !!analyser.current && ctx.current?.state === "running";
    if (!healthy()) {
      try { await Promise.race([ctx.current?.resume(), wait(800)]); } catch { /* checked below */ }
      if (!healthy() && !(await healRef.current())) { setPhase("idle"); setNeedTap(true); report("mic-needs-tap"); return; }
    }
    const s = stream.current!, an = analyser.current!;
    const my = ++listenId.current;
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((m) => MediaRecorder.isTypeSupported?.(m)) ?? "";
    const rec = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const buf = new Uint8Array(an.fftSize);
    let heard = 0, lastVoice = 0, flat = 0;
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
      // A microphone that went dead gives perfect silence (or the sound engine stopped): fix it, don't wait forever.
      flat = sum === 0 ? flat + 1 : 0;
      // Some phones send perfect silence while you're quiet, so only a long stretch (before any speech) counts as a dead mic.
      if ((flat > 120 && heard === 0) || ctx.current?.state !== "running" || s.getAudioTracks()[0]?.readyState !== "live") {
        clearInterval(tick); await stop(); if (my !== listenId.current) return;
        setLevel(0); report("mic-dead");
        if (await healRef.current()) void listenRef.current(); else { setPhase("idle"); setNeedTap(true); }
        return;
      }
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
  }, [send, report]);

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
    if (phase !== "idle" || muted || !hasMic || paused || needTap || ending.current) return;
    const go = () => { if (phaseRef.current === "idle" && !mutedRef.current && !needTapRef.current && !ending.current) void listenRef.current(); };
    const t = setTimeout(go, 350);
    // Still not listening a few seconds later (the phone refused): try again, so it never stays on "Your turn".
    const again = setInterval(go, 3000);
    return () => { clearTimeout(t); clearInterval(again); };
  }, [phase, muted, hasMic, paused, needTap]);

  /** Get the microphone ready. Tries the best way first. */
  const connectMic = useCallback(async (): Promise<boolean> => {
    if (serverVoice && navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined") {
      try {
        if (!ctx.current) {
          const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          ctx.current = new AC();
        }
        await Promise.race([ctx.current.resume(), wait(800)]);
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
        if ((e as { name?: string })?.name === "NotAllowedError") { setError("Please allow the microphone so Dr. Pove can hear you, or type instead."); return false; }
      }
    }
    if (browserRecognizer()) { mode.current = "browser"; setHasMic(true); return true; }
    setError("This phone can't listen here, so please type to Dr. Pove.");
    return false;
  }, [serverVoice]);

  /* ------------------------------------------------ Screen and microphone */
  // Phones turn the microphone off when the screen sleeps. So during a call the screen is kept awake
  // (every current browser can); and if it slept anyway, coming back reconnects the mic and listens again.
  const keepAwake = useCallback(async () => {
    const wl = (navigator as unknown as { wakeLock?: { request(t: "screen"): Promise<{ release(): Promise<void>; addEventListener(e: "release", f: () => void): void }> } }).wakeLock;
    if (!wl || wake.current || ending.current || document.visibilityState !== "visible") return;
    try {
      const lock = await wl.request("screen");
      wake.current = lock;
      lock.addEventListener("release", () => { if (wake.current === lock) wake.current = null; });
    } catch { /* low battery mode or not allowed: the reconnect below still covers it */ }
  }, []);
  const reviveMic = useCallback(async (force = false): Promise<boolean> => {
    if (ending.current || mode.current !== "server") return mode.current === "browser";
    const track = stream.current?.getAudioTracks()[0];
    if (!force && track?.readyState === "live" && analyser.current && ctx.current?.state === "running") return true;
    stopListening();
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    analyser.current = null;
    if (ctx.current?.state === "closed") ctx.current = null;
    if (!(await connectMic())) return false;
    if (ctx.current?.state !== "running") return false;
    report("mic-revived");
    return true;
  }, [connectMic, stopListening, report]);
  useEffect(() => { healRef.current = () => reviveMic(true); }, [reviveMic]);
  /** The "Tap to keep talking" button: the tap lets the phone turn the microphone and sound back on. */
  const continueCall = useCallback(async () => {
    player().play().catch(() => undefined);
    try { await Promise.race([ctx.current?.resume(), wait(800)]); } catch { /* reconnect below */ }
    const ok = await reviveMic(true);
    setNeedTap(!ok);
    if (!ok) setError("Your phone stopped the microphone. Check it's allowed for this site, or type to Dr. Pove.");
    else { setError(null); if (phaseRef.current === "idle") void listenRef.current(); }
  }, [player, reviveMic]);
  const hiddenAt = useRef(0);
  useEffect(() => {
    const away = () => {
      if (document.visibilityState !== "hidden" || ending.current || phaseRef.current === "ready" || hiddenAt.current) return;
      hiddenAt.current = Date.now();
      setPaused(true);
      stopListening();
      if (phaseRef.current === "listening") setPhase("idle");
    };
    const back = async () => {
      if (document.visibilityState !== "visible" || ending.current || phaseRef.current === "ready") return;
      const gone = hiddenAt.current ? Date.now() - hiddenAt.current : 0;
      hiddenAt.current = 0;
      void keepAwake();
      try { await Promise.race([ctx.current?.resume(), wait(800)]); } catch { /* it resumes on the next tap */ }
      if (gone > 10 * 60_000) { setPaused(false); void finish(); return; } // away too long: the call ends and the plan is written
      if (gone > 3000) {
        const r = await fetch("/api/dr-pove/resume", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, away: Math.round(gone / 1000) }) }).then((x) => x.json()).catch(() => null) as { secondsLeft?: number; ended?: boolean } | null;
        if (r?.ended) { setPaused(false); void finish(); return; }
        if (typeof r?.secondsLeft === "number") setLeft(r.secondsLeft);
        setNotice("Welcome back. The call was paused while you were away, and that time wasn't counted.");
        setTimeout(() => setNotice(null), 7000);
      }
      setPaused(false);
      if (!(await reviveMic())) setNeedTap(true);
      // Listening that was cut off starts again by itself.
      if (phaseRef.current === "listening") { stopListening(); setPhase("idle"); }
    };
    const change = () => (document.visibilityState === "hidden" ? away() : void back());
    if (phaseRef.current !== "ready") void keepAwake(); // a call picked up again
    document.addEventListener("visibilitychange", change);
    window.addEventListener("pagehide", away);
    window.addEventListener("pageshow", change);
    return () => { document.removeEventListener("visibilitychange", change); window.removeEventListener("pagehide", away); window.removeEventListener("pageshow", change); };
  }, [id, keepAwake, reviveMic, stopListening, finish]);

  /* ------------------------------------------------ Buttons */
  async function placeCall() {
    // This tap is what lets the phone play sound and use the microphone: play a moment of silence on
    // the one player straight away, inside the tap, so the phone allows it for the rest of the call.
    const a = player();
    a.src = SILENCE;
    a.play().catch(() => undefined);
    void keepAwake();
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx.current = new AC();
      await Promise.race([ctx.current.resume(), wait(800)]);
      const c = ctx.current;
      const beep = (at: number) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 440; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.08, at + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.9); o.connect(g).connect(c.destination); o.start(at); o.stop(at + 1); };
      beep(c.currentTime); beep(c.currentTime + 1.1);
    } catch { ctx.current = null; }
    setPhase("ringing");
    const ok = await connectMic();
    if (!ok) setTyping(true);
    await new Promise((r) => setTimeout(r, 1800));
    await speak([...initial].reverse().find((t) => t.role === "assistant")?.text ?? "");
    setClockOn(true);
  }
  async function toggleMute() {
    if (!hasMic) { setError(null); if (await connectMic()) setMuted(false); return; }
    const m = !muted;
    setMuted(m);
    if (m) { stopListening(); if (phaseRef.current === "listening") setPhase("idle"); }
  }
  function toggleSound() {
    if (sound) stopAudio(); else unblock();
    setSound(!sound);
  }
  function submitDraft() { const t = draft; setDraft(""); void send(t); }

  const last = [...turns].reverse().find((t) => t.role === "assistant")?.text ?? "";
  const lastYou = turns[turns.length - 1]?.role === "user" ? turns[turns.length - 1].text : "";
  return { needTap, continueCall, clockOn, paused, notice, turns, phase, left, error, emergency, muted, hasMic, typing, sound, level, draft, last, lastYou, blocked, voiceTrouble, unblock, setDraft, setTyping, placeCall, toggleMute, toggleSound, finish, submitDraft };
}
