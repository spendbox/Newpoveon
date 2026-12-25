"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Pove } from "@/app/check/pove";
import { Icon } from "@/components/icons";
import { CHAT_THEMES, type ChatTheme } from "./themes";

/**
 * On a phone, the keyboard covers the bottom of the page without resizing it, which would hide the
 * reply box. This follows the part of the screen that is actually visible (above the keyboard) so
 * the chat can fit exactly into it. It returns nothing while the keyboard is closed.
 */
function useKeyboardFit(enabled: boolean): { top: number; height: number } | null {
  const [fit, setFit] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!enabled || !vv) return;
    const update = () => {
      const covered = window.innerHeight - vv.height;
      // A keyboard takes a big bite; small changes are just the browser bar sliding away.
      setFit(window.innerWidth < 768 && covered > 120 ? { top: vv.offsetTop, height: vv.height } : null);
    };
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => { vv.removeEventListener("resize", update); vv.removeEventListener("scroll", update); };
  }, [enabled]);
  return fit;
}

/**
 * The chat frame: a header with Pove, the conversation on the chosen background, and the answer
 * area docked at the bottom. `fill` makes it fill the phone screen (the main check); otherwise it
 * sits inside a page at a comfortable height (family checks).
 */
export function ChatShell({ theme, onTheme, left, right, subtitle, typing, banner, scrollKey, children, composer, fill = false }: {
  theme: ChatTheme; onTheme: (id: string) => void;
  left?: ReactNode; right?: ReactNode; subtitle: string; typing?: boolean; banner?: ReactNode;
  /** Changes whenever a new message arrives, to scroll to the bottom. */
  scrollKey: string;
  children: ReactNode; composer: ReactNode; fill?: boolean;
}) {
  const reduce = useReducedMotion();
  const scroller = useRef<HTMLDivElement>(null);
  const [picker, setPicker] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const kb = useKeyboardFit(fill);
  const kbHeight = kb?.height ?? 0;

  // Inside a page (family checks), bring the whole chat into view when it opens.
  useEffect(() => {
    if (!fill) root.current?.scrollIntoView({ block: "start" });
  }, [fill]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const t = setTimeout(() => el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" }), 60);
    return () => clearTimeout(t);
  }, [scrollKey, reduce, kbHeight]);

  // When a reply box is tapped, make sure it ends up fully above the keyboard (the page case).
  const onFocus = () => {
    window.setTimeout(() => answer.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" }), 320);
  };
  const lifted: CSSProperties | undefined = kb ? { position: "fixed", top: kb.top, left: 0, right: 0, height: kb.height } : undefined;

  return (
    <div ref={root} className={`relative flex scroll-mt-3 flex-col overflow-hidden ${fill ? "h-[100dvh] md:my-6 md:h-[min(880px,calc(100dvh-48px))] md:rounded-[32px] md:shadow-[var(--shadow-lg)]" : "h-[min(760px,calc(100dvh-120px))] min-h-[520px] rounded-[28px] shadow-[var(--shadow-md)]"} mx-auto w-full max-w-[520px]`}
      style={{ background: theme.bg, color: theme.botText, ...lifted }}>
      {/* Header */}
      <div className={`relative z-10 flex items-center gap-2.5 px-3 py-2.5 backdrop-blur-md ${theme.dark ? "bg-[#0b131b]/80 text-white" : "bg-white/85 text-ink"} shadow-[0_1px_0_rgba(22,27,34,0.06)]`}>
        {left}
        <span className="relative shrink-0"><Pove size={38} /><span className="absolute right-0 bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#3FB68B]" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] leading-tight font-bold">Pove</span>
          <span className={`block truncate text-[12px] leading-tight ${typing ? "text-primary" : theme.dark ? "text-white/60" : "text-muted"}`}>{typing ? "typing…" : subtitle}</span>
        </span>
        <button type="button" onClick={() => setPicker(true)} aria-label="Change the chat background"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${theme.dark ? "hover:bg-white/10" : "hover:bg-surface-2"}`}>
          <PaintIcon />
        </button>
        {right}
      </div>
      {banner && <div className={`relative z-10 backdrop-blur-md ${theme.dark ? "bg-[#0b131b]/70 text-white" : "bg-white/70 text-ink"}`}>{banner}</div>}

      {/* Conversation */}
      <div ref={scroller} role="log" aria-live="polite" aria-relevant="additions" className="flex-1 overflow-y-auto overscroll-contain px-3 pt-4 pb-3">
        <div className="mx-auto flex max-w-[480px] flex-col gap-1.5">{children}</div>
      </div>

      {/* Answer area */}
      <div ref={answer} onFocusCapture={onFocus} className={`relative z-10 border-t px-3 pt-3 ${kb ? "pb-3" : "pb-[max(12px,env(safe-area-inset-bottom))]"} ${theme.dark ? "border-white/10 bg-[#0b131b]/90" : "border-line bg-white/92"} backdrop-blur-md`}>
        <div className="mx-auto max-w-[480px]">{composer}</div>
      </div>

      <AnimatePresence>{picker && <ThemePicker current={theme.id} onPick={(id) => { onTheme(id); }} onClose={() => setPicker(false)} />}</AnimatePresence>
    </div>
  );
}

function PaintIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H16a5 5 0 0 0 5-5c0-3.6-4-6.7-9-6.7z" />
      <circle cx="7.5" cy="11" r="1.2" fill="currentColor" /><circle cx="10.5" cy="7" r="1.2" fill="currentColor" /><circle cx="15" cy="7.5" r="1.2" fill="currentColor" />
    </svg>
  );
}

/** Pick a chat background. It's remembered on this phone. */
function ThemePicker({ current, onPick, onClose }: { current: string; onPick: (id: string) => void; onClose: () => void }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className="absolute inset-0 z-30 flex items-end bg-ink/30" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div role="dialog" aria-label="Chat background" onClick={(e) => e.stopPropagation()}
        className="w-full rounded-t-[28px] bg-white p-5 pb-[max(20px,env(safe-area-inset-bottom))] text-ink shadow-[var(--shadow-lg)]"
        initial={reduce ? false : { y: 40 }} animate={{ y: 0 }} exit={reduce ? undefined : { y: 40 }}>
        <div className="flex items-center justify-between">
          <p className="text-[15.5px] font-bold">Chat background</p>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-2"><Icon name="close" size={18} strokeWidth={2} /></button>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-3" role="radiogroup" aria-label="Backgrounds">
          {CHAT_THEMES.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={t.id === current} onClick={() => onPick(t.id)} className="flex flex-col items-center gap-1.5">
              <span className={`relative flex h-[84px] w-full flex-col justify-end gap-1 overflow-hidden rounded-[18px] p-2 ${t.id === current ? "ring-[3px] ring-ink ring-offset-2" : "ring-1 ring-line"}`} style={{ background: t.bg }}>
                <span className="h-3 w-3/4 rounded-full" style={{ background: t.bot }} />
                <span className="ml-auto h-3 w-1/2 rounded-full" style={{ background: t.me }} />
                {t.id === current && <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white"><Icon name="check" size={12} strokeWidth={3} /></span>}
              </span>
              <span className="text-[12.5px] font-semibold">{t.label}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

/** A centred label between messages, like a date in a chat (we use it for each topic). */
export function ChatDivider({ theme, children }: { theme: ChatTheme; children: ReactNode }) {
  return (
    <div className="my-2 flex justify-center">
      <span className={`rounded-full px-3 py-1 text-[12px] font-semibold ${theme.dark ? "bg-white/10 text-white/80" : "bg-white/80 text-muted shadow-[0_1px_2px_rgba(22,27,34,0.06)]"}`}>{children}</span>
    </div>
  );
}

const pop = { initial: { opacity: 0, y: 10, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { duration: 0.25, ease: [0.2, 0.8, 0.2, 1] as const } };

/** One of Pove's messages. `avatar` shows Pove beside the last message of a run. */
export function BotBubble({ theme, avatar = false, animate = false, children }: { theme: ChatTheme; avatar?: boolean; animate?: boolean; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className="flex items-end gap-2 pr-10" {...(animate && !reduce ? pop : {})}>
      <span className="w-8 shrink-0">{avatar && <Pove size={32} />}</span>
      <div className="rounded-[20px] rounded-bl-[6px] px-3.5 py-2.5 text-[14.5px] leading-snug shadow-[0_1px_2px_rgba(22,27,34,0.08)]" style={{ background: theme.bot, color: theme.botText }}>{children}</div>
    </motion.div>
  );
}

/** The person's own answer. Tap it to change the answer. */
export function MeBubble({ theme, text, onEdit, editing = false, animate = false, label }: { theme: ChatTheme; text: string; onEdit?: () => void; editing?: boolean; animate?: boolean; label?: string }) {
  const reduce = useReducedMotion();
  const inner = (
    <>
      <span className="whitespace-pre-line">{text}</span>
      <span className="mt-0.5 flex items-center justify-end gap-1 text-[11px] font-semibold opacity-75">
        {onEdit && <><Icon name="edit" size={11} strokeWidth={2.4} /> Change ·</>} Saved <Icon name="check" size={11} strokeWidth={3} />
      </span>
    </>
  );
  const cls = `max-w-[82%] rounded-[20px] rounded-br-[6px] px-3.5 py-2 text-left text-[14.5px] leading-snug font-medium shadow-[0_1px_2px_rgba(22,27,34,0.12)] ${editing ? "ring-[3px] ring-sun" : ""}`;
  return (
    <motion.div className="flex justify-end pl-12" {...(animate && !reduce ? pop : {})}>
      {onEdit ? (
        <button type="button" onClick={onEdit} aria-label={label ? `Change your answer to "${label}". Now: ${text}` : `Change this answer: ${text}`} className={`${cls} transition-transform active:scale-[0.98]`} style={{ background: theme.me, color: theme.meText }}>{inner}</button>
      ) : (
        <div className={cls} style={{ background: theme.me, color: theme.meText }}>{inner}</div>
      )}
    </motion.div>
  );
}

/** Pove is typing… */
export function Typing({ theme }: { theme: ChatTheme }) {
  const reduce = useReducedMotion();
  return (
    <div className="flex items-end gap-2" aria-label="Pove is typing">
      <span className="w-8 shrink-0"><Pove size={32} /></span>
      <div className="flex gap-1 rounded-[20px] rounded-bl-[6px] px-4 py-3.5" style={{ background: theme.bot }}>
        {[0, 1, 2].map((i) => (
          <motion.span key={i} className="h-2 w-2 rounded-full" style={{ background: theme.dark ? "#9AA8B6" : "#9aa3af" }}
            animate={reduce ? undefined : { y: [0, -4, 0], opacity: [0.5, 1, 0.5] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
        ))}
      </div>
    </div>
  );
}
