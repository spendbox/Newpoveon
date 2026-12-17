"use client";
/**
 * The Poveon motion kit: the shared button and control behaviours used across the site.
 *
 *  1 Toggle         – the knob stretches as it slides, then lands round
 *  2 HoldButton     – hold to confirm; let go early and it drains back
 *  3 magnetic       – every solid button (and any `.mx-mag`) leans toward the pointer, its label further
 *  4 TabPills       – the pill's leading edge moves first, the trailing edge catches up
 *  5 SkeletonReveal – the shimmer itself sweeps the real content in
 *  6 ProgressButton – the button becomes a progress bar while it works, then turns back
 *  7 `.mx-pop`      – menus grow out of the button that opened them (see originFrom)
 *  8 SearchExpand   – the icon unrolls into a search field
 *  9 tilt           – any `[data-tilt]` element swings with drag speed and springs upright
 * 10 LiquidHeart    – fills like a glass, sloshes, settles
 *
 * MotionRoot (mounted once in the root layout) applies press spring, magnetic, loading fill, tab glide and
 * tilt to every page automatically.
 * Everything calms down under prefers-reduced-motion.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const calm = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* ---------- Site-wide behaviours (MotionRoot) ---------- */
/** A real, solid button-looking control (has a background, button-sized). Cached per element. */
const solidCache = new WeakMap<Element, boolean>();
function isSolid(el: HTMLElement) {
  let v = solidCache.get(el);
  if (v === undefined) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    const bg = cs.backgroundImage !== "none" || !/(?:,|\/)\s*0\)$|^transparent$/.test(cs.backgroundColor);
    v = bg && r.height >= 36 && r.height <= 90 && r.width >= 72 && r.width <= 460 && !el.closest("[data-no-motion]");
    solidCache.set(el, v);
  }
  return v;
}
const CONTROL = "button, a[href], [role=button], [role=tab], summary";

/**
 * Mounted once in the root layout. Gives every button on the site the shared behaviours, with no
 * per-page work:
 *  - press spring: solid buttons and button-links dip and spring back on tap (touch and mouse)
 *  - magnetic: with a mouse, solid buttons lean toward the pointer and their label leans further
 *  - loading: any button that is busy (aria-busy, or disabled while its label ends in "…") fills like
 *    a progress bar until it is done (see [data-mx-busy] in globals.css)
 *  - tab pill glide: in any [role=tablist], the selected background glides to the new tab, leading edge first
 *  - tilt: drag a [data-tilt] element and it swings with how fast you move it
 */
export function MotionRoot() {
  useEffect(() => {
    const reduce = calm();
    const offs: (() => void)[] = [];

    // Loading: mark busy buttons so CSS can turn them into a progress bar.
    let raf = 0;
    const scan = () => {
      raf = 0;
      document.querySelectorAll<HTMLElement>("button, a[aria-busy]").forEach((b) => {
        const busy = b.getAttribute("aria-busy") === "true" || ((b as HTMLButtonElement).disabled && /…\s*$/.test(b.textContent ?? ""));
        if (busy && !b.hasAttribute("data-mx-busy") && !b.closest(".mx-prog, .mx-hold, [data-no-motion]")) { b.style.setProperty("--mx-bw", `${b.offsetWidth}px`); b.setAttribute("data-mx-busy", ""); }
        else if (!busy && b.hasAttribute("data-mx-busy")) b.removeAttribute("data-mx-busy");
      });
    };
    const mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(scan); });
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["disabled", "aria-busy"] });
    scan();
    offs.push(() => { mo.disconnect(); cancelAnimationFrame(raf); });
    if (reduce) return () => offs.forEach((f) => f());

    // Press spring (Web Animations, so it never fights a button's own CSS transitions).
    const press = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>(CONTROL);
      if (!el || (el as HTMLButtonElement).disabled || !isSolid(el) || el.closest("[data-tilt], .mx-hold")) return;
      const down = el.animate([{ scale: "1" }, { scale: "0.96" }], { duration: 110, easing: "ease-out", fill: "forwards" });
      const up = () => {
        down.cancel();
        el.animate([{ scale: "0.96" }, { scale: "1.015", offset: 0.55 }, { scale: "1" }], { duration: 460, easing: "cubic-bezier(.34,1.56,.64,1)" });
        removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      };
      addEventListener("pointerup", up); addEventListener("pointercancel", up);
    };
    document.addEventListener("pointerdown", press, { passive: true });
    offs.push(() => document.removeEventListener("pointerdown", press));

    // Magnetic: only with a real hovering pointer.
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      let cur: HTMLElement | null = null;
      const label = (el: HTMLElement) => el.querySelector<HTMLElement>("[data-mx-label]");
      const reset = (el: HTMLElement) => {
        el.style.translate = ""; const lab = label(el); if (lab) lab.style.translate = "";
        setTimeout(() => { if (cur !== el) { el.style.transition = ""; } }, 600);
        el.style.transition = "translate .6s cubic-bezier(.34,1.56,.64,1)";
      };
      const move = (e: PointerEvent) => {
        const hit = (e.target as Element | null)?.closest<HTMLElement>(CONTROL);
        const el = hit && !(hit as HTMLButtonElement).disabled && (hit.matches(".mx-mag, [data-magnetic]") || isSolid(hit)) ? hit : null;
        if (cur && cur !== el) { reset(cur); cur = null; }
        if (!el) return;
        cur = el;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const k = Math.min(1, 160 / Math.max(r.width, 1)); // wide buttons move less
        el.style.transition = "translate .25s cubic-bezier(.22,1,.36,1)";
        el.style.translate = `${(dx * 0.2 * k).toFixed(1)}px ${(dy * 0.28).toFixed(1)}px`;
        const lab = label(el);
        if (lab) { lab.style.transition = el.style.transition; lab.style.translate = `${(dx * 0.1 * k).toFixed(1)}px ${(dy * 0.14).toFixed(1)}px`; }
      };
      const leave = (e: PointerEvent) => { if (cur && !cur.contains(e.relatedTarget as Node)) { reset(cur); cur = null; } };
      document.addEventListener("pointermove", move, { passive: true });
      document.addEventListener("pointerout", leave, { passive: true });
      offs.push(() => { document.removeEventListener("pointermove", move); document.removeEventListener("pointerout", leave); });
    }

    // Tab pill glide for every tablist: animate a copy of the selected tab's background to the new tab.
    const tabClick = (e: MouseEvent) => {
      const tab = (e.target as Element | null)?.closest<HTMLElement>("[role=tab]");
      const list = tab?.closest<HTMLElement>("[role=tablist]");
      if (!tab || !list || list.classList.contains("mx-tabs") || tab.getAttribute("aria-selected") === "true") return;
      const old = list.querySelector<HTMLElement>('[role=tab][aria-selected="true"]');
      if (!old) return;
      const lr = list.getBoundingClientRect(), from = old.getBoundingClientRect();
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const now = list.querySelector<HTMLElement>('[role=tab][aria-selected="true"]');
        if (!now || now === old) return;
        const to = now.getBoundingClientRect(), cs = getComputedStyle(now);
        if (cs.backgroundColor === getComputedStyle(old).backgroundColor && cs.backgroundImage === "none") {
          if (/(?:,|\/)\s*0\)$|^transparent$/.test(cs.backgroundColor)) return; // selected tab has no background to glide
        }
        const ghost = document.createElement("span");
        const right = to.left > from.left;
        Object.assign(ghost.style, {
          position: "absolute", pointerEvents: "none", zIndex: "0", borderRadius: cs.borderRadius, background: cs.background, boxShadow: cs.boxShadow,
          top: `${from.top - lr.top + list.clientTop}px`, height: `${from.height}px`,
          left: `${from.left - lr.left - list.clientLeft + list.scrollLeft}px`, width: `${from.width}px`,
        });
        if (getComputedStyle(list).position === "static") list.style.position = "relative";
        const kids = Array.from(list.querySelectorAll<HTMLElement>("[role=tab]"));
        const saved = kids.map((k) => [k.style.position, k.style.zIndex]);
        kids.forEach((k) => { if (getComputedStyle(k).position === "static") k.style.position = "relative"; k.style.zIndex = "1"; });
        const nowBg = [now.style.background, now.style.boxShadow];
        now.style.background = "transparent"; now.style.boxShadow = "none";
        list.prepend(ghost);
        const L0 = from.left - lr.left, R0 = L0 + from.width, L1 = to.left - lr.left, R1 = L1 + to.width;
        // Leading edge first, trailing edge catches up.
        const mid = right ? { left: `${L0 + (L1 - L0) * 0.25}px`, width: `${R1 - (L0 + (L1 - L0) * 0.25)}px` } : { left: `${L1}px`, width: `${(R0 + (R1 - R0) * 0.25) - L1}px` };
        const a = ghost.animate([{ left: `${L0}px`, width: `${from.width}px` }, { ...mid, offset: 0.55 }, { left: `${L1}px`, width: `${to.width}px` }], { duration: 420, easing: "cubic-bezier(.3,.7,.2,1)" });
        const done = () => { ghost.remove(); now.style.background = nowBg[0]; now.style.boxShadow = nowBg[1]; kids.forEach((k, i) => { k.style.position = saved[i][0]; k.style.zIndex = saved[i][1]; }); };
        a.onfinish = done; a.oncancel = done;
      }));
    };
    document.addEventListener("click", tabClick, true);
    offs.push(() => document.removeEventListener("click", tabClick, true));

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
