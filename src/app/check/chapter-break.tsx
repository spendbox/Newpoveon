"use client";
import { useEffect, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { site } from "@/config/site";
import { Icon, type IconName } from "@/components/icons";
import { Button } from "@/components/ui";
import { beatsAt, big, CHAPTERS, factsFor, words, type ChapterKey } from "@/lib/chapters";
import type { Answers } from "@/lib/questions";
import { ShareRow } from "@/components/share-row";
import { factMessage, factN, factUrl, type FactKind } from "@/lib/share/facts";
import { NumbersMini } from "@/components/numbers-share";
import { AgeFace, SleepyFace } from "./age-face";
import { HeartPump } from "./heart-pump";
import { celebrate, chime, footstep, lullaby, setSoundOn, soundOn } from "@/lib/sound";
import { Walker } from "./walker";
import { BodyProgress } from "./body-progress";
import { sectionTeaser } from "@/lib/sections";

const LOOK: Record<ChapterKey, { bg: string; hex: string; ink: string; soft: string; chip: string; icon: IconName }> = {
  you: { bg: "bg-[#FFD166]", hex: "#FFD166", ink: "text-ink", soft: "text-ink/70", chip: "bg-ink/10", icon: "user" },
  heart: { bg: "bg-[#D9452B]", hex: "#D9452B", ink: "text-white", soft: "text-white/80", chip: "bg-white/15", icon: "heart" },
  day: { bg: "bg-[#8FD3BF]", hex: "#8FD3BF", ink: "text-ink", soft: "text-ink/70", chip: "bg-ink/10", icon: "run" },
  nights: { bg: "bg-[#1D2A4D]", hex: "#1D2A4D", ink: "text-white", soft: "text-white/75", chip: "bg-white/12", icon: "moon" },
  mind: { bg: "bg-[#161B22]", hex: "#161B22", ink: "text-white", soft: "text-white/75", chip: "bg-white/12", icon: "mind" },
};

/**
 * What this section has worked out, locked until the end (curiosity, never the result itself),
 * and the little body with this section's part lighting up.
 */
function SectionReward({ chapter, done, answers }: { chapter: number; done: boolean[]; answers: Answers }) {
  const reduce = useReducedMotion();
  const key = CHAPTERS[chapter].key;
  const left = done.filter((d) => !d).length;
  const doneMap = Object.fromEntries(CHAPTERS.map((c, i) => [c.key, done[i]])) as Record<ChapterKey, boolean>;
  return (
    <div className="mt-8 rounded-[28px] bg-white p-5 text-ink shadow-[0_20px_50px_rgba(22,27,34,0.18)] md:mt-0 md:p-6">
      <div className="flex items-center gap-4">
        <BodyProgress done={doneMap} glow={key} className="h-[140px] w-[52px] shrink-0" label={`${done.filter(Boolean).length} of ${CHAPTERS.length} sections done`} />
        <div>
          <p className="text-[12.5px] font-semibold tracking-[0.06em] text-muted uppercase">Ready for you</p>
          <p className="mt-1 text-[15.5px] leading-snug font-semibold">{left === 0 ? "Everything is ready." : left === 1 ? "One more section and it's all yours." : `Waiting at the end, after ${left} more sections.`}</p>
        </div>
      </div>
      <ul className="mt-4 flex flex-col gap-2">
        {sectionTeaser(key, answers).map((t, i) => (
          <motion.li key={t} className="flex items-center gap-3 rounded-[16px] bg-surface-2 px-3.5 py-3"
            initial={reduce ? false : { opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1 + i * 0.12, duration: 0.35 }}>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-white"><Icon name="lock" size={14} strokeWidth={2.4} /></span>
            <span className="min-w-0 flex-1 text-[14px] font-semibold">{t}</span>
            <span className="rounded-full bg-white px-2 py-0.5 font-display text-[14px] font-bold tracking-[0.2em] text-subtle blur-[3px] select-none" aria-hidden="true">88</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/** The heartbeat count, ticking up live at about 70 a minute. */
function useLiveBeats(dob: unknown): number | null {
  const born = typeof dob === "string" ? Date.parse(`${dob}T00:00:00Z`) : NaN;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!Number.isFinite(born)) return;
    const t = setInterval(() => setNow(Date.now()), 857);
    return () => clearInterval(t);
  }, [born]);
  return Number.isFinite(born) && now > born ? beatsAt(now - born) : null;
}

/** Falling confetti for the last chapter. Positions come from the index, so it draws the same every time. */
function Confetti() {
  const colours = ["#FFD166", "#8FD3BF", "#F0623E", "#7C6CF0", "#FFFFFF", "#3FA88A"];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <motion.span key={i} className="absolute top-0 block h-3 w-2 rounded-sm" style={{ left: `${(i * 37) % 100}%`, background: colours[i % colours.length] }}
          initial={{ y: -40, rotate: 0, opacity: 1 }} animate={{ y: 1400, rotate: (i % 2 ? 1 : -1) * 540, opacity: [1, 1, 0] }}
          transition={{ duration: 2.4 + (i % 5) * 0.35, delay: (i % 9) * 0.12, ease: "easeIn" }} />
      ))}
    </div>
  );
}

/** A number that counts up from zero when the screen opens. */
function CountUp({ to, decimals = 0, delay = 0.5 }: { to: number; decimals?: number; delay?: number }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) return;
    const c = animate(0, to, { duration: 1.4, delay, ease: [0.16, 1, 0.3, 1], onUpdate: setN });
    return () => c.stop();
  }, [to, delay, reduce]);
  return <span className="tabular">{decimals ? n.toFixed(decimals) : big(n)}</span>;
}

/** The heartbeat count: counts up from zero, then keeps ticking live. */
function HeartCount({ beats }: { beats: number }) {
  const reduce = useReducedMotion();
  const [start] = useState(beats);
  const [done, setDone] = useState(!!reduce);
  const [n, setN] = useState(reduce ? beats : 0);
  useEffect(() => {
    if (reduce) return;
    const c = animate(0, start, { duration: 1.8, delay: 0.5, ease: [0.16, 1, 0.3, 1], onUpdate: setN, onComplete: () => setDone(true) });
    return () => c.stop();
  }, [start, reduce]);
  return <span className="tabular">{big(done ? beats : n)}</span>;
}

/** Soft shapes drifting slowly in the background. */
function Drift() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <motion.span className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-current opacity-[0.06]" animate={{ x: [0, -30, 0], y: [0, 24, 0] }} transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }} />
      <motion.span className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-current opacity-[0.05]" animate={{ x: [0, 36, 0], y: [0, -20, 0] }} transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }} />
      <motion.span className="absolute top-1/3 left-1/2 h-40 w-40 rounded-full bg-current opacity-[0.04]" animate={{ x: [0, 40, -20, 0], y: [0, -30, 10, 0] }} transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }} />
    </div>
  );
}

/**
 * A soft sound for each break: a chime, footsteps in time with the walker, a quiet lullaby, a small
 * celebration at the end. (The heart's sound comes from HeartPump, in time with each beat.)
 */
function useBreakSound(key: ChapterKey, final: boolean, on: boolean, stepMs: number) {
  useEffect(() => {
    if (!on) return;
    if (final) { const t = setTimeout(celebrate, 700); return () => clearTimeout(t); }
    if (key === "you") { const t = setTimeout(chime, 600); return () => clearTimeout(t); }
    if (key === "nights") { const t = setTimeout(lullaby, 700); return () => clearTimeout(t); }
    if (key === "day") {
      let n = 0, iv: ReturnType<typeof setInterval> | undefined;
      // A few footsteps, then quiet, so it never gets annoying.
      const t = setTimeout(() => { iv = setInterval(() => { footstep(); if (++n >= 8) clearInterval(iv); }, stepMs); }, 900);
      return () => { clearTimeout(t); if (iv) clearInterval(iv); };
    }
  }, [key, final, on, stepMs]);
}

/** A small speaker button to switch the sounds on or off. */
function SoundToggle({ on, onChange, chip }: { on: boolean; onChange: (v: boolean) => void; chip: string }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className={`flex h-9 w-9 items-center justify-center rounded-full ${chip}`}
      aria-label={on ? "Turn sound off" : "Turn sound on"} aria-pressed={on}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" fillOpacity="0.2" />
        {on ? <><path d="M16.5 8.5a5 5 0 0 1 0 7" /><path d="M19 6a8.5 8.5 0 0 1 0 12" /></> : <path d="M17 9l5 6M22 9l-5 6" />}
      </svg>
    </button>
  );
}

/**
 * The pause between chapters: a cheerful screen with fun, personal numbers (never health risks), how
 * close we are to making their personal plan, and what's next. It stays until the person taps Continue.
 */
export function ChapterBreak({ chapter, answers, onContinue, onNext, onBack, name = "", done: doneIn }: {
  chapter: number; answers: Answers; onContinue: () => void; onBack: () => void; name?: string;
  /** Go straight into the next section (instead of back to the sections card). */
  onNext?: () => void;
  /** Which sections are done (sections can be answered in any order). Defaults to every one up to this. */
  done?: boolean[];
}) {
  const reduce = useReducedMotion();
  const key = CHAPTERS[chapter].key;
  const look = LOOK[key];
  const done = doneIn ?? CHAPTERS.map((_, i) => i <= chapter);
  const final = done.every(Boolean);
  const [now] = useState(() => new Date());
  const f = factsFor(answers, now);
  const beats = useLiveBeats(answers.dob);
  const next = CHAPTERS[done.findIndex((d) => !d)];
  const [leaving, setLeaving] = useState(false);
  const age = f.days ? Math.floor(f.days / 365.25) : null;
  const showFace = key === "you" && age !== null && (answers.sex === "female" || answers.sex === "male");
  const female = answers.sex === "female";
  const [sound, setSound] = useState(() => soundOn());
  const toggleSound = (v: boolean) => { setSound(v); setSoundOn(v); };
  useBreakSound(key, final, sound && !reduce, f.active ? 550 : 850);
  /** Each part rises into place, one after another. */
  const rise = (i: number, y = 24) => (reduce ? {} : { initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.2 + i * 0.12, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] as const } });

  let head: React.ReactNode = null, lines: React.ReactNode[] = [];
  let fact: { kind: FactKind; n: number } | null = null;
  if (key === "you") {
    head = f.days ? <>You&apos;ve been alive for <span className="whitespace-nowrap"><CountUp to={f.days} /> days</span></> : <>Nice to meet you!</>;
    lines = [
      f.hours ? <>That&apos;s {big(f.hours)} hours, and about {big(f.moons ?? 0)} full moons.</> : "Let's find out how your body's doing.",
      f.birthdayIn === 0 ? "Happy birthday today!" : f.birthdayIn !== null ? `Your next birthday is in ${f.birthdayIn} ${f.birthdayIn === 1 ? "day" : "days"}.` : null,
    ];
    if (f.days) fact = { kind: "days", n: f.days };
  } else if (key === "heart") {
    head = beats ? <>Your heart has beaten about <span className="block font-display text-[42.5px] leading-none md:text-[50.5px]"><HeartCount beats={beats} /></span> times</> : <>Your heart section is done</>;
    lines = ["It's never taken a day off. Let's look after it."];
    if (beats) fact = { kind: "beats", n: factN("beats", beats) };
  } else if (key === "day") {
    head = f.active ? <>Look at you go!</> : <>Small steps count</>;
    lines = [
      f.active ? `You move about ${f.moveHours} hours a year. That's like walking from ${f.place}!` : `Just 30 minutes, 5 days a week, adds up to about ${f.moveKm} km a year: ${f.place}!`,
      f.breaths ? `You've taken about ${words(f.breaths)} breaths so far.` : null,
    ];
    if (f.breaths) fact = { kind: "breaths", n: factN("breaths", f.breaths) };
  } else if (key === "nights") {
    head = f.sleepYears ? <>You&apos;ve spent about <CountUp to={f.sleepYears} decimals={1} /> years of your life asleep</> : <>Sleep chapter done</>;
    lines = [f.days ? `That's ${big(f.days)} nights of dreams.` : null];
    if (f.sleepYears) fact = { kind: "sleep", n: factN("sleep", f.sleepYears) };
  } else if (!final) {
    head = <>Thank you for sharing how you&apos;ve been feeling</>;
    lines = ["It takes courage. Your plan will look after your mind as well as your body."];
  }
  if (final) {
    fact = null;
    head = <>That&apos;s everything!</>;
    lines = [f.days ? `You've seen ${big(f.days)} sunrises, and today's one counts.` : "Thank you for sharing all of that.", "Here's your body in numbers, free to share. Your results are ready on the next screen."];
  }

  return (
    <motion.section className={`fixed inset-0 z-50 overflow-y-auto ${look.bg} ${look.ink}`} role="dialog" aria-modal="true" aria-labelledby="chapter-done" aria-live="polite"
      initial={reduce ? false : { clipPath: "circle(0% at 50% 100%)" }} animate={{ clipPath: "circle(150% at 50% 100%)" }} transition={{ duration: 0.7, ease: [0.65, 0, 0.35, 1] }}>
      {!reduce && <Drift />}
      {final && !reduce && <Confetti />}
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[1040px] flex-col px-6 pt-6 md:px-10 md:pt-8 md:pb-10">
        <motion.div className="flex items-center justify-between" {...rise(0, -12)}>
          <span className={`rounded-full ${look.chip} px-3.5 py-1.5 text-[13px] font-semibold`}>{done.filter(Boolean).length} of {CHAPTERS.length} sections done</span>
          <span className="flex items-center gap-3">
          <SoundToggle on={sound} onChange={toggleSound} chip={look.chip} />
          <span className="flex gap-2" aria-hidden="true">
            {CHAPTERS.map((c, i) => (
              <motion.span key={c.key} className={`h-3 w-3 rounded-full bg-current ${done[i] ? "" : "opacity-25"}`}
                initial={reduce || i !== chapter ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 12, delay: 0.6 }} />
            ))}
          </span>
          </span>
        </motion.div>

        <div className="flex flex-1 flex-col justify-center py-10 md:grid md:grid-cols-[1.5fr_1fr] md:items-center md:gap-14 md:py-8">
          <div>
          {showFace ? (
            <motion.div initial={reduce ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.25 }}>
              <AgeFace age={age!} female={answers.sex === "female"} />
            </motion.div>
          ) : key === "heart" ? (
            <motion.div initial={reduce ? false : { opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 240, damping: 14, delay: 0.25 }}>
              <HeartPump sound={sound} color="#FFFFFF" />
            </motion.div>
          ) : key === "nights" ? (
            <motion.div initial={reduce ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}>
              <SleepyFace age={age} female={female} />
            </motion.div>
          ) : key === "day" ? (
            <motion.div initial={reduce ? false : { opacity: 0, x: -60 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}>
              <Walker brisk={f.active} />
            </motion.div>
          ) : (
          <motion.span className="block w-fit" initial={reduce ? false : { scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.25 }}>
            <motion.span className={`flex h-24 w-24 items-center justify-center rounded-full md:h-28 md:w-28 ${look.chip}`}
              animate={reduce ? undefined : { y: [0, -8, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, delay: 1 }}>
              <Icon name={look.icon} size={48} strokeWidth={2} />
            </motion.span>
          </motion.span>
          )}

          <motion.h2 id="chapter-done" className={`mt-7 text-[32.5px] leading-[1.1] font-bold md:text-[46.5px] ${look.ink}`} {...rise(1)}>{head}</motion.h2>
          <div className="mt-4 flex flex-col gap-2">
            {lines.filter(Boolean).map((l, i) => <motion.p key={i} className={`text-[16.5px] leading-snug md:text-[18.5px] ${look.soft}`} {...rise(2 + i)}>{l}</motion.p>)}
          </div>

          {fact && !final && (
            <motion.div {...rise(4)} className="mt-6">
              <ShareRow text={factMessage(fact.kind, fact.n)} url={factUrl(site.siteUrl, fact.kind, fact.n)} dark={look.ink === "text-white"} label="Share this" />
            </motion.div>
          )}

          </div>

          <motion.div initial={reduce ? false : { opacity: 0, x: 40, scale: 0.96 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ duration: 0.6, delay: 0.75, ease: [0.2, 0.8, 0.2, 1] }}>
          {final ? (
            <div className={`mt-8 flex flex-col items-center rounded-[var(--radius-xl)] ${look.chip} p-5 text-center md:mt-0 md:p-7`}>
              <p className="text-[12.5px] font-semibold tracking-[0.08em] uppercase opacity-80">Your body in numbers</p>
              <motion.div className="mt-3 w-full" initial={reduce ? false : { opacity: 0, scale: 0.6, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 140, damping: 13, delay: 1 }}>
                <NumbersMini answers={answers} name={name} />
              </motion.div>
              <p className={`mt-3 text-[13px] ${look.soft}`}>Post it to your Status. It never shows your age or health.</p>
            </div>
          ) : (
          <SectionReward chapter={chapter} done={done} answers={answers} />
          )}
          </motion.div>
        </div>

        <motion.div {...rise(5, 20)} className={`sticky bottom-0 -mx-6 px-6 pt-3 pb-4 md:static md:mx-0 md:ml-auto md:w-[420px] md:px-0 md:pt-0 md:pb-0 ${look.bg}`}>
          <div className="flex gap-3">
            <button type="button" onClick={onBack} className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${look.chip}`} aria-label="Back to the last question">
              <Icon name="arrowLeft" size={20} strokeWidth={2} />
            </button>
            {final ? (
              // The big moment: a bright, glowing button that can't be missed on the dark screen.
              <motion.button type="button" disabled={leaving} onClick={() => { setLeaving(true); onContinue(); }}
                animate={reduce || leaving ? undefined : { scale: [1, 1.035, 1], boxShadow: ["0 0 0 0 rgba(255,209,102,.55)", "0 0 0 14px rgba(255,209,102,0)", "0 0 0 0 rgba(255,209,102,0)"] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut", delay: 1.4 }}
                className="flex min-h-[64px] flex-1 items-center justify-center gap-2.5 rounded-full bg-[#FFD166] px-6 text-[17.5px] font-bold text-ink transition-colors hover:bg-[#ffc94a] disabled:opacity-70">
                {leaving ? "Opening…" : "See my results"}<Icon name="arrowRight" size={22} strokeWidth={2.6} />
              </motion.button>
            ) : (
            <Button className="min-h-[56px] flex-1 text-[15.5px]" disabled={leaving} iconRight="arrowRight"
              onClick={() => { if (next && onNext) onNext(); else onContinue(); }}>
              {next && onNext ? `Next: ${next.title}` : "Back to my sections"}
            </Button>
            )}
          </div>
          {!final && next && onNext && (
            <button type="button" onClick={onContinue} className={`mx-auto mt-1.5 flex min-h-[40px] items-center gap-1.5 px-4 text-[14px] font-semibold underline-offset-4 hover:underline ${look.soft}`}>
              <Icon name="clock" size={16} strokeWidth={2} /> Later: back to my sections
            </button>
          )}
        </motion.div>
      </div>
    </motion.section>
  );
}
