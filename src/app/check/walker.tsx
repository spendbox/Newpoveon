"use client";
import { motion, useReducedMotion } from "framer-motion";

/**
 * A simple person walking along a road: arms and legs swing, the body bobs and the road slides by.
 * Brisker for people who are already active. Stands still for reduced motion.
 */
export function Walker({ brisk }: { brisk: boolean }) {
  const reduce = useReducedMotion();
  const step = brisk ? 0.55 : 0.85;
  const swing = (deg: number, delay = 0) => (reduce ? {} : {
    animate: { rotate: [deg, -deg, deg] },
    transition: { duration: step * 2, repeat: Infinity, ease: "easeInOut" as const, delay },
  });
  const limb = { originX: "50%", originY: "0%" };

  return (
    <div className="flex flex-col items-start">
      <svg viewBox="0 0 220 170" className="h-36 w-auto md:h-40" aria-hidden="true">
        {/* Road: a line with dashes sliding past */}
        <path d="M0 150 H220" stroke="currentColor" strokeOpacity="0.35" strokeWidth="4" />
        <motion.g animate={reduce ? undefined : { x: [0, -40] }} transition={{ duration: step * 2, repeat: Infinity, ease: "linear" }}>
          {Array.from({ length: 8 }, (_, i) => <rect key={i} x={i * 40} y="160" width="20" height="4" rx="2" fill="currentColor" fillOpacity="0.35" />)}
        </motion.g>

        <motion.g animate={reduce ? undefined : { y: [0, -4, 0] }} transition={{ duration: step, repeat: Infinity, ease: "easeInOut" }}>
          {/* Back arm and leg, a little lighter */}
          <motion.g style={limb} {...swing(-28)}><path d="M110 62 V100" stroke="currentColor" strokeOpacity="0.55" strokeWidth="9" strokeLinecap="round" /></motion.g>
          <motion.g style={limb} {...swing(-30)}><path d="M110 98 V146" stroke="currentColor" strokeOpacity="0.55" strokeWidth="10" strokeLinecap="round" /></motion.g>
          {/* Body and head */}
          <path d="M110 58 V100" stroke="currentColor" strokeWidth="12" strokeLinecap="round" />
          <circle cx="112" cy="36" r="16" fill="currentColor" />
          {/* Front arm and leg */}
          <motion.g style={limb} {...swing(28)}><path d="M110 62 V100" stroke="currentColor" strokeWidth="9" strokeLinecap="round" /></motion.g>
          <motion.g style={limb} {...swing(30)}><path d="M110 98 V146" stroke="currentColor" strokeWidth="10" strokeLinecap="round" /></motion.g>
        </motion.g>
      </svg>
    </div>
  );
}
