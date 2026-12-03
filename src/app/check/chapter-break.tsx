"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { site } from "@/config/site";
import { Icon, type IconName } from "@/components/icons";
import { Button } from "@/components/ui";
import { beatsAt, big, CHAPTERS, factsFor, minutesLeft, words, type ChapterKey } from "@/lib/chapters";
import type { Answers } from "@/lib/questions";
import { whatsappShareLink } from "@/lib/whatsapp";

const LOOK: Record<ChapterKey, { bg: string; hex: string; ink: string; soft: string; chip: string; icon: IconName }> = {
  you: { bg: "bg-[#FFD166]", hex: "#FFD166", ink: "text-ink", soft: "text-ink/70", chip: "bg-ink/10", icon: "user" },
  heart: { bg: "bg-[#D9452B]", hex: "#D9452B", ink: "text-white", soft: "text-white/80", chip: "bg-white/15", icon: "heart" },
  day: { bg: "bg-[#8FD3BF]", hex: "#8FD3BF", ink: "text-ink", soft: "text-ink/70", chip: "bg-ink/10", icon: "run" },
  nights: { bg: "bg-[#1D2A4D]", hex: "#1D2A4D", ink: "text-white", soft: "text-white/75", chip: "bg-white/12", icon: "moon" },
  mind: { bg: "bg-[#0E2A24]", hex: "#0E2A24", ink: "text-white", soft: "text-white/75", chip: "bg-white/12", icon: "mind" },
};

/** What we've learned in each chapter, for the "your plan is X% ready" checklist. */
const LEARNED = ["Your age and body", "Your heart and health", "Your daily routine", "Your sleep", "How you've been feeling"];

/** One line about how their own answers shape their plan. Kind, never about risk. */
function planLine(chapter: number, a: Answers): string {
  switch (CHAPTERS[chapter].key) {
    case "you": return "Your plan will be made for you, not copied from everyone else's.";
    case "heart": return "Your plan can now include steps to look after your heart and health.";
    case "day": return a.active_days === "5+" || a.active_days === "2-4" ? "We'll build on how active you already are." : "We'll start with small, easy steps you can actually keep.";
    case "nights": return a.sleep_hours === "lt6" ? "We'll help you get more rest, without slowing your hustle." : a.sleep_hours === "7-9" ? "We'll protect the good sleep you already get." : "We'll fit your plan around your sleep.";
    default: return "Next: meet your health personality, then see your results.";
  }
}

/** A ring and checklist: how close we are to understanding them and making their personal plan. */
function PlanProgress({ chapter, answers, chip, soft, tick, next }: { chapter: number; answers: Answers; chip: string; soft: string; tick: string; next: string | null }) {
  const reduce = useReducedMotion();
  const pct = Math.round(((chapter + 1) / CHAPTERS.length) * 100);
  const before = Math.round((chapter / CHAPTERS.length) * 100);
  const r = 34, c = 2 * Math.PI * r;
  return (
    <div className={`mt-8 rounded-[var(--radius-xl)] ${chip} p-5 md:mt-0 md:p-7`}>
      <div className="flex items-center gap-4">
        <span className="relative h-[84px] w-[84px] shrink-0" aria-hidden="true">
          <svg viewBox="0 0 84 84" width="84" height="84" className="-rotate-90">
            <circle cx="42" cy="42" r={r} fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="8" />
            <motion.circle cx="42" cy="42" r={r} fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeDasharray={c}
              initial={{ strokeDashoffset: c * (1 - (reduce ? pct : before) / 100) }} animate={{ strokeDashoffset: c * (1 - pct / 100) }} transition={{ duration: 1.2, delay: 0.3, ease: "easeOut" }} />
          </svg>
          <span className={`absolute inset-0 flex items-center justify-center font-display font-bold ${pct === 100 ? "text-[18px]" : "text-[22px]"}`}>{pct}%</span>
        </span>
        <span>
          <b className="block text-[17px] leading-tight md:text-[19px]">{pct === 100 ? "We know you well enough to make your plan" : `Your personal plan is ${pct}% ready`}</b>
          <span className={`mt-1 block text-[14px] leading-snug ${soft}`}>{planLine(chapter, answers)}</span>
        </span>
      </div>
      <ul className="mt-4 flex flex-col gap-2" aria-label="What we've learned so far">
        {LEARNED.map((t, i) => (
          <li key={t} className={`flex items-center gap-2.5 text-[15px] ${i <= chapter ? "font-semibold" : soft}`}>
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${i <= chapter ? "bg-current" : "border-2 border-current opacity-40"}`}>
              {i <= chapter && <span style={{ color: tick }} className="flex"><Icon name="check" size={14} strokeWidth={3} /></span>}
            </span>
            <span>{t}</span>
            {i === chapter + 1 && <span className={`ml-auto text-[12px] ${soft}`}>Next</span>}
          </li>
        ))}
      </ul>
      {next && <p className={`mt-4 text-[13px] ${soft}`}>Next: {next}</p>}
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

/**
 * The pause between chapters: a cheerful screen with fun, personal numbers (never health risks), how
 * close we are to making their personal plan, and what's next. It stays until the person taps Continue.
 */
export function ChapterBreak({ chapter, answers, questionsLeft, onContinue, onBack }: {
  chapter: number; answers: Answers; questionsLeft: number; onContinue: () => void; onBack: () => void;
}) {
  const reduce = useReducedMotion();
  const key = CHAPTERS[chapter].key;
  const look = LOOK[key];
  const final = chapter === CHAPTERS.length - 1;
  const [now] = useState(() => new Date());
  const f = factsFor(answers, now);
  const beats = useLiveBeats(answers.dob);
  const next = CHAPTERS[chapter + 1];

  let head: React.ReactNode = null, lines: React.ReactNode[] = [], share: string | null = null;
  if (key === "you") {
    head = f.days ? <>You&apos;ve been alive for <span className="whitespace-nowrap">{big(f.days)} days</span></> : <>Nice to meet you!</>;
    lines = [
      f.hours ? <>That&apos;s about {big(f.hours)} hours, and {big(f.moons ?? 0)} full moons.</> : "Let's find out how your body's doing.",
      f.birthdayIn === 0 ? "Happy birthday today!" : f.birthdayIn !== null ? `Your next birthday is in ${f.birthdayIn} ${f.birthdayIn === 1 ? "day" : "days"}.` : null,
    ];
  } else if (key === "heart") {
    head = beats ? <>Your heart has beaten about <span className="tabular block font-display text-[44px] leading-none md:text-[52px]">{big(beats)}</span> times</> : <>Your heart section is done</>;
    lines = ["It's never taken a day off. Let's look after it."];
    if (beats) share = `My heart has beaten about ${words(beats)} times so far. How many times has yours? Find out on Poveon: ${site.siteUrl}/?utm_source=heartbeats`;
  } else if (key === "day") {
    head = f.active ? <>Look at you go!</> : <>Small steps count</>;
    lines = [
      f.active ? `You move about ${f.moveHours} hours a year. That's like walking from ${f.place}!` : `Just 30 minutes, 5 days a week, adds up to about ${f.moveKm} km a year: ${f.place}!`,
      f.breaths ? `You've taken about ${words(f.breaths)} breaths so far.` : null,
    ];
  } else if (key === "nights") {
    head = f.sleepYears ? <>You&apos;ve spent about {f.sleepYears} years of your life asleep</> : <>Sleep chapter done</>;
    lines = [f.days ? `That's around ${big(f.days)} nights of dreams.` : null, "Owl or Eagle? Your personality is almost ready."];
  } else {
    head = <>That&apos;s everything!</>;
    lines = [f.days ? `You've seen about ${big(f.days)} sunrises, and today's one counts.` : "Thank you for sharing all of that.", "Ready to meet your health personality?"];
  }

  return (
    <section className={`fixed inset-0 z-50 overflow-y-auto ${look.bg} ${look.ink}`} role="dialog" aria-modal="true" aria-labelledby="chapter-done" aria-live="polite">
      {final && !reduce && <Confetti />}
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[1040px] flex-col px-6 pt-6 md:px-10 md:pt-8 md:pb-10">
        <div className="flex items-center justify-between">
          <span className={`rounded-full ${look.chip} px-3.5 py-1.5 text-[14px] font-semibold`}>Chapter {chapter + 1} of {CHAPTERS.length} done</span>
          <span className="flex gap-2" aria-hidden="true">
            {CHAPTERS.map((c, i) => <span key={c.key} className={`h-3 w-3 rounded-full bg-current ${i <= chapter ? "" : "opacity-25"}`} />)}
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-center py-10 md:grid md:grid-cols-[1.5fr_1fr] md:items-center md:gap-14 md:py-8">
          <div>
          <motion.span className={`flex h-24 w-24 items-center justify-center rounded-full md:h-28 md:w-28 ${look.chip}`}
            animate={reduce ? undefined : key === "heart" ? { scale: [1, 1.12, 1, 1.08, 1] } : { y: [0, -8, 0] }}
            transition={key === "heart" ? { duration: 0.86, repeat: Infinity } : { duration: 2.2, repeat: Infinity }}>
            <Icon name={look.icon} size={48} strokeWidth={2} />
          </motion.span>

          <h2 id="chapter-done" className={`mt-7 text-[34px] leading-[1.1] font-bold md:text-[48px] ${look.ink}`}>{head}</h2>
          <div className="mt-4 flex flex-col gap-2">
            {lines.filter(Boolean).map((l, i) => <p key={i} className={`text-[18px] leading-snug md:text-[20px] ${look.soft}`}>{l}</p>)}
          </div>
          <p className={`mt-3 text-[13px] ${look.soft}`}>Fun estimates, not measurements.</p>

          {share && (
            <a href={whatsappShareLink(share)} target="_blank" rel="noopener noreferrer" className={`mt-5 inline-flex min-h-[44px] w-fit items-center gap-2 rounded-full ${look.chip} px-5 text-[15px] font-semibold whitespace-nowrap`}>
              <Icon name="whatsapp" size={18} /> Share this
            </a>
          )}

          </div>

          <PlanProgress chapter={chapter} answers={answers} chip={look.chip} soft={look.soft} tick={look.hex} next={next ? `${next.title} · about ${minutesLeft(questionsLeft)} min` : null} />
        </div>

        <div className={`sticky bottom-0 -mx-6 flex gap-3 px-6 pt-3 pb-5 md:static md:mx-0 md:ml-auto md:w-[420px] md:px-0 md:pt-0 md:pb-0 ${look.bg}`}>
          <button type="button" onClick={onBack} className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${look.chip}`} aria-label="Back to the last question">
            <Icon name="arrowLeft" size={20} strokeWidth={2} />
          </button>
          <Button className="min-h-[56px] flex-1 text-[17px]" onClick={onContinue} iconRight="arrowRight">{final ? "Reveal my personality" : "Continue"}</Button>
        </div>
      </div>
    </section>
  );
}
