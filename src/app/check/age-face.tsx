"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/** Life stages the face grows through. */
const STAGES = ["Baby", "Child", "Teenager", "Young adult", "Adult", "Middle age", "Older"] as const;

/** Which stage someone is at today, from their age. */
export function stageFor(age: number): number {
  if (age < 25) return 3;
  if (age < 40) return 4;
  if (age < 60) return 5;
  return 6;
}

const SKIN = "#A86B3C", SKIN_DARK = "#8A5530", HAIR = "#1E1410", GREY = "#B9BEC4", INK = "#161B22";

/** A simple, friendly face for one life stage. Drawn, not a photo; the same every time. */
function Face({ stage, female, sleeping = false }: { stage: number; female: boolean; sleeping?: boolean }) {
  const baby = stage === 0, child = stage === 1, older = stage === 6, middle = stage === 5;
  // Babies and children have rounder, bigger heads with features lower down.
  const rx = baby ? 60 : child ? 56 : 50;
  const ry = baby ? 56 : child ? 58 : 62;
  const cy = baby ? 112 : 106;
  const eyeY = baby ? 116 : child ? 108 : 102;
  const eyeR = baby ? 7 : child ? 6 : 5;
  const hair = older ? GREY : HAIR;

  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true">
      {/* Long hair sits behind the head */}
      {female && stage >= 2 && !older && <path d={`M${100 - rx - 8} ${cy - 10} Q${100 - rx - 12} ${cy + 70} ${100 - rx + 10} ${cy + 78} L${100 + rx - 10} ${cy + 78} Q${100 + rx + 12} ${cy + 70} ${100 + rx + 8} ${cy - 10} Z`} fill={hair} />}
      {female && child && <><circle cx={100 - rx - 4} cy={cy - 28} r="18" fill={HAIR} /><circle cx={100 + rx + 4} cy={cy - 28} r="18" fill={HAIR} /></>}
      {female && older && <circle cx="100" cy={cy - ry - 6} r="22" fill={GREY} />}

      {/* Ears and head */}
      <ellipse cx={100 - rx + 2} cy={eyeY + 8} rx="9" ry="12" fill={SKIN_DARK} />
      <ellipse cx={100 + rx - 2} cy={eyeY + 8} rx="9" ry="12" fill={SKIN_DARK} />
      <ellipse cx="100" cy={cy} rx={rx} ry={ry} fill={SKIN} />

      {/* Hair on top */}
      {baby && <path d={`M100 ${cy - ry + 2} q-10 -16 4 -20 q12 -2 6 10`} fill="none" stroke={HAIR} strokeWidth="5" strokeLinecap="round" />}
      {baby && female && <path d={`M112 ${cy - ry + 4} l14 -8 v16 z M112 ${cy - ry + 4} l-14 -8 v16 z`} fill="#F28CB1" />}
      {!baby && !older && (
        <path d={`M${100 - rx - 2} ${cy - 6} Q${100 - rx} ${cy - ry - 14} 100 ${cy - ry - 10} Q${100 + rx} ${cy - ry - 14} ${100 + rx + 2} ${cy - 6} Q${100 + rx - 6} ${cy - ry + 18} 100 ${cy - ry + 20} Q${100 - rx + 6} ${cy - ry + 18} ${100 - rx - 2} ${cy - 6} Z`} fill={hair} />
      )}
      {middle && <path d={`M${100 - rx} ${cy - 10} Q${100 - rx + 4} ${cy - 30} ${100 - rx + 12} ${cy - 40}`} stroke={GREY} strokeWidth="6" fill="none" strokeLinecap="round" />}
      {middle && <path d={`M${100 + rx} ${cy - 10} Q${100 + rx - 4} ${cy - 30} ${100 + rx - 12} ${cy - 40}`} stroke={GREY} strokeWidth="6" fill="none" strokeLinecap="round" />}
      {older && !female && <><path d={`M${100 - rx - 2} ${cy - 2} Q${100 - rx} ${cy - 40} ${100 - rx + 18} ${cy - 50}`} stroke={GREY} strokeWidth="12" fill="none" strokeLinecap="round" /><path d={`M${100 + rx + 2} ${cy - 2} Q${100 + rx} ${cy - 40} ${100 + rx - 18} ${cy - 50}`} stroke={GREY} strokeWidth="12" fill="none" strokeLinecap="round" /></>}
      {older && female && <path d={`M${100 - rx - 2} ${cy + 6} Q${100 - rx} ${cy - ry - 12} 100 ${cy - ry - 8} Q${100 + rx} ${cy - ry - 12} ${100 + rx + 2} ${cy + 6} Q${100 + rx - 8} ${cy - ry + 16} 100 ${cy - ry + 18} Q${100 - rx + 8} ${cy - ry + 16} ${100 - rx - 2} ${cy + 6} Z`} fill={GREY} />}

      {/* Lines that come with age */}
      {older && <g stroke={SKIN_DARK} strokeWidth="2.5" fill="none" strokeLinecap="round"><path d={`M84 ${cy - 34} q16 -5 32 0`} /><path d={`M88 ${cy - 26} q12 -4 24 0`} /></g>}
      {(middle || older) && <g stroke={SKIN_DARK} strokeWidth="2.5" fill="none" strokeLinecap="round"><path d={`M${70} ${eyeY + 24} q-4 10 0 18`} /><path d={`M${130} ${eyeY + 24} q4 10 0 18`} /></g>}

      {/* Eyes, cheeks, nose, smile */}
      {sleeping ? (
        // Closed, peaceful eyes: two soft downward curves.
        <g stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round">
          <path d={`M${80 - 9} ${eyeY} q9 8 18 0`} /><path d={`M${120 - 9} ${eyeY} q9 8 18 0`} />
        </g>
      ) : (
        <>
          <circle cx={100 - 20} cy={eyeY} r={eyeR} fill={INK} /><circle cx={100 + 20} cy={eyeY} r={eyeR} fill={INK} />
          <circle cx={100 - 18} cy={eyeY - 2} r={eyeR / 3} fill="#FFFFFF" /><circle cx={100 + 22} cy={eyeY - 2} r={eyeR / 3} fill="#FFFFFF" />
        </>
      )}
      {(baby || child) && <><circle cx="70" cy={eyeY + 20} r="8" fill="#E8836B" opacity="0.5" /><circle cx="130" cy={eyeY + 20} r="8" fill="#E8836B" opacity="0.5" /></>}
      {!baby && <path d={`M100 ${eyeY + 8} q-4 12 2 14`} stroke={SKIN_DARK} strokeWidth="3" fill="none" strokeLinecap="round" />}
      {sleeping
        ? <ellipse cx="100" cy={eyeY + 30} rx="5" ry="4" fill={INK} opacity="0.75" />
        : baby
        ? <ellipse cx="100" cy={eyeY + 26} rx="6" ry="5" fill={INK} opacity="0.8" />
        : <path d={`M${100 - 16} ${eyeY + 32} q16 14 32 0`} stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />}

      {/* Glasses for older faces */}
      {older && !sleeping && <g fill="none" stroke={INK} strokeWidth="3"><circle cx="80" cy={eyeY} r="13" /><circle cx="120" cy={eyeY} r="13" /><path d={`M93 ${eyeY} h14`} /></g>}
      {female && !baby && !older && <circle cx={100 + rx - 2} cy={eyeY + 22} r="4" fill="#FFD166" />}
    </svg>
  );
}

/**
 * The face grows up on screen: baby, child, teenager... up to the stage they're at today.
 * Female or male from their answer. With reduced motion, it just shows today's face.
 */
export function AgeFace({ age, female }: { age: number; female: boolean }) {
  const reduce = useReducedMotion();
  const target = stageFor(age);
  const [stage, setStage] = useState(reduce ? target : 0);

  useEffect(() => {
    if (reduce || stage >= target) return;
    const t = setTimeout(() => setStage((s) => s + 1), stage === 0 ? 1500 : 650);
    return () => clearTimeout(t);
  }, [stage, target, reduce]);

  const today = stage >= target;
  return (
    <div className="flex flex-col items-start">
      <div className="relative h-36 w-36 md:h-40 md:w-40">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={stage} className="absolute inset-0"
            initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.08 }}
            transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}>
            <Face stage={stage} female={female} />
          </motion.div>
        </AnimatePresence>
      </div>
      <motion.span key={`l-${stage}`} className="mt-1 rounded-full bg-black/10 px-3 py-1 text-[12.5px] font-semibold"
        initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        {today ? `You today, age ${age}` : STAGES[stage]}
      </motion.span>
    </div>
  );
}

/**
 * Their face today, fast asleep, with Zs floating up. With reduced motion the Zs stay still.
 */
export function SleepyFace({ age, female }: { age: number | null; female: boolean }) {
  const reduce = useReducedMotion();
  const stage = age === null ? 4 : stageFor(age);
  const zs = [{ x: 0, size: 20, delay: 0 }, { x: 12, size: 26, delay: 0.7 }, { x: 26, size: 34, delay: 1.4 }, { x: 42, size: 42, delay: 2.1 }];
  return (
    <div className="relative h-36 w-52 md:h-40 md:w-56">
      <motion.div className="absolute top-0 left-0 h-36 w-36 md:h-40 md:w-40"
        animate={reduce ? undefined : { scale: [1, 1.03, 1], rotate: [-4, -2, -4] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}>
        <Face stage={stage} female={female} sleeping />
      </motion.div>
      <div className="absolute top-2 left-[132px] md:left-[148px]" aria-hidden="true">
        {zs.map((z, i) => (
          <motion.span key={i} className="absolute font-display font-bold" style={{ left: z.x, fontSize: z.size, top: 40 - i * 4 }}
            initial={reduce ? { opacity: 0.8 - i * 0.15, y: -i * 26 } : { opacity: 0, y: 10, x: 0 }}
            animate={reduce ? undefined : { opacity: [0, 1, 1, 0], y: [10, -20, -50, -80], x: [0, 6, -4, 8] }}
            transition={{ duration: 2.8, repeat: Infinity, delay: z.delay, ease: "easeOut" }}>
            z
          </motion.span>
        ))}
      </div>
    </div>
  );
}
