"use client";
/**
 * The Poveon motion kit: the shared button and control behaviours used across the site.
 *
 *  1 Toggle         – the knob stretches as it slides, then lands round
 *  2 HoldButton     – hold to confirm; let go early and it drains back
 *  3 magnetic       – any `.mx-mag` or `[data-magnetic]` element leans toward the pointer, its label further
 *  4 TabPills       – the pill's leading edge moves first, the trailing edge catches up
 *  5 SkeletonReveal – the shimmer itself sweeps the real content in
 *  6 ProgressButton – the button becomes a progress bar while it works, then turns back
 *  7 `.mx-pop`      – menus grow out of the button that opened them (see originFrom)
 *  8 SearchExpand   – the icon unrolls into a search field
 *  9 tilt           – any `[data-tilt]` element swings with drag speed and springs upright
 * 10 LiquidHeart    – fills like a glass, sloshes, settles
 *
 * MotionRoot (mounted once in the root layout) wires the magnetic and tilt behaviours for the whole site.
 * Everything calms down under prefers-reduced-motion.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const calm = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* ---------- 3 + 9: site-wide magnetic and tilt ---------- */
export function MotionRoot() {
  useEffect(() => {
    if (calm()) return;
    const offs: (() => void)[] = [];
    // Magnetic: only with a real hovering pointer (a mouse or trackpad).
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      let cur: HTMLElement | null = null;
      const reset = (el: HTMLElement) => {
        el.style.transition = ""; el.style.translate = "";
        const lab = el.querySelector<HTMLElement>("[data-mx-label]"); if (lab) lab.style.translate = "";
      };
      const move = (e: PointerEvent) => {
        const el = (e.target as Element | null)?.closest<HTMLElement>(".mx-mag, [data-magnetic]");
        if (cur && cur !== el) { reset(cur); cur = null; }
        if (!el || (el as HTMLButtonElement).disabled) return;
        cur = el;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const k = Math.min(1, 160 / Math.max(r.width, 1)); // wide buttons move less
        el.style.transition = "translate .25s cubic-bezier(.22,1,.36,1)";
        el.style.translate = `${(dx * 0.22 * k).toFixed(1)}px ${(dy * 0.3).toFixed(1)}px`;
        const lab = el.querySelector<HTMLElement>("[data-mx-label]");
        if (lab) { lab.style.transition = el.style.transition; lab.style.translate = `${(dx * 0.1 * k).toFixed(1)}px ${(dy * 0.14).toFixed(1)}px`; }
      };
      const leave = (e: PointerEvent) => { if (cur && !cur.contains(e.relatedTarget as Node)) { reset(cur); cur = null; } };
      document.addEventListener("pointermove", move, { passive: true });
      document.addEventListener("pointerout", leave, { passive: true });
      offs.push(() => { document.removeEventListener("pointermove", move); document.removeEventListener("pointerout", leave); });
    }
    // Tilt: drag a [data-tilt] element and it swings with how fast you move it.
    const down = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-tilt]");
      if (!el) return;
      el.setPointerCapture(e.pointerId);
      let x = 0, y = 0, rot = 0, vr = 0, target = 0, held = true, lx = e.clientX, lt = performance.now();
      const sx = e.clientX, sy = e.clientY;
      const mv = (ev: PointerEvent) => {
        const now = performance.now();
        target = clamp(((ev.clientX - lx) / Math.max(8, now - lt)) * 22, -28, 28);
        lx = ev.clientX; lt = now; x = ev.clientX - sx; y = ev.clientY - sy;
      };
      const up = () => { held = false; el.removeEventListener("pointermove", mv); };
      el.addEventListener("pointermove", mv);
      el.addEventListener("pointerup", up, { once: true });
      el.addEventListener("pointercancel", up, { once: true });
      const loop = () => {
        vr += (target - rot) * 0.18; vr *= 0.72; rot += vr;
        if (!held) { target = 0; x *= 0.86; y *= 0.86; }
        el.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg)`;
        if (held || Math.abs(rot) + Math.abs(vr) + Math.abs(x) + Math.abs(y) > 0.3) requestAnimationFrame(loop); else el.style.transform = "";
      };
      requestAnimationFrame(loop);
    };
    document.addEventListener("pointerdown", down);
    offs.push(() => document.removeEventListener("pointerdown", down));
    return () => offs.forEach((f) => f());
  }, []);
  return null;
}

/* ---------- 1 Toggle ---------- */
export function Toggle({ checked, onChange, label, className = "" }: { checked: boolean; onChange: (v: boolean) => void; label: string; className?: string }) {
  const [go, setGo] = useState(0);
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => { onChange(!checked); setGo((g) => g + 1); }} className={`mx-toggle ${className}`}>
      <i key={go} className={go ? "mx-go" : undefined} />
    </button>
  );
}

/* ---------- 2 HoldButton ---------- */
export function HoldButton({ onConfirm, children, ms = 1400, disabled, className = "", doneLabel }: { onConfirm: () => void; children: ReactNode; ms?: number; disabled?: boolean; className?: string; doneLabel?: ReactNode }) {
  const [state, setState] = useState<"idle" | "hold" | "done">("idle");
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stop = () => { clearTimeout(t.current); setState((s) => (s === "hold" ? "idle" : s)); };
  const start = () => {
    if (disabled || state === "done") return;
    setState("hold");
    t.current = setTimeout(() => { setState("done"); onConfirm(); }, calm() ? 500 : ms);
  };
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <button type="button" disabled={disabled} className={`mx-hold ${state === "hold" ? "is-hold" : ""} ${state === "done" ? "is-done" : ""} ${className}`} style={{ ["--mx-hold" as string]: `${ms}ms` }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); start(); }} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}
      onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); start(); } }} onKeyUp={stop}
      onContextMenu={(e) => e.preventDefault()} aria-describedby={undefined}>
      <span className="mx-hold-fill" aria-hidden="true" />
      <span className="mx-hold-label">{state === "done" && doneLabel ? doneLabel : children}</span>
    </button>
  );
}

/* ---------- 4 TabPills ---------- */
export function TabPills<T extends string>({ value, onChange, options, label, className = "" }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null), pill = useRef<HTMLSpanElement>(null), prev = useRef<number>(-1);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  useLayoutEffect(() => {
    const place = (anim: boolean) => {
      const b = box.current?.querySelectorAll<HTMLElement>("[role=tab]")[idx], p = pill.current, wrap = box.current;
      if (!b || !p || !wrap) return;
      const right = idx > prev.current;
      p.style.transition = anim && !calm() && prev.current >= 0
        ? right ? "right .28s cubic-bezier(.3,.7,.2,1), left .42s cubic-bezier(.3,.7,.2,1) .1s" : "left .28s cubic-bezier(.3,.7,.2,1), right .42s cubic-bezier(.3,.7,.2,1) .1s"
        : "none";
      p.style.left = `${b.offsetLeft}px`; p.style.right = `${wrap.clientWidth - b.offsetLeft - b.offsetWidth}px`;
    };
    place(true); prev.current = idx;
    const ro = new ResizeObserver(() => place(false)); if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [idx]);
  return (
    <div ref={box} role="tablist" aria-label={label} className={`mx-tabs ${className}`}>
      <span ref={pill} className="mx-tabs-pill" aria-hidden="true" />
      {options.map((o) => <button key={o.value} type="button" role="tab" aria-selected={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  );
}

/* ---------- 5 SkeletonReveal ---------- */
export function SkeletonReveal({ ready = true, lines = 3, children, className = "" }: { ready?: boolean; lines?: number; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [go, setGo] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setTimeout(() => setGo(true), 500); io.disconnect(); } }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [ready]);
  return (
    <div ref={ref} className={`mx-sk ${go ? "mx-sk-go" : ""} ${className}`}>
      <div className="mx-sk-ghost" aria-hidden="true">{Array.from({ length: lines }, (_, i) => <i key={i} style={{ width: `${[42, 94, 76, 60][i % 4]}%` }} />)}</div>
      <div className="mx-sk-real" aria-busy={!go}>{children}</div>
    </div>
  );
}

/* ---------- 6 ProgressButton ---------- */
/** A button that fills like a progress bar while `busy`, its label switching to `busyLabel`; it turns back if the work fails. */
export function ProgressButton({ busy, children, busyLabel = "Working…", className = "", ...rest }: { busy: boolean; busyLabel?: ReactNode } & React.ComponentProps<"button">) {
  return (
    <button {...rest} aria-busy={busy || undefined} disabled={rest.disabled || busy} className={`mx-prog ${busy ? "is-busy" : ""} ${className}`}>
      <span className="mx-prog-bar" aria-hidden="true"><i /></span>
      <span className="mx-prog-label" aria-live="polite">
        {busy ? <><span className="mx-prog-spin" aria-hidden="true" />{busyLabel}</> : children}
      </span>
    </button>
  );
}

/* ---------- 7 origin-aware pop ---------- */
/** Sets a menu's transform-origin to the middle of the button that opened it. Use with class `mx-pop`. */
export function originFrom(trigger: HTMLElement | null, menu: HTMLElement | null) {
  if (!trigger || !menu) return;
  const t = trigger.getBoundingClientRect(), m = menu.getBoundingClientRect();
  menu.style.transformOrigin = `${t.left + t.width / 2 - m.left}px ${t.top + t.height / 2 - m.top}px`;
}

/* ---------- 8 SearchExpand ---------- */
export function SearchExpand({ value, onChange, placeholder, className = "" }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const inp = useRef<HTMLInputElement>(null);
  const id = useId();
  const shut = () => { setOpen(false); onChange(""); };
  return (
    <div className={`mx-search ${open ? "is-open" : ""} ${className}`}>
      <button type="button" className="mx-search-icon" aria-label={placeholder} aria-controls={id} aria-expanded={open} onClick={() => { setOpen(true); setTimeout(() => inp.current?.focus({ preventScroll: true }), 120); }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      </button>
      <input ref={inp} id={id} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} tabIndex={open ? 0 : -1} onKeyDown={(e) => e.key === "Escape" && shut()} />
      <button type="button" className="mx-search-x" aria-label="Close search" tabIndex={open ? 0 : -1} onClick={shut}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
    </div>
  );
}

/* ---------- 10 LiquidHeart ---------- */
const HEART = "M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.2 0 3.9 1.3 5.3 3 1.4-1.7 3.1-3 5.3-3 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21Z";
export function LiquidHeart({ on, onChange, label = "Save", onLabel = "Saved", className = "" }: { on: boolean; onChange: (v: boolean) => void; label?: string; onLabel?: string; className?: string }) {
  const clip = useId().replace(/:/g, "");
  const [moving, setMoving] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <button type="button" aria-pressed={on} onClick={() => { onChange(!on); setMoving(true); clearTimeout(t.current); t.current = setTimeout(() => setMoving(false), 1300); }}
      className={`mx-heart ${on ? "is-on" : ""} ${moving ? "is-moving" : ""} ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <defs><clipPath id={clip}><path d={HEART} /></clipPath></defs>
        <g clipPath={`url(#${clip})`}><g className="mx-heart-lvl"><path className="mx-heart-wave" d="M0 3q3-3 6 0t6 0 6 0 6 0 6 0 6 0 6 0 6 0V30H0Z" /></g></g>
        <path d={HEART} fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
      <span>{on ? onLabel : label}</span>
    </button>
  );
}
