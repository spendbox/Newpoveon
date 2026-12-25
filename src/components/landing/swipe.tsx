"use client";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";

/* ------------------------------------------------------------------ Pop-ups */

/**
 * A pop-up: a sheet from the bottom on a phone, a box in the middle on a computer. Stays in the page when closed.
 * `footer` stays pinned at the bottom (always on screen) while the rest scrolls.
 */
export function Sheet({ open, onClose, title, children, wide = false, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const el = panel.current;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el?.focus();
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = prev;
      // Anything playing inside stops when the pop-up closes.
      el?.querySelectorAll("video").forEach((v) => v.pause());
    };
  }, [open, onClose]);
  return (
    <div hidden={!open} className="fixed inset-0 z-[70]">
      <div className="flex h-full items-end justify-center md:items-center md:p-6">
        <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-[#0B1512]/60" />
        <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id}
          className={`relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-surface text-ink outline-none md:rounded-[28px] ${wide ? "md:max-w-[760px]" : "md:max-w-[560px]"}`}>
          <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 md:p-7 ${footer ? "pb-4" : "pb-[max(20px,env(safe-area-inset-bottom))]"}`}>
            <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-line md:hidden" />
            <div className="flex items-start justify-between gap-3">
              <h2 id={id} className="font-display text-[22.5px] leading-tight font-bold tracking-[-0.02em] md:text-[26.5px]">{title}</h2>
              <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2 hover:bg-line"><Icon name="close" size={18} strokeWidth={2.4} /></button>
            </div>
            <div className="mt-4">{children}</div>
          </div>
          {footer && <div className="shrink-0 border-t border-line bg-surface px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] md:px-7 md:pb-6">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

/** A small button that opens a pop-up with the details. */
export function More({ label, title, children, tone = "light", icon, wide }: { label: string; title: string; children: ReactNode; tone?: "light" | "dark" | "white" | "green"; icon?: IconName; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const look = { light: "bg-surface text-ink ring-1 ring-line", white: "bg-white/70 text-ink ring-1 ring-black/10", dark: "bg-ink text-white", green: "bg-[#136F58] text-white" }[tone];
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`inline-flex min-h-[46px] items-center gap-2 rounded-full px-5 text-[14px] font-semibold transition-transform active:scale-95 ${look}`}>
        {icon && <Icon name={icon} size={17} strokeWidth={2.4} />}{label}{!icon && <Icon name="arrowRight" size={16} strokeWidth={2.4} />}
      </button>
      <Sheet open={open} onClose={close} title={title} wide={wide}>{children}</Sheet>
    </>
  );
}

/* ------------------------------------------------------------------ Videos */

/** A video that only loads when someone presses play, then plays with sound. Portrait (9:16) or wide (16:9). */
export function PlayVideo({ src, poster, label, portrait = false, className = "" }: { src: string; poster: string; label: string; portrait?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const start = () => {
    setStarted(true);
    const v = ref.current;
    if (v) { v.controls = true; void v.play().catch(() => {}); }
  };
  return (
    <div className={`relative overflow-hidden bg-[#161B22] ${portrait ? "aspect-[9/16]" : "aspect-video"} ${className}`}>
      <video ref={ref} className="absolute inset-0 h-full w-full object-cover" poster={poster} preload="none" playsInline aria-label={label}>
        <source src={src} type="video/mp4" />
      </video>
      {!started && (
        <button type="button" onClick={start} aria-label={`Play: ${label}`} className="group absolute inset-0 grid place-items-center bg-black/10 transition hover:bg-black/20">
          <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#FFC23D] text-[#161B22] shadow-[0_14px_34px_-8px_rgb(0_0_0/0.55)] transition group-hover:scale-105">
            <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor" /></svg>
          </span>
        </button>
      )}
    </div>
  );
}

/** A short muted clip that plays on a loop (still, on the first frame, for people who turn motion off). */
export function LoopVideo({ src, label, className = "" }: { src: string; label: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => { if (mq.matches) v.pause(); else void v.play().catch(() => {}); };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  return <video ref={ref} src={src} muted loop playsInline preload="metadata" aria-label={label} className={className} />;
}

/* ------------------------------------------------------------------ The pages */

const Deck = createContext<{ openStart: () => void }>({ openStart: () => {} });
/** Opens the "Talk to Pove" pop-up from anywhere on the page. */
export function TalkLink({ className, children }: { className?: string; children: ReactNode }) {
  const { openStart } = useContext(Deck);
  return <a href="#start" onClick={(e) => { e.preventDefault(); openStart(); }} className={className}>{children}</a>;
}

/**
 * The landing page: one screen, with pages you swipe between (arrows and dots on a computer). The
 * "Talk to Pove" button stays in the same spot on every page and opens the minutes pop-up.
 * Links to #start open it too, and #<page id> goes to that page, so old links keep working.
 */
export function SwipeDeck({ pages, ids, labels, start, startTitle }: { pages: ReactNode[]; ids: string[]; labels: string[]; start: ReactNode; startTitle: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const openStart = useCallback(() => setOpen(true), []);
  const n = pages.length;

  const go = useCallback((k: number, smooth = true) => {
    const el = track.current;
    if (!el) return;
    const to = Math.max(0, Math.min(n - 1, k));
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: to * el.clientWidth, behavior: smooth && !calm ? "smooth" : "auto" });
    setI(to);
  }, [n]);

  // Old links: #start opens the minutes, #how, #doctors, #brain… go to their page.
  useEffect(() => {
    const follow = () => {
      const h = location.hash.slice(1);
      if (!h) return;
      if (h === "start") { setOpen(true); return; }
      const k = ids.indexOf(h);
      if (k >= 0) go(k, false);
    };
    follow();
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
  }, [ids, go]);

  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const k = Math.round(el.scrollLeft / el.clientWidth);
    if (k !== i) setI(k);
  };

  return (
    <Deck.Provider value={{ openStart }}>
      <div className="relative h-[100dvh] min-h-[560px] w-full overflow-hidden bg-ground"
        onKeyDown={(e) => { if (e.target instanceof HTMLElement && e.target.closest("input, textarea, [role=dialog]")) return; if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1); }}>
        <div ref={track} onScroll={onScroll} className="flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-roledescription="carousel" aria-label="About Pove">
          {pages.map((p, k) => (
            <section key={ids[k]} id={ids[k]} aria-roledescription="slide" aria-label={`${k + 1} of ${n}: ${labels[k]}`} aria-hidden={k !== i || undefined} inert={k !== i}
              className="h-full w-full shrink-0 snap-start snap-always overflow-y-auto">
              {p}
            </section>
          ))}
        </div>

        <button type="button" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous page" className="absolute top-1/2 left-5 z-30 hidden h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink shadow-[0_12px_30px_-12px_rgb(0_0_0/0.45)] transition hover:scale-105 disabled:opacity-0 md:flex"><Icon name="arrowLeft" size={22} strokeWidth={2.4} /></button>
        <button type="button" onClick={() => go(i + 1)} disabled={i === n - 1} aria-label="Next page" className="absolute top-1/2 right-5 z-30 hidden h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink shadow-[0_12px_30px_-12px_rgb(0_0_0/0.45)] transition hover:scale-105 disabled:opacity-0 md:flex"><Icon name="arrowRight" size={22} strokeWidth={2.4} /></button>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2.5 px-4 pb-[max(14px,env(safe-area-inset-bottom))]">
          <div className="pointer-events-auto flex items-center gap-1" role="group" aria-label="Pages">
            {labels.map((l, k) => (
              <button key={l} type="button" onClick={() => go(k)} aria-label={`Go to page ${k + 1}: ${l}`} aria-current={k === i || undefined} className="flex h-6 items-center px-[3px]">
                <span className={`block h-2 rounded-full transition-all duration-300 ${k === i ? "w-6 bg-[#136F58]" : "w-2 bg-[#161B22]/25"}`} />
              </button>
            ))}
          </div>
          <button type="button" onClick={openStart} className="pointer-events-auto flex min-h-[60px] w-full max-w-[440px] items-center justify-center gap-2.5 rounded-full bg-[#FFC23D] px-6 text-[16.5px] font-bold text-[#161B22] shadow-[0_16px_34px_-14px_rgb(255_194_61/0.9)] transition-transform active:scale-95">
            <Icon name="mic" size={21} strokeWidth={2.4} />Talk to Pove
          </button>
          <p className="text-center text-[12px] text-muted">Pove is an AI, not a doctor. In an emergency, call 112.</p>
        </div>
      </div>
      <Sheet open={open} onClose={close} title={startTitle}>{start}</Sheet>
    </Deck.Provider>
  );
}
