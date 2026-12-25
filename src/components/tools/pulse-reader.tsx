"use client";
/**
 * Reads the pulse from a fingertip over the back camera and flash (30 seconds), with a live wave.
 * If the camera can't be used, or the reading is unclear, the person can tap along with their pulse.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/buttons";
import { bpmFromTaps, estimateBpm, fingerOn, type Sample } from "@/lib/tools/pulse";
import { features } from "@/config/site";

const SECONDS = 30;
const TAP_SECONDS = 15;

type Mode = "choose" | "camera" | "tap";
type CamState = "starting" | "waiting" | "reading" | "unclear" | "blocked";

export function PulseReader({ onResult, label }: { onResult: (bpm: number, how: "camera" | "tap") => void; label: string }) {
  const [mode, setMode] = useState<Mode>("choose");
  // The camera reading is switched off for now: people tap along with their pulse.
  if (!features.cameraPulse) return <TapReader onResult={onResult} />;
  return mode === "camera" ? <CameraReader onResult={onResult} onTap={() => setMode("tap")} />
    : mode === "tap" ? <TapReader onResult={onResult} onCamera={() => setMode("camera")} />
    : (
      <div className="flex flex-col gap-3">
        <div className="flex gap-4 rounded-[var(--radius-xl)] bg-surface-2 p-5">
          <FingerArt />
          <div className="min-w-0 text-[14px] leading-6">
            <p className="font-semibold">{label}</p>
            <p className="mt-1 text-muted">Rest your fingertip gently over the back camera and the flash. Don&rsquo;t press hard. Keep still for 30 seconds.</p>
          </div>
        </div>
        <Button icon="camera" onClick={() => setMode("camera")}>Use my camera</Button>
        <Button variant="secondary" icon="heart" onClick={() => setMode("tap")}>Tap with my pulse instead</Button>
      </div>
    );
}

function FingerArt() {
  return (
    <svg width="64" height="76" viewBox="0 0 64 76" aria-hidden="true" className="shrink-0">
      <rect x="6" y="4" width="52" height="68" rx="12" fill="#161B22" />
      <circle cx="22" cy="20" r="7" fill="#33463F" /><circle cx="22" cy="20" r="3.5" fill="#0A1512" />
      <circle cx="38" cy="20" r="3" fill="#FFD166" />
      <path d="M14 76 V30 a10 10 0 0 1 20 0 V76" fill="#E9A784" stroke="#C47E5C" strokeWidth="1.5" />
      <ellipse cx="24" cy="31" rx="6" ry="4" fill="#F6C3A6" />
    </svg>
  );
}

function CameraReader({ onResult, onTap }: { onResult: (bpm: number, how: "camera") => void; onTap: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const samples = useRef<Sample[]>([]);
  const [state, setState] = useState<CamState>("starting");
  const [left, setLeft] = useState(SECONDS);
  const [wave, setWave] = useState<number[]>([]);
  const [run, setRun] = useState(0);

  useEffect(() => {
    let stream: MediaStream | null = null, raf = 0, stopped = false;
    let start = 0, lastWave = 0, off = 0;
    samples.current = [];
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 320 }, height: { ideal: 240 } }, audio: false });
        const track = stream.getVideoTracks()[0];
        try { await track.applyConstraints({ advanced: [{ torch: true } as MediaTrackConstraintSet] }); } catch { /* no flash: room light can still work */ }
        if (stopped || !video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        setState("waiting");
      } catch {
        setState("blocked");
        return;
      }
      const ctx = canvas.current!.getContext("2d", { willReadFrequently: true })!;
      const tick = (now: number) => {
        if (stopped) return;
        raf = requestAnimationFrame(tick);
        const v = video.current;
        if (!v || v.readyState < 2) return;
        ctx.drawImage(v, v.videoWidth * 0.25, v.videoHeight * 0.25, v.videoWidth * 0.5, v.videoHeight * 0.5, 0, 0, 40, 30);
        const d = ctx.getImageData(0, 0, 40, 30).data;
        let r = 0, g = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
        const n = d.length / 4; r /= n; g /= n; b /= n;
        const t = now / 1000;
        if (!fingerOn(r, g, b)) {
          off += 1;
          if (off > 20) { samples.current = []; start = 0; setState("waiting"); setLeft(SECONDS); setWave([]); }
          return;
        }
        off = 0;
        if (!start) { start = t; setState("reading"); }
        samples.current.push({ t: t - start, v: r });
        if (t - lastWave > 0.05) {
          lastWave = t;
          setWave(samples.current.slice(-90).map((s) => s.v));
          setLeft(Math.max(0, Math.ceil(SECONDS - (t - start))));
        }
        if (t - start >= SECONDS) {
          stopped = true;
          const res = estimateBpm(samples.current);
          if (res && res.quality >= 0.6) onResult(res.bpm, "camera");
          else setState("unclear");
        }
      };
      raf = requestAnimationFrame(tick);
    })();
    return () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, [run, onResult]);

  const progress = 1 - left / SECONDS;
  return (
    <div className="flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-[var(--radius-xl)] bg-[#1a0d0b] p-5 text-white">
        <video ref={video} playsInline muted className="absolute h-px w-px opacity-0" />
        <canvas ref={canvas} width={40} height={30} className="hidden" />
        <div className="flex items-center justify-between">
          <p className="text-[14px] font-semibold" aria-live="polite">
            {state === "starting" && "Opening the camera…"}
            {state === "waiting" && "Cover the camera and flash with your fingertip"}
            {state === "reading" && "Reading your pulse. Keep still."}
            {state === "unclear" && "We couldn't get a clear reading"}
            {state === "blocked" && "We can't use the camera"}
          </p>
          {state === "reading" && <span className="tabular font-display text-[20.5px] font-bold">{left}s</span>}
        </div>
        <Wave values={wave} active={state === "reading"} />
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#FF8A6B] transition-[width] duration-300" style={{ width: `${state === "reading" ? progress * 100 : 0}%` }} /></div>
      </div>
      {state === "unclear" && (
        <>
          <p className="text-[14px] leading-6 text-muted">Try again with your finger resting lightly and your hand on a table. Or tap along with your pulse.</p>
          <Button icon="refresh" onClick={() => { setState("starting"); setLeft(SECONDS); setWave([]); setRun((n) => n + 1); }}>Try again</Button>
          <Button variant="secondary" icon="heart" onClick={onTap}>Tap with my pulse</Button>
        </>
      )}
      {state === "blocked" && (
        <>
          <p className="text-[14px] leading-6 text-muted">Your phone didn&rsquo;t allow the camera. You can tap along with your pulse instead. It works just as well.</p>
          <Button icon="heart" onClick={onTap}>Tap with my pulse</Button>
        </>
      )}
      {(state === "waiting" || state === "reading" || state === "starting") && (
        <button type="button" onClick={onTap} className="min-h-[44px] text-[14px] font-semibold text-primary underline">Tap with my pulse instead</button>
      )}
    </div>
  );
}

function Wave({ values, active }: { values: number[]; active: boolean }) {
  const W = 300, H = 90;
  let path = "";
  if (values.length > 2) {
    const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
    path = values.map((v, i) => `${i ? "L" : "M"}${((i / (values.length - 1)) * W).toFixed(1)},${(8 + (1 - (max - v) / span) * (H - 16)).toFixed(1)}`).join(" ");
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 h-[90px] w-full" aria-hidden="true">
      <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="#ffffff22" strokeDasharray="4 6" />
      {active && path && <path d={path} fill="none" stroke="#FF8A6B" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />}
    </svg>
  );
}

function TapReader({ onResult, onCamera }: { onResult: (bpm: number, how: "tap") => void; onCamera?: () => void }) {
  const taps = useRef<number[]>([]);
  const [count, setCount] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [pulse, setPulse] = useState(0);

  const finish = useCallback(() => {
    const bpm = bpmFromTaps(taps.current);
    if (bpm) onResult(bpm, "tap"); else setFailed(true);
  }, [onResult]);

  useEffect(() => {
    if (left === null) return;
    if (left <= 0) { finish(); return; }
    const t = setTimeout(() => setLeft((l) => (l ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [left, finish]);

  const tap = () => {
    const t = performance.now() / 1000;
    if (left === null) { taps.current = [t]; setLeft(TAP_SECONDS); setFailed(false); }
    else taps.current.push(t);
    setCount(taps.current.length);
    setPulse((p) => p + 1);
    try { navigator.vibrate?.(15); } catch {}
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="w-full rounded-[var(--radius-xl)] bg-surface-2 p-4 text-[14px] leading-6">
        <p className="font-semibold">Find your pulse</p>
        <p className="mt-1 text-muted">Put two fingers on the inside of your wrist, below the thumb, or on the side of your neck. Tap the circle each time you feel a beat.</p>
      </div>
      <button type="button" onClick={tap} aria-label="Tap with each heartbeat"
        className="relative flex h-[200px] w-[200px] items-center justify-center rounded-full bg-coral text-white shadow-[0_12px_40px_-12px_#ff6b4a] select-none active:scale-95">
        <span key={pulse} className="absolute inset-0 rounded-full bg-coral motion-safe:animate-[ping_0.6s_ease-out_1]" />
        <span className="relative text-center">
          <Icon name="heart" size={40} strokeWidth={2} className="mx-auto" />
          <span className="mt-1 block text-[16.5px] font-bold">{left === null ? "Tap to start" : "Tap"}</span>
        </span>
      </button>
      <p className="tabular text-[14px] font-semibold text-muted" aria-live="polite">{left === null ? "15 seconds of tapping" : `${count} beats · ${left}s left`}</p>
      {failed && <p className="text-center text-[14px] text-act-text">We need a few more steady taps. Tap the circle to try again.</p>}
      {onCamera && <button type="button" onClick={onCamera} className="min-h-[44px] text-[14px] font-semibold text-primary underline">Use the camera instead</button>}
    </div>
  );
}
