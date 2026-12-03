"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { heartbeat } from "@/lib/sound";

const BEAT_MS = 857; // about 70 beats a minute

/**
 * A heart that beats "lub-dub". On each beat it sends out a ripple and a few drops, as if pumping,
 * with a soft heartbeat sound when sound is on. With reduced motion it stays still and silent.
 */
export function HeartPump({ sound, color }: { sound: boolean; color: string }) {
  const reduce = useReducedMotion();
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const start = setTimeout(() => setBeat(1), 900);
    const t = setInterval(() => setBeat((b) => (b ? b + 1 : b)), BEAT_MS);
    return () => { clearTimeout(start); clearInterval(t); };
  }, [reduce]);

  useEffect(() => {
    if (beat && sound) heartbeat();
  }, [beat, sound]);

  // Drops fly out from the top of the heart, like blood leaving through the big arteries.
  const drops = [{ x: -46, y: -64 }, { x: 0, y: -82 }, { x: 46, y: -64 }];

  return (
    <div className="relative flex h-36 w-36 items-center justify-center md:h-40 md:w-40" aria-hidden="true">
      <AnimatePresence>
        {beat > 0 && (
          <motion.span key={`r-${beat}`} className="absolute inset-4 rounded-full border-4"
            style={{ borderColor: color }}
            initial={{ scale: 0.6, opacity: 0.7 }} animate={{ scale: 1.6, opacity: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }} />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {beat > 0 && drops.map((d, i) => (
          <motion.span key={`d-${beat}-${i}`} className="absolute top-1/2 left-1/2 -mt-1.5 -ml-1.5 h-3 w-3 rounded-full"
            style={{ background: color }}
            initial={{ x: 0, y: -18, scale: 0.4, opacity: 1 }} animate={{ x: d.x, y: d.y, scale: 1, opacity: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: "easeOut", delay: 0.05 * i }} />
        ))}
      </AnimatePresence>
      <motion.svg key={`h-${beat}`} viewBox="0 0 100 92" className="relative h-24 w-24 md:h-28 md:w-28"
        initial={false}
        animate={beat ? { scale: [1, 1.16, 0.98, 1.09, 1] } : { scale: 1 }}
        transition={{ duration: 0.5, times: [0, 0.18, 0.38, 0.55, 1], ease: "easeOut" }}>
        <path d="M50 88 C20 66 4 50 4 30 C4 14 16 4 29 4 C38 4 46 9 50 17 C54 9 62 4 71 4 C84 4 96 14 96 30 C96 50 80 66 50 88 Z" fill={color} />
        <path d="M24 22 C27 16 33 14 38 15" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="5" fill="none" strokeLinecap="round" />
      </motion.svg>
    </div>
  );
}
