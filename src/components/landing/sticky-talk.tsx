"use client";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { PoveonMark } from "@/components/poveon-mark";

/**
 * The call to action that stays on screen through every landing card. It steps aside only while a
 * pay form (which has its own button) is in view, so it never covers it.
 */
export function StickyTalk() {
  const [hide, setHide] = useState(false);
  useEffect(() => {
    const forms = Array.from(document.querySelectorAll("form[data-pay]"));
    if (!forms.length) return;
    const seen = new Set<Element>();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      setHide(seen.size > 0);
    }, { threshold: 0.35 });
    forms.forEach((f) => io.observe(f));
    return () => io.disconnect();
  }, []);
  return (
    <div className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))] transition-[transform,opacity] duration-500 [transition-timing-function:var(--mx-spring)] ${hide ? "translate-y-[140%] opacity-0" : "translate-y-0 opacity-100"}`} aria-hidden={hide || undefined}>
      <div className="pointer-events-auto flex w-full max-w-[560px] items-center gap-3 rounded-full bg-[#0B1512]/85 p-2 pl-2.5 text-white shadow-[0_24px_50px_-18px_rgb(0_0_0/0.7)] ring-1 ring-white/15 backdrop-blur-xl">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white"><PoveonMark size={24} /></span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[15px] font-bold">Dr. Pove</span>
          <span className="flex items-center gap-1.5 truncate text-[12.5px] text-white/70"><span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#34D399]" />Available now</span>
        </span>
        <a href="#start" tabIndex={hide ? -1 : 0} className="mx-mag inline-flex min-h-[52px] shrink-0 items-center gap-2 rounded-full bg-[#FFC23D] px-5 text-[16px] font-bold whitespace-nowrap text-[#161B22] shadow-[0_12px_26px_-12px_rgb(255_194_61/0.9)] transition-transform active:scale-95 sm:px-6">
          <span data-mx-label className="inline-flex items-center gap-2"><Icon name="mic" size={19} strokeWidth={2.4} />Talk to Dr. Pove</span>
        </a>
      </div>
    </div>
  );
}
