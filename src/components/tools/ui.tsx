"use client";
import { usePerson } from "@/lib/tools/person-context";
import { chime, say, setSoundOn, startBed, stopBed, useSoundOn } from "@/lib/tools/sound";
/**
 * Small pieces shared by every tool: the Plus gate, cards, choice tiles, number steppers,
 * sliders, a progress bar and the breathing circle. They follow design-reference/DESIGN.md.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { ButtonLink } from "@/components/buttons";
import { whatsappLink } from "@/lib/whatsapp";

/* ------------------------------------------------------------------ Access */

export interface Access { open: boolean; signedIn: boolean; member: boolean; loading: boolean }
let cached: Promise<Omit<Access, "loading">> | null = null;

/** Whether Plus tools are open to this person. Asked once per page load. */
export function useAccess(): Access {
  const [a, setA] = useState<Access>({ open: false, signedIn: false, member: false, loading: true });
  useEffect(() => {
    cached ??= fetch("/api/tools/access", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ open: false, signedIn: false, member: false }));
    let live = true;
    void cached.then((v) => live && setA({ ...v, loading: false }));
    return () => { live = false; };
  }, []);
  return a;
}

const PLUS_PERKS = [
  "Access to all the Poveon health tools, to use as often as you like",
  "Every Plus tool: Sleep Reset, Mood Steps, BP Week reports, Family Watch and more",
  "Photo reading for BP monitors, plates and lab results (coming soon)",
  "Your full results, daily check-ins and member prices",
];

/** Shows `children` when Plus is open, otherwise a calm "comes with Plus" card. */
export function PlusGate({ what, children, compact = false }: { what: string; children: ReactNode; compact?: boolean }) {
  const access = useAccess();
  const path = usePathname();
  if (access.loading) return <div className="h-40 animate-pulse rounded-[var(--radius-xl)] bg-surface-2" aria-hidden="true" />;
  if (access.open) return <>{children}</>;
  return (
    <section className="rounded-[var(--radius-xl)] border border-white bg-sun-soft p-6">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-[#FFD166]"><Icon name="lock" size={22} strokeWidth={2} /></span>
      <h2 className="mt-4 text-[22.5px] leading-tight font-bold">{what} comes with Poveon Plus</h2>
      {!compact && (
        <ul className="mt-4 flex flex-col gap-2.5">
          {PLUS_PERKS.map((p) => (
            <li key={p} className="flex gap-2.5 text-[14px] leading-snug"><Icon name="check" size={18} strokeWidth={2.4} className="mt-0.5 shrink-0 text-[#7A4A00]" />{p}</li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-[13px] text-muted">Plus comes with your Poveon plan. Take the 10-minute check to start it.</p>
      <div className="mt-5 flex flex-col gap-2.5">
        <ButtonLink href={access.signedIn ? "/account/retake" : "/check"} iconRight="arrowRight">Get Plus</ButtonLink>
        {!access.signedIn && <Link href={`/login?next=${encodeURIComponent(path)}`} className="py-2 text-center text-[14px] font-semibold text-ink underline">I already have a plan</Link>}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Layout bits */

export function Card({ children, className = "", tone = "white" }: { children: ReactNode; className?: string; tone?: "white" | "soft" | "dark" | "sun" }) {
  const t = { white: "border border-line bg-surface", soft: "bg-surface-2", dark: "bg-ink text-white", sun: "bg-sun-soft" }[tone];
  return <section className={`rounded-[var(--radius-xl)] p-5 ${t} ${className}`}>{children}</section>;
}

export function StepTitle({ step, title, sub }: { step?: string; title: string; sub?: ReactNode }) {
  return (
    <div className="mb-4">
      {step && <p className="text-[12.5px] font-semibold tracking-[0.06em] text-primary uppercase">{step}</p>}
      <h2 className="mt-1 text-[22.5px] leading-tight font-bold">{title}</h2>
      {sub && <p className="mt-1.5 text-[14px] leading-6 text-muted">{sub}</p>}
    </div>
  );
}

export function Progress({ value, label }: { value: number; label?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div>
      {label && <p className="mb-1.5 text-[12.5px] font-semibold text-muted">{label}</p>}
      <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** One choice among a few, as large tiles (radio group). */
export function Choices<T extends string>({ value, onChange, options, label, cols = 1 }: {
  value: T | null; onChange: (v: T) => void; label: string; cols?: 1 | 2 | 3;
  options: { value: T; label: string; sub?: string; icon?: IconName }[];
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`grid gap-2.5 ${cols === 3 ? "grid-cols-3" : cols === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
            className={`flex min-h-[56px] items-center gap-3 rounded-[var(--radius-lg)] border px-4 py-3 text-left transition-[border-color,background,box-shadow,transform] active:scale-[.98] ${on ? "border-primary bg-primary-soft shadow-[0_0_0_1px_var(--color-primary)]" : "border-line bg-surface hover:border-line-strong"}`}>
            {o.icon && <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${on ? "bg-primary text-white" : "bg-surface-2 text-ink"}`}><Icon name={o.icon} size={18} strokeWidth={2} /></span>}
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] leading-snug font-semibold">{o.label}</span>
              {o.sub && <span className="block text-[12.5px] leading-snug text-muted">{o.sub}</span>}
            </span>
            {cols === 1 && <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-primary bg-primary text-white" : "border-line-strong"}`}>{on && <Icon name="check" size={14} strokeWidth={3} />}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Several choices (checkbox chips). */
export function Chips({ values, onToggle, options, label }: { values: string[]; onToggle: (v: string) => void; label: string; options: { value: string; label: string }[] }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = values.includes(o.value);
        return (
          <button key={o.value} type="button" aria-pressed={on} onClick={() => onToggle(o.value)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[22px] border px-4 py-2 text-left text-[14px] leading-snug font-semibold transition active:scale-95 ${on ? "border-primary bg-primary text-white" : "border-line-strong bg-surface text-ink hover:border-ink/40"}`}>
            {on && <Icon name="check" size={14} strokeWidth={3} className="shrink-0" />}<span>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** A number with − and + buttons inside the field, so it fits even in half-width columns. */
export function Stepper({ value, onChange, min, max, step = 1, label, unit, id }: { value: number | null; onChange: (v: number | null) => void; min: number; max: number; step?: number; label: string; unit?: string; id: string }) {
  const clamp = (n: number) => Math.round(Math.max(min, Math.min(max, n)) * 10) / 10;
  const btn = "absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[10px] text-ink hover:bg-surface-2 active:scale-90";
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <div className="relative">
        <input id={id} inputMode="decimal" value={value ?? ""} placeholder="–"
          onChange={(e) => { const n = Number(e.target.value.replace(/[^\d.]/g, "")); onChange(e.target.value === "" ? null : Number.isFinite(n) ? n : null); }}
          onBlur={() => value !== null && onChange(clamp(value))}
          className={`tabular w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-12 text-center font-display text-[24.5px] font-bold focus:border-primary focus:shadow-[0_0_0_4px_var(--color-primary-soft)] focus:outline-none ${unit ? "h-[64px] pb-3.5" : "h-[56px]"}`} />
        {unit && <span className="pointer-events-none absolute inset-x-0 bottom-1.5 text-center text-[11px] font-semibold text-subtle">{unit}</span>}
        <button type="button" aria-label={`Less ${label}`} onClick={() => onChange(clamp((value ?? min) - step))} className={`${btn} left-1`}><Icon name="minus" size={18} strokeWidth={2.4} /></button>
        <button type="button" aria-label={`More ${label}`} onClick={() => onChange(clamp((value ?? min) + step))} className={`${btn} right-1`}><Icon name="plus" size={18} strokeWidth={2.4} /></button>
      </div>
    </div>
  );
}

/** A labelled slider with the current value shown large. */
export function Slider({ value, onChange, min, max, step = 1, label, format, id }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; label: string; format?: (v: number) => string; id: string }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[14px] font-semibold">{label}</label>
        <span className="tabular font-display text-[18.5px] font-bold">{format ? format(value) : value}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        className="pv-range w-full" style={{ "--pct": `${pct}%` } as React.CSSProperties} />
    </div>
  );
}

/** A big number with a caption, for results. */
export function Stat({ value, label, sub, tone = "plain" }: { value: ReactNode; label: string; sub?: ReactNode; tone?: "plain" | "good" | "check" | "act" }) {
  const t = { plain: "bg-surface border border-line", good: "bg-good-bg", check: "bg-check-bg", act: "bg-act-bg" }[tone];
  return (
    <div className={`rounded-[var(--radius-lg)] p-4 ${t}`}>
      <p className="text-[12.5px] font-semibold text-muted">{label}</p>
      <p className="tabular mt-1 font-display text-[28.5px] leading-none font-bold">{value}</p>
      {sub && <p className="mt-1.5 text-[12.5px] leading-snug text-muted">{sub}</p>}
    </div>
  );
}

/** A friendly empty or done state. */
export function Hint({ icon = "info", title, children }: { icon?: IconName; title: string; children?: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-[var(--radius-lg)] bg-surface-2 p-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-primary"><Icon name={icon} size={18} strokeWidth={2} /></span>
      <div className="min-w-0"><p className="text-[14px] font-semibold">{title}</p>{children && <div className="mt-0.5 text-[13px] leading-6 text-muted">{children}</div>}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ Breathing */

export type BreathPhase = { label: string; seconds: number; scale: number };
export const PATTERNS: Record<string, { name: string; sub: string; phases: BreathPhase[] }> = {
  slow: { name: "Slow breathing", sub: "In for 4, out for 6. About 6 breaths a minute.", phases: [{ label: "Breathe in", seconds: 4, scale: 1 }, { label: "Breathe out", seconds: 6, scale: 0.55 }] },
  sigh: { name: "Cyclic sigh", sub: "Two breaths in through the nose, one long breath out.", phases: [{ label: "Breathe in", seconds: 2.5, scale: 0.88 }, { label: "Top up", seconds: 1, scale: 1 }, { label: "Long breath out", seconds: 6, scale: 0.55 }] },
  box: { name: "Box breathing", sub: "In 4, hold 4, out 4, hold 4.", phases: [{ label: "Breathe in", seconds: 4, scale: 1 }, { label: "Hold", seconds: 4, scale: 1 }, { label: "Breathe out", seconds: 4, scale: 0.55 }, { label: "Hold", seconds: 4, scale: 0.55 }] },
};

const VOICE_ROUNDS = 3;
const CUE_FOR: Record<string, string> = { "Breathe in": "in", "Top up": "topup", "Breathe out": "out", "Long breath out": "longout", "Hold": "hold" };

/** The one switch for the calm voice and music in every tool. */
export function SoundToggle({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  const on = useSoundOn();
  return (
    <button type="button" aria-pressed={on} onClick={() => setSoundOn(!on)}
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition ${dark ? "bg-white/10 text-white hover:bg-white/20" : "border border-line-strong bg-surface text-ink hover:border-ink/40"} ${className}`}>
      <Icon name={on ? "sound" : "mute"} size={18} strokeWidth={2.2} />{on ? "Voice and music on" : "Sound off"}
    </button>
  );
}

/** Gentle buzz on phones that support it, when the breath changes. */
function buzz() { try { navigator.vibrate?.(30); } catch {} }

/**
 * The breathing circle: it grows as you breathe in and shrinks as you breathe out, with the
 * instruction and a countdown inside. Runs for `totalSeconds`, then calls onDone.
 */
export function Breather({ pattern = "slow", totalSeconds = 120, running, onDone, color = "#5B7FBF", dark = false }: {
  pattern?: keyof typeof PATTERNS; totalSeconds?: number; running: boolean; onDone?: () => void; color?: string; dark?: boolean;
}) {
  const phases = PATTERNS[pattern].phases;
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(totalSeconds);
  const [count, setCount] = useState(Math.ceil(phases[0].seconds));
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; }, [onDone]);

  useEffect(() => {
    if (!running) return;
    let phase = 0, phaseLeft = phases[0].seconds, total = totalSeconds;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restart the cycle each time it starts
    setI(0); setLeft(totalSeconds); setCount(Math.ceil(phaseLeft));
    buzz();
    // The voice says each step for the first few breaths, then a soft chime takes over.
    let rounds = 0;
    const cue = (k: number) => { if (rounds < VOICE_ROUNDS) void say(CUE_FOR[phases[k].label] ?? "in"); else chime(k === 0); };
    void startBed();
    cue(0);
    const t = setInterval(() => {
      phaseLeft -= 0.25; total -= 0.25;
      if (total <= 0) { clearInterval(t); setLeft(0); stopBed(4); void say("end"); done.current?.(); return; }
      if (phaseLeft <= 0.001) { phase = (phase + 1) % phases.length; if (phase === 0) rounds++; phaseLeft = phases[phase].seconds; setI(phase); buzz(); cue(phase); }
      setCount(Math.max(1, Math.ceil(phaseLeft)));
      setLeft(Math.ceil(total));
    }, 250);
    return () => { clearInterval(t); stopBed(1.5); };
  }, [running, pattern, totalSeconds, phases]);

  const p = phases[i];
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <div className="flex flex-col items-center">
      <div className="relative flex h-[280px] w-[280px] items-center justify-center">
        <div className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${color}22 0%, ${color}08 60%, transparent 70%)` }} />
        <div aria-hidden="true" className="absolute rounded-full"
          style={{ width: 260, height: 260, background: color, opacity: dark ? 0.9 : 0.92, transform: `scale(${running ? p.scale : 0.7})`, transition: `transform ${running ? p.seconds : 0.6}s ease-in-out` }} />
        <div className="relative text-center text-white" aria-live="polite">
          <p className="text-[20.5px] font-bold">{running ? p.label : "Ready"}</p>
          <p className="tabular mt-1 font-display text-[42.5px] leading-none font-bold">{running ? count : "·"}</p>
        </div>
      </div>
      <p className={`tabular mt-3 text-[13px] font-semibold ${dark ? "text-white/70" : "text-muted"}`}>{running ? `${mm} left` : PATTERNS[pattern].sub}</p>
      <SoundToggle dark={dark} className="mt-4" />
    </div>
  );
}

/* ------------------------------------------------------------------ Misc */

/** "Saved on this phone" note, with an optional clear button. */
export function SavedHere({ onClear }: { onClear?: () => void }) {
  const [sure, setSure] = useState(false);
  const ctx = usePerson();
  const who = ctx && ctx.person.id !== "me" ? ` for ${ctx.person.name}` : "";
  return (
    <p className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-[12.5px] text-subtle">
      <Icon name="lock" size={14} strokeWidth={2} />{ctx?.signedIn ? `Saved privately${who} in your account.` : `Saved privately${who} on this phone.`}
      {onClear && (sure
        ? <button type="button" className="font-semibold text-act-text underline" onClick={() => { onClear(); setSure(false); }}>Yes, delete everything</button>
        : <button type="button" className="font-semibold underline" onClick={() => setSure(true)}>Start over</button>)}
    </p>
  );
}

/** A link that opens WhatsApp to the Poveon team with a message, or the help page if no number is set. */
export function teamChat(text: string) {
  return whatsappLink(text) ?? "/doctor";
}
