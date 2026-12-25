"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

/**
 * Example results that take turns on the homepage photo, worded the way real results are.
 * They're labelled as an example for a 32-year-old, so nobody reads them as their own.
 */
const EXAMPLES: { label: string; big: string; small?: string; bg: string; ink: string }[] = [
  { label: "Heartbeats so far", big: "1.2 billion", bg: "bg-[#D9452B]", ink: "text-white" },
  { label: "Diabetes risk", big: "About 1 in 100", small: "chance of diabetes in 10 years", bg: "bg-[#8FD3BF]", ink: "text-[#161B22]" },
  { label: "Heart age", big: "30", small: "2 years younger than you", bg: "bg-[#FFD166]", ink: "text-[#161B22]" },
  { label: "Heart attack or stroke risk", big: "0.6%", small: "in the next 10 years", bg: "bg-[#1D2A4D]", ink: "text-white" },
  { label: "Wellbeing (last 2 weeks)", big: "76 / 100", small: "Looking good", bg: "bg-[#D9452B]", ink: "text-white" },
];

export function HeroStickers() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % EXAMPLES.length), 2800);
    return () => clearInterval(t);
  }, []);
  const x = EXAMPLES[i];
  return (
    <div className="absolute right-[-6px] bottom-0 md:right-[-28px] md:-bottom-6" aria-live="off">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={x.label}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14, rotate: 0, scale: 0.94 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, rotate: 3, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.96 }}
          transition={{ duration: 0.32, ease: "easeOut" }}
          className={`rounded-[18px] px-4 py-3 shadow-[0_14px_30px_rgba(0,0,0,0.35)] md:px-5 md:py-4 ${x.bg} ${x.ink}`}>
          <p className="text-[12px] font-semibold opacity-80">{x.label}</p>
          <p className="mt-1 font-display text-[24.5px] leading-none font-bold tracking-tight whitespace-nowrap md:text-[32.5px]">{x.big}</p>
          {x.small && <p className="mt-1 text-[12px] font-medium whitespace-nowrap opacity-80">{x.small}</p>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
