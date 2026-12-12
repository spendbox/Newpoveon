"use client";
import { motion, useReducedMotion } from "framer-motion";
import type { ChapterKey } from "@/lib/chapters";

const OFF = "#D5DAE2";
const BASE_OFF = "#E2E6EC";

/**
 * A little body that fills in as the check is answered: About you fills the body, the heart turns
 * red, the legs go green for your day, a moon rises for your nights and sparks appear for your mind.
 * Progress you watch, not a count. The part being answered right now gently pulses.
 */
export function BodyProgress({ done, current = null, glow = null, className = "", label }: {
  /** Which sections are done, in section order: you, heart, day, nights, mind. */
  done: Record<ChapterKey, boolean>;
  /** The section being answered: its part pulses. */
  current?: ChapterKey | null;
  /** A part that has just been filled: it pops in. */
  glow?: ChapterKey | null;
  className?: string;
  label?: string;
}) {
  const reduce = useReducedMotion();
  const base = done.you ? "#C9D6EA" : BASE_OFF;
  const part = (key: ChapterKey) => ({
    ...(current === key && !reduce ? { animate: { opacity: [1, 0.35, 1] }, transition: { duration: 1.6, repeat: Infinity } } : {}),
    ...(glow === key && !reduce ? { initial: { scale: 0.3, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { type: "spring" as const, stiffness: 260, damping: 12, delay: 0.6 } } : {}),
    style: { transformBox: "fill-box" as const, transformOrigin: "center" },
  });
  return (
    <svg viewBox="0 0 120 150" className={className} role="img" aria-label={label ?? "Your check so far"}>
      {/* The body: filled once About you is done */}
      <motion.g {...part("you")}>
        <circle cx="60" cy="27" r="14" fill={base} />
        <rect x="40" y="46" width="40" height="50" rx="15" fill={base} />
        <rect x="26" y="50" width="11" height="40" rx="5.5" fill={base} />
        <rect x="83" y="50" width="11" height="40" rx="5.5" fill={base} />
      </motion.g>
      {/* Legs: your day */}
      <motion.g {...part("day")}>
        <rect x="44" y="94" width="14" height="48" rx="7" fill={done.day ? "#8FD3BF" : base} />
        <rect x="62" y="94" width="14" height="48" rx="7" fill={done.day ? "#8FD3BF" : base} />
      </motion.g>
      {/* Heart */}
      <motion.path {...part("heart")} d="M66 74c-5-3.6-9-7-9-11.2a4.6 4.6 0 0 1 9-1.4 4.6 4.6 0 0 1 9 1.4c0 4.2-4 7.6-9 11.2z" fill={done.heart ? "#E2553A" : OFF} />
      {/* Moon: your nights */}
      <motion.path {...part("nights")} d="M104 12a10 10 0 1 0 8 15 8 8 0 0 1-8-15z" fill={done.nights ? "#5B7FBF" : OFF} />
      {/* Sparks: your mind */}
      <motion.g {...part("mind")} fill={done.mind ? "#FFC23D" : OFF}>
        <path d="M36 10l1.8 4.2L42 16l-4.2 1.8L36 22l-1.8-4.2L30 16l4.2-1.8z" />
        <path d="M84 2l1.3 3L88 6.3l-2.7 1.2L84 10.5l-1.3-3L80 6.3l2.7-1.3z" />
        <circle cx="26" cy="30" r="2.4" />
      </motion.g>
    </svg>
  );
}
