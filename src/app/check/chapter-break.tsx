"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { site } from "@/config/site";
import { Icon, type IconName } from "@/components/icons";
import { Button } from "@/components/ui";
import { beatsAt, big, CHAPTERS, factsFor, minutesLeft, words, type ChapterKey } from "@/lib/chapters";
import { cardImage, personalityFor } from "@/lib/personality";
import type { Answers } from "@/lib/questions";
import { whatsappShareLink } from "@/lib/whatsapp";

const LOOK: Record<ChapterKey, { bg: string; ink: string; soft: string; chip: string; icon: IconName }> = {
  you: { bg: "bg-[#FFD166]", ink: "text-ink", soft: "text-ink/70", chip: "bg-ink/10", icon: "user" },
  heart: { bg: "bg-[#D9452B]", ink: "text-white", soft: "text-white/80", chip: "bg-white/15", icon: "heart" },
  day: { bg: "bg-[#8FD3BF]", ink: "text-ink", soft: "text-ink/70", chip: "bg-ink/10", icon: "run" },
  nights: { bg: "bg-[#1D2A4D]", ink: "text-white", soft: "text-white/75", chip: "bg-white/12", icon: "moon" },
  mind: { bg: "bg-[#0E2A24]", ink: "text-white", soft: "text-white/75", chip: "bg-white/12", icon: "mind" },
};
const BLUR = [22, 16, 10, 5, 0];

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
          initial={{ y: -40, rotate: 0, opacity: 1 }} animate={{ y: 900, rotate: (i % 2 ? 1 : -1) * 540, opacity: [1, 1, 0] }}
          transition={{ duration: 2.4 + (i % 5) * 0.35, delay: (i % 9) * 0.12, ease: "easeIn" }} />
      ))}
    </div>
  );
}

/**
 * The pause between chapters: a cheerful screen with fun, personal numbers (never health risks), a
 * glimpse of the personality taking shape, and what's next. Tap to continue; it also moves on by
 * itself after a few seconds, except at the end.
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
  const persona = personalityFor(answers);
  const next = CHAPTERS[chapter + 1];
  const auto = !final;

  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(onContinue, 9000);
    return () => clearTimeout(t);
  }, [auto, onContinue]);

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
    <section className={`relative overflow-hidden rounded-[var(--radius-xl)] ${look.bg} ${look.ink} p-6 md:p-8`} aria-labelledby="chapter-done" aria-live="polite">
      {final && !reduce && <Confetti />}
      <div className="relative flex items-center justify-between">
        <span className={`rounded-full ${look.chip} px-3 py-1 text-[13px] font-semibold`}>Chapter {chapter + 1} of {CHAPTERS.length} done</span>
        <span className="flex gap-1.5" aria-hidden="true">
          {CHAPTERS.map((c, i) => <span key={c.key} className={`h-2.5 w-2.5 rounded-full ${i <= chapter ? "bg-current" : "bg-current opacity-25"}`} />)}
        </span>
      </div>

      <motion.span className={`relative mt-6 flex h-20 w-20 items-center justify-center rounded-full ${look.chip}`}
        animate={reduce ? undefined : key === "heart" ? { scale: [1, 1.12, 1, 1.08, 1] } : { y: [0, -6, 0] }}
        transition={key === "heart" ? { duration: 0.86, repeat: Infinity } : { duration: 2.2, repeat: Infinity }}>
        <Icon name={look.icon} size={40} strokeWidth={2} />
      </motion.span>

      <h2 id="chapter-done" className={`relative mt-5 text-[30px] leading-[1.12] font-bold md:text-[34px] ${look.ink}`}>{head}</h2>
      <div className="relative mt-3 flex flex-col gap-1.5">
        {lines.filter(Boolean).map((l, i) => <p key={i} className={`text-[16px] leading-snug ${look.soft}`}>{l}</p>)}
      </div>
      <p className={`relative mt-2 text-[12px] ${look.soft}`}>Fun estimates, not measurements.</p>

      {share && (
        <a href={whatsappShareLink(share)} target="_blank" rel="noopener noreferrer" className={`relative mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-full ${look.chip} px-4 text-[14px] font-semibold whitespace-nowrap`}>
          <Icon name="whatsapp" size={16} /> Share this
        </a>
      )}

      {!final && (
        <div className={`relative mt-6 flex items-center gap-4 rounded-[var(--radius-lg)] ${look.chip} p-3`}>
          <span className="relative h-[86px] w-[48px] shrink-0 overflow-hidden rounded-lg">
            <Image src={cardImage(persona, true)} alt="" width={540} height={960} className="h-full w-full object-cover" style={{ filter: `blur(${BLUR[chapter]}px)` }} />
            <span className="absolute inset-0 flex items-center justify-center font-display text-2xl font-bold text-white drop-shadow">?</span>
          </span>
          <span className="text-[14px] leading-snug">
            <b className="block">Your health personality is taking shape…</b>
            <span className={look.soft}>Next: {next.title} · about {minutesLeft(questionsLeft)} min</span>
          </span>
        </div>
      )}

      <div className="relative mt-6 flex gap-3">
        <button type="button" onClick={onBack} className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${look.chip}`} aria-label="Back to the last question">
          <Icon name="arrowLeft" size={18} strokeWidth={2} />
        </button>
        <Button className="flex-1" onClick={onContinue} iconRight="arrowRight">{final ? "Reveal my personality" : "Continue"}</Button>
      </div>
      {auto && !reduce && (
        <span className="relative mt-3 block h-1 overflow-hidden rounded-full bg-current/15" aria-hidden="true">
          <motion.span className="block h-full bg-current/60" initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: 9, ease: "linear" }} />
        </span>
      )}
    </section>
  );
}
