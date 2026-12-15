"use client";
import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";

const INK = "#161B22";
const BLUSH = "#FFA9A3";

/**
 * Pove, Poveon's guide: a round green friend with a leaf sprout (growing healthier), shiny eyes that
 * blink, and rosy cheeks. "happy" shows smiling eyes and an open grin (when Pove replies); "wave"
 * adds a waving hand (on the hello screen). "doctor" gives Pove a white coat, a stethoscope and a head mirror
 * (Dr Pove); "talking" moves the mouth. Holds still for reduced motion.
 */
export function Pove({ size = 40, happy = false, wave = false, doctor = false, talking = false }: { size?: number; happy?: boolean; wave?: boolean; doctor?: boolean; talking?: boolean }) {
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, "");
  const still = reduce ?? false;

  return (
    <motion.svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="shrink-0 overflow-visible"
      animate={still ? undefined : { y: [0, -2.5, 0] }} transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#25A886" />
          <stop offset="1" stopColor="#0F5E4A" />
        </linearGradient>
      </defs>

      {/* Leaf sprout, swaying gently */}
      <motion.g style={{ originX: "50px", originY: "24px" }} animate={still ? undefined : { rotate: [-7, 7, -7] }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}>
        <path d="M50 25 C50 18 51 13 53 8" stroke="#0F5E4A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M51 15 C42 7 33 9 32 14 C39 19 46 19 51 15 Z" fill="#8FD3BF" />
        <path d="M52.5 11 C58 2 67 2.5 69.5 7 C64.5 13 57.5 14 52.5 11 Z" fill="#B8EAD8" />
      </motion.g>

      {/* Waving hand, behind the body */}
      {wave && (
        <motion.g style={{ originX: "82px", originY: "66px" }} animate={still ? undefined : { rotate: [0, -28, 8, -28, 0] }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1.2, ease: "easeInOut" }}>
          <path d="M80 66 Q93 60 94 45" stroke="#1C9677" strokeWidth="10" fill="none" strokeLinecap="round" />
          <circle cx="94" cy="41" r="7.5" fill="#25A886" />
          <path d="M90.5 37.5 Q94 35 97.5 37.5" stroke="#0F5E4A" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.6" />
        </motion.g>
      )}

      {/* Body, with a soft shine */}
      <path d="M50 23 C75 23 89 37 89 59 C89 81 72 93 50 93 C28 93 11 81 11 59 C11 37 25 23 50 23 Z" fill={`url(#${id}b)`} />
      <ellipse cx="32" cy="40" rx="11" ry="6" fill="#FFFFFF" opacity="0.22" transform="rotate(-32 32 40)" />

      {doctor && (
        <g>
          {/* White coat with a teal shirt and a stethoscope */}
          <path d="M17 76 C27 89 38 94 50 94 C62 94 73 89 83 76 L92 99 L8 99 Z" fill="#FFFFFF" />
          <path d="M17 76 C27 89 38 94 50 94 C62 94 73 89 83 76" fill="none" stroke="#D5DAE2" strokeWidth="1.5" />
          <path d="M40 88 L50 98 L60 88 L50 82 Z" fill="#2FA88A" />
          <path d="M33 80 C29 96 43 103 50 96" fill="none" stroke="#2F5C73" strokeWidth="3" strokeLinecap="round" />
          <path d="M67 80 C71 96 57 103 50 96" fill="none" stroke="#2F5C73" strokeWidth="3" strokeLinecap="round" />
          <circle cx="50" cy="97" r="4.2" fill="#B6C0CB" stroke="#2F5C73" strokeWidth="2" />
          {/* Head mirror on a band */}
          <path d="M14 44 C30 34 70 34 86 44" fill="none" stroke="#D5DAE2" strokeWidth="5" strokeLinecap="round" />
          <circle cx="62" cy="36" r="7.5" fill="#EEF2F7" stroke="#9AA6B2" strokeWidth="2" />
          <circle cx="62" cy="36" r="3.2" fill="#B8C4D0" />
        </g>
      )}

      {/* Eyes: shiny and blinking, or smiling arcs when happy */}
      {happy ? (
        <g stroke={INK} strokeWidth="4.5" fill="none" strokeLinecap="round">
          <path d="M30 58 Q38 49 46 58" /><path d="M54 58 Q62 49 70 58" />
        </g>
      ) : (
        <motion.g style={{ originX: "50px", originY: "56px" }} animate={still ? undefined : { scaleY: [1, 1, 0.1, 1] }}
          transition={{ duration: 0.35, times: [0, 0.4, 0.6, 1], repeat: Infinity, repeatDelay: 3.4 }}>
          <ellipse cx="38" cy="56" rx="8.5" ry="9.5" fill="#FFFFFF" /><ellipse cx="62" cy="56" rx="8.5" ry="9.5" fill="#FFFFFF" />
          <circle cx="39.5" cy="57.5" r="5" fill={INK} /><circle cx="63.5" cy="57.5" r="5" fill={INK} />
          <circle cx="41.5" cy="55" r="1.8" fill="#FFFFFF" /><circle cx="65.5" cy="55" r="1.8" fill="#FFFFFF" />
        </motion.g>
      )}

      {/* Cheeks and mouth */}
      <ellipse cx="26" cy="69" rx="6" ry="3.6" fill={BLUSH} opacity="0.9" />
      <ellipse cx="74" cy="69" rx="6" ry="3.6" fill={BLUSH} opacity="0.9" />
      {talking ? (
        <motion.ellipse cx="50" cy="73" rx="7" fill={INK} animate={still ? { ry: 4 } : { ry: [2, 6, 3, 7, 2] }} transition={{ duration: 0.7, repeat: Infinity, ease: "easeInOut" }} />
      ) : happy ? (
        <>
          <path d="M40 69 Q50 83 60 69 Z" fill={INK} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="50" cy="75.5" rx="4.5" ry="2.6" fill="#FF7A6E" />
        </>
      ) : (
        <path d="M42 71 Q50 78 58 71" stroke={INK} strokeWidth="3.8" fill="none" strokeLinecap="round" />
      )}
    </motion.svg>
  );
}
