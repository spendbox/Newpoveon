"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Real numbers from Poveon, counting up when they come into view. Each is already rounded down on
 * the server, and shown with a "+" so it never claims more than has happened.
 */
export function ProofStats({ stats, dark = false }: { stats: { value: number; label: string }[]; dark?: boolean }) {
  const ref = useRef<HTMLDListElement>(null);
  // 0 to 1: how far the count has got. Starts full, so the page (and anyone without JavaScript) shows the real numbers.
  const [t, setT] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / 1400);
        setT(1 - Math.pow(1 - p, 3));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  if (!stats.length) return null;
  if (dark) {
    // On the dark hero: small glass tiles with the numbers in the brand yellow.
    return (
      <dl ref={ref} className={`grid max-w-xl grid-cols-2 gap-2.5 ${stats.length > 2 ? "sm:grid-cols-4" : ""}`}>
        {stats.map((s) => (
          <div key={s.label} className="min-w-0 rounded-[18px] bg-white/[0.07] px-3.5 py-3 ring-1 ring-white/12 backdrop-blur">
            <dt className="sr-only">{s.label}</dt>
            <dd className="font-display text-[22.5px] leading-none font-bold tracking-[-0.02em] text-[#FFD166] tabular-nums md:text-[24.5px]">{Math.round(s.value * t).toLocaleString("en-NG")}+</dd>
            <dd className="mt-1.5 text-[12px] leading-snug text-white/70">{s.label}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <dl ref={ref} className={`grid max-w-md grid-cols-2 gap-x-6 gap-y-4 border-t pt-5 ${dark ? "border-white/15" : "border-line"} ${stats.length > 2 ? "sm:max-w-xl sm:grid-cols-4" : ""}`}>
      {stats.map((s) => (
        <div key={s.label} className="min-w-0">
          <dt className="sr-only">{s.label}</dt>
          <dd className={`text-[24.5px] leading-none font-bold tracking-[-0.02em] tabular-nums md:text-[28.5px] ${dark ? "text-white" : "text-ink"}`}>{Math.round(s.value * t).toLocaleString("en-NG")}+</dd>
          <dd className={`mt-1.5 text-[12.5px] leading-snug ${dark ? "text-white/65" : "text-muted"}`}>{s.label}</dd>
        </div>
      ))}
    </dl>
  );
}
