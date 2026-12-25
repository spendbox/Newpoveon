"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Pove } from "@/app/check/pove";
import { Icon } from "@/components/icons";

/**
 * The landing page's Pove section: a phone that plays a short pretend call on a loop while it is
 * on screen (calling, a few lines back and forth, the health check result, the summary). People who
 * ask their phone for less motion see the finished call, still.
 */

const LOOP = 15; // seconds, then it starts again
const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const prog = (t: number, at: number, dur = 0.5) => ease((t - at) / dur);
const rise = (t: number, at: number, dist = 14): CSSProperties => {
  const p = prog(t, at, 0.5);
  return { opacity: p, transform: `translateY(${(1 - p) * dist}px)` };
};

function useCallClock() {
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(11.5); // a finished call, for the first paint and for less motion
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let start = 0;
    let shown = false;
    const tick = (now: number) => {
      if (!start) start = now;
      setT(((now - start) / 1000) % LOOP);
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !shown) { shown = true; start = 0; raf = requestAnimationFrame(tick); }
      if (!e.isIntersecting && shown) { shown = false; cancelAnimationFrame(raf); }
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  return { ref, t };
}

function Bubble({ t, at, who, children }: { t: number; at: number; who: "pove" | "you"; children: ReactNode }) {
  const p = prog(t, at, 0.4);
  if (p <= 0) return null;
  const pove = who === "pove";
  return (
    <div
      style={{ opacity: p, transform: `translateY(${(1 - p) * 12}px) scale(${0.96 + p * 0.04})`, transformOrigin: pove ? "left bottom" : "right bottom" }}
      className={`flex ${pove ? "justify-start" : "justify-end"}`}
    >
      <div className={`max-w-[86%] rounded-[16px] px-3 py-2 text-[12.5px] leading-snug ${pove ? "rounded-bl-md bg-white text-ink shadow-sm" : "rounded-br-md bg-[#16705C] text-white"}`}>{children}</div>
    </div>
  );
}

/** Little moving bars while someone speaks. */
function Wave({ t, on, light = false }: { t: number; on: boolean; light?: boolean }) {
  return (
    <span className="flex h-3.5 items-end gap-[2px]" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full ${light ? "bg-white/80" : "bg-[#16705C]"}`}
          style={{ height: on ? `${30 + 70 * Math.abs(Math.sin(t * 7 + i * 1.3))}%` : "30%", transition: on ? undefined : "height .3s" }}
        />
      ))}
    </span>
  );
}

function CallPhone({ t }: { t: number }) {
  const connected = prog(t, 2.6, 0.4);
  const secs = Math.max(0, Math.floor(t - 2.6));
  const talking = (t > 2.8 && t < 4.0) || (t > 5.6 && t < 7.0) || (t > 8.2 && t < 9.4) || (t > 10.2 && t < 12.5);
  const youTalking = t > 4.2 && t < 5.4;
  const scroll = -70 * prog(t, 9.8, 0.6);
  const fadeOut = 1 - prog(t, LOOP - 0.6, 0.5);
  return (
    <div className="relative mx-auto h-[600px] w-[292px] rounded-[46px] bg-[#0B0F14] p-[9px] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)]">
      <div className="relative h-full w-full overflow-hidden rounded-[38px] bg-[linear-gradient(180deg,#eef3f9_0%,#e3f1eb_100%)]" style={{ opacity: 0.35 + 0.65 * fadeOut }}>
        <div className="absolute top-[10px] left-1/2 z-20 h-[24px] w-[84px] -translate-x-1/2 rounded-full bg-[#0B0F14]" />

        {/* Calling */}
        <div style={{ opacity: 1 - connected }} className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="relative flex h-[170px] w-[170px] items-center justify-center">
            {[0, 1, 2].map((i) => {
              const ph = (t * 0.9 + i / 3) % 1;
              return <span key={i} className="absolute h-[124px] w-[124px] rounded-full border-2 border-[#16705C]/40" style={{ transform: `scale(${1 + ph * 0.32})`, opacity: 0.8 * (1 - ph) }} />;
            })}
            <span className="relative flex h-[124px] w-[124px] items-center justify-center rounded-full bg-[linear-gradient(160deg,#f3f7fb,#d3e7df)] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.35)]">
              <Pove size={96} doctor />
            </span>
          </div>
          <p className="mt-3 font-display text-[19.5px] font-bold text-ink">Pove</p>
          <p className="mt-0.5 text-[12.5px] font-semibold text-[#16705C]">Calling…</p>
        </div>

        {/* In the call */}
        <div style={{ opacity: connected }} className="absolute inset-0 flex flex-col pt-[44px] text-ink">
          <div className="flex items-center gap-2.5 px-4">
            <span className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-[linear-gradient(160deg,#f3f7fb,#d3e7df)] shadow-sm">
              <Pove size={34} doctor talking={talking} />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block font-display text-[14px] leading-tight">Pove</b>
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#16705C]">
                {talking ? <Wave t={t} on /> : <span className="h-1.5 w-1.5 rounded-full bg-[#16705C]" />}
                {talking ? "Speaking" : "Listening…"}
              </span>
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-muted tabular-nums shadow-sm">{`0:${String(secs).padStart(2, "0")}`}</span>
          </div>

          <div className="relative mt-3 flex-1 overflow-hidden px-3">
            <div style={{ transform: `translateY(${scroll}px)` }} className="flex flex-col gap-2">
              <Bubble t={t} at={2.85} who="pove">Hi Ada. What&apos;s bothering you today?</Bubble>
              <Bubble t={t} at={4.3} who="you">A headache for three days. I feel dizzy.</Bubble>
              <Bubble t={t} at={5.65} who="pove">Is it worse in the morning? Any blurred vision?</Bubble>
              {prog(t, 7.3, 0.5) > 0 && (
                <div style={rise(t, 7.3)} className="rounded-[16px] border border-[#16705C]/20 bg-white p-2.5 shadow-sm">
                  <p className="flex items-center gap-1 text-[10px] font-bold tracking-wide text-[#16705C] uppercase">
                    <Icon name="clipboard" size={12} strokeWidth={2.4} />From your health check
                  </p>
                  <div className="mt-1 flex items-center justify-between">
                    <b className="text-[12.5px]">Blood pressure</b>
                    <span className="rounded-full bg-[#FFF1D6] px-2 py-0.5 text-[11px] font-semibold text-[#8A5A00]">152/96 · high</span>
                  </div>
                </div>
              )}
              <Bubble t={t} at={8.25} who="pove">Your blood pressure was high on your check. That can cause headaches like this.</Bubble>
              {prog(t, 10.0, 0.5) > 0 && (
                <div style={rise(t, 10.0)} className="rounded-[16px] bg-[#16705C] p-3 text-white shadow-md">
                  <p className="text-[10px] font-bold tracking-wide text-white/75 uppercase">Your summary</p>
                  <p className="mt-1 flex items-center gap-2 text-[13px] font-bold">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FFC23D] text-ink"><Icon name="alert" size={12} strokeWidth={2.6} /></span>
                    See a doctor today
                  </p>
                  <p className="mt-1 text-[12px] text-white/85">Get your blood pressure checked. Written summary saved.</p>
                </div>
              )}
            </div>
          </div>

          <div className="mx-auto mb-5 flex items-center gap-2 rounded-full bg-white p-1.5 shadow-[0_10px_30px_-10px_rgba(22,27,34,0.35)]">
            <span className={`flex h-[40px] w-[40px] items-center justify-center rounded-full transition-colors ${youTalking ? "bg-[#16705C] text-white" : "bg-[#EEF1F4] text-ink"}`}>
              {youTalking ? <Wave t={t} on light /> : <Icon name="mic" size={17} strokeWidth={2} />}
            </span>
            {(["edit", "sound"] as const).map((n) => (
              <span key={n} className="flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[#EEF1F4] text-ink"><Icon name={n} size={17} strokeWidth={2} /></span>
            ))}
            <span className="flex h-[40px] w-[50px] items-center justify-center rounded-full bg-[#E0382A] text-white"><Icon name="phone" size={17} strokeWidth={2.2} className="rotate-[135deg]" /></span>
          </div>
        </div>
      </div>
    </div>
  );
}

const POINTS: { icon: "mic" | "clipboard" | "stethoscope"; title: string; text: string }[] = [
  { icon: "mic", title: "Just talk", text: "Say what's wrong in your own words. He listens, then asks the right questions." },
  { icon: "clipboard", title: "Knows your health check", text: "He links your symptoms to your results and your past calls." },
  { icon: "stethoscope", title: "Tells you what to do next", text: "Rest at home, see a doctor, or get help now. You get a written summary." },
];

export function DrPoveShowcase() {
  const { ref, t } = useCallClock();
  return (
    <div className="relative isolate overflow-hidden rounded-[32px] bg-[#24204A] p-6 text-white md:p-12">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 -right-24 -z-10 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(110,231,183,0.22),transparent_65%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -left-32 -z-10 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(255,180,162,0.14),transparent_65%)]" />
      <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr] md:gap-14">
        <div>
          <p className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.18em] text-[#FFB4A2] uppercase">
            <span className="relative flex h-2 w-2"><span className="absolute inset-0 animate-ping rounded-full bg-[#FFB4A2] opacity-70 motion-reduce:hidden" /><span className="relative h-2 w-2 rounded-full bg-[#FFB4A2]" /></span>
            New · Your AI health assistant
          </p>
          <h2 id="dr-pove" className="mt-4 text-[32.5px] leading-[1.04] font-bold tracking-[-0.02em] md:text-[50.5px]">Talk it through with Pove.</h2>
          <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-white/75">When something doesn&apos;t feel right, call Pove any time. A real voice conversation, not a form.</p>
          <ul className="mt-7 grid gap-4">
            {POINTS.map((p) => (
              <li key={p.title} className="flex gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#6EE7B7]"><Icon name={p.icon} size={19} strokeWidth={2} /></span>
                <span>
                  <b className="block text-[15px]">{p.title}</b>
                  <span className="text-[14px] leading-snug text-white/70">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/account/dr-pove" className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold whitespace-nowrap text-ink transition hover:bg-white/90">
              <Icon name="phone" size={19} strokeWidth={2} /> Talk to Pove
            </Link>
          </div>
          <p className="mt-5 flex max-w-md items-start gap-2 text-[12.5px] leading-snug text-white/55">
            <Icon name="shield" size={16} strokeWidth={2} className="mt-px shrink-0" />
            An AI health assistant, not a human doctor. It can&apos;t examine you. In an emergency, call 112.
          </p>
        </div>
        <div ref={ref} className="relative">
          <CallPhone t={t} />
        </div>
      </div>
    </div>
  );
}
