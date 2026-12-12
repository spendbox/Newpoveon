"use client";
import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { ChapterKey } from "@/lib/chapters";
import type { BodyArea } from "@/content/learn";
import { ORGANS } from "@/components/body-figure";
import { BODY_OUTLINE, HEAD } from "@/components/mannequin";

const OFF = "#D5DAE2";

/** Which organs each section lights up. About you fills the body itself (and the waist). */
const LIGHTS: Record<ChapterKey, BodyArea[]> = {
  you: ["waist"],
  heart: ["heart", "bp", "sugar", "kidneys", "lungs"],
  day: ["legs", "liver"],
  nights: ["sleep"],
  mind: ["mind"],
};

/**
 * The same organ body as the body map, filling in as the check is answered: About you fills the body,
 * then each section lights up the organs it looks at. Progress you watch, not a count.
 * The part being answered right now gently pulses; a part just finished pops in.
 */
export function BodyProgress({ done, current = null, glow = null, className = "", label }: {
  /** Which sections are done. */
  done: Record<ChapterKey, boolean>;
  /** The section being answered: its organs pulse. */
  current?: ChapterKey | null;
  /** A section that has just been finished: its organs pop in. */
  glow?: ChapterKey | null;
  className?: string;
  label?: string;
}) {
  const reduce = useReducedMotion();
  const u = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (n: string) => `${n}-${u}`;
  const motionFor = (key: ChapterKey) => ({
    ...(current === key && !reduce ? { animate: { opacity: [1, 0.35, 1] }, transition: { duration: 1.6, repeat: Infinity } } : {}),
    ...(glow === key && !reduce ? { initial: { scale: 0.3, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { type: "spring" as const, stiffness: 260, damping: 12, delay: 0.6 } } : {}),
    style: { transformBox: "fill-box" as const, transformOrigin: "center" },
  });
  const skin = done.you ? `url(#${id("skin")})` : "#E8EBF0";

  return (
    <svg viewBox="50 6 200 556" className={className} role="img" aria-label={label ?? "Your check so far"}>
      <defs>
        <linearGradient id={id("skin")} gradientUnits="userSpaceOnUse" x1="0" x2="300" y1="0" y2="0">
          <stop offset="0" stopColor="#C9D6EA" /><stop offset=".5" stopColor="#EEF2F8" /><stop offset="1" stopColor="#C9D6EA" />
        </linearGradient>
        <clipPath id={id("body")}><path d={BODY_OUTLINE} /></clipPath>
        <clipPath id={id("head")}><path d={HEAD} /></clipPath>
      </defs>
      <motion.g {...motionFor("you")}>
        <path d={BODY_OUTLINE} fill={skin} stroke="#c9d3e2" strokeWidth="3" />
        <path d={HEAD} fill={skin} stroke="#c9d3e2" strokeWidth="3" />
      </motion.g>
      {(Object.keys(LIGHTS) as ChapterKey[]).map((key) => (
        <motion.g key={key} {...motionFor(key)}>
          {LIGHTS[key].map((a) => {
            const o = ORGANS[a];
            const fill = done[key] ? o.color : OFF;
            const clip = `url(#${id(a === "mind" ? "head" : "body")})`;
            return o.band
              ? <path key={a} d={o.band} fill="none" stroke={fill} strokeWidth="7" strokeDasharray="3 8" strokeLinecap="round" clipPath={clip} />
              : <g key={a} clipPath={clip}>
                  <path d={o.d} fill={fill} opacity={a === "legs" ? 0.7 : 1} />
                  {o.detail && done[key] && <path d={o.detail} fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".85" />}
                </g>;
          })}
        </motion.g>
      ))}
    </svg>
  );
}
