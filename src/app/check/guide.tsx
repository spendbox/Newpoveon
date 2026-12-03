"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { GUIDE_NAME } from "@/lib/chat";

/** Pove, the guide: a simple friendly face in Poveon green. */
export function GuideAvatar({ size = 36 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" className="shrink-0">
      <circle cx="20" cy="20" r="20" fill="#136F58" />
      <circle cx="14.5" cy="17" r="2.4" fill="#FFFFFF" /><circle cx="25.5" cy="17" r="2.4" fill="#FFFFFF" />
      <path d="M13 24 Q20 30.5 27 24" fill="none" stroke="#FFD166" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The guide's chat bubbles. A short "typing…" moment, then each line appears, like a message.
 * The first line (a reply to the last answer) is tinted; the next one leads into the question.
 */
export function Guide({ lines, replyFirst = false }: { lines: string[]; replyFirst?: boolean }) {
  const reduce = useReducedMotion();
  const [typing, setTyping] = useState(!reduce && lines.length > 0);
  useEffect(() => {
    if (!typing) return;
    const t = setTimeout(() => setTyping(false), 450);
    return () => clearTimeout(t);
  }, [typing]);
  if (!lines.length) return null;

  return (
    <div className="flex items-end gap-2.5" aria-live="polite">
      <GuideAvatar />
      <div className="flex min-w-0 flex-col items-start gap-1.5">
        <span className="sr-only">{GUIDE_NAME} says:</span>
        <AnimatePresence mode="wait" initial={false}>
          {typing ? (
            <motion.span key="typing" className="flex gap-1 rounded-[18px] rounded-bl-[6px] bg-surface-2 px-4 py-3" exit={{ opacity: 0 }} transition={{ duration: 0.1 }} aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <motion.span key={i} className="h-2 w-2 rounded-full bg-subtle" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.12 }} />
              ))}
            </motion.span>
          ) : (
            <motion.div key="lines" className="flex flex-col items-start gap-1.5">
              {lines.map((l, i) => (
                <motion.p key={l} className={`rounded-[18px] px-4 py-2.5 text-[15px] leading-snug ${i === lines.length - 1 ? "rounded-bl-[6px]" : ""} ${replyFirst && i === 0 ? "bg-primary-soft text-ink" : "bg-surface-2 text-ink"}`}
                  initial={reduce ? false : { opacity: 0, y: 8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.25, delay: reduce ? 0 : i * 0.35, ease: [0.2, 0.8, 0.2, 1] }}>
                  {l}
                </motion.p>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
