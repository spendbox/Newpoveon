"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { PoveonMark } from "@/components/poveon-mark";

/**
 * The call to action that stays on screen through every landing card. It steps aside only while a
 * pay form (which has its own button) is actually showing, so it never covers it.
 */
export function StickyTalk() {
  const [hide, setHide] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const forms = Array.from(document.querySelectorAll<HTMLElement>("form[data-pay]"));
    if (!forms.length) return;
    // The landing cards stay pinned while the next card slides over them, so a pay form can be "on
    // screen" but covered. It only counts when it's really the thing showing (checked at a few points).
    const visible = (f: HTMLElement) => {
      const r = f.getBoundingClientRect();
      const top = Math.max(r.top, 0), bottom = Math.min(r.bottom, innerHeight);
      if (bottom - top < Math.min(r.height, innerHeight) * 0.35) return false;
      const x = r.left + r.width / 2;
      return [0.25, 0.5, 0.75].some((k) => {
        const hit = document.elementsFromPoint(x, top + (bottom - top) * k).find((el) => !bar.current?.contains(el));
        return !!hit && f.contains(hit);
      });
    };
    let raf = 0;
    const check = () => { raf = 0; setHide(forms.some(visible)); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div ref={bar} className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))] transition-[transform,opacity] duration-500 [transition-timing-function:var(--mx-spring)] ${hide ? "translate-y-[140%] opacity-0" : "translate-y-0 opacity-100"}`} aria-hidden={hide || undefined}>
      <div className="pointer-events-auto flex w-full max-w-[560px] items-center gap-3 rounded-full bg-[#0B1512]/85 p-2 pl-2.5 text-white shadow-[0_24px_50px_-18px_rgb(0_0_0/0.7)] ring-1 ring-white/15 backdrop-blur-xl">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white"><PoveonMark size={24} /></span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[15px] font-bold">Pove</span>
          <span className="flex items-center gap-1.5 truncate text-[12.5px] text-white/70"><span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#34D399]" />Available now</span>
        </span>
        <a href="#start" tabIndex={hide ? -1 : 0} className="mx-mag inline-flex min-h-[52px] shrink-0 items-center gap-2 rounded-full bg-[#FFC23D] px-5 text-[16px] font-bold whitespace-nowrap text-[#161B22] shadow-[0_12px_26px_-12px_rgb(255_194_61/0.9)] transition-transform active:scale-95 sm:px-6">
          <span data-mx-label className="inline-flex items-center gap-2"><Icon name="mic" size={19} strokeWidth={2.4} />Talk to Pove</span>
        </a>
      </div>
    </div>
  );
}
