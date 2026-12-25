"use client";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { Button } from "@/components/ui";
import { HELP } from "@/lib/help";
import { CHAPTERS, type ChapterKey } from "@/lib/chapters";
import { nextSection, sectionTeaser, type SectionState } from "@/lib/sections";
import type { Answers } from "@/lib/questions";
import { BodyProgress } from "./body-progress";
import { Guide } from "./guide";

const ICON: Record<ChapterKey, IconName> = { you: "user", heart: "heart", day: "run", nights: "moon", mind: "mind" };
const ABOUT: Record<ChapterKey, string> = {
  you: "Your age, height and weight",
  heart: "Heart, blood sugar, kidneys and check-ups",
  day: "How active you are, and drinking",
  nights: "Your sleep and snoring",
  mind: "Your mood, worry and wellbeing",
};

/**
 * The check in sections: a card for each one, showing what's done and what's left.
 * People answer one section, then come back for the rest whenever they like.
 */
export function SectionHub({ states, answers, name, shell, onOpen, onResults, onClose }: {
  states: SectionState[]; answers: Answers; name?: string; shell: string;
  onOpen: (key: ChapterKey) => void; onResults: () => void; onClose: () => void;
}) {
  const doneCount = states.filter((s) => s.done).length;
  const allDone = doneCount === states.length;
  const next = nextSection(states);
  const lines = allDone
    ? [`All done${name ? `, ${name}` : ""}! 🎉`, "Your results are ready. You can still change any section first."]
    : doneCount === 0
      ? [`${name ? `Hi ${name}! ` : ""}Your check is in ${states.length} short sections.`, "Answer one now and the rest whenever you like. Everything is saved on this phone."]
      : [`Nice work${name ? `, ${name}` : ""}! ${doneCount} of ${states.length} sections done.`, "Answer another now, or come back later. We'll keep your place."];

  return (
    <div className={shell}>
      <div className="flex h-11 items-center justify-between">
        <button type="button" onClick={onClose} aria-label="Back to start" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface hover:bg-surface-2">
          <Icon name="close" size={18} strokeWidth={2} />
        </button>
        <span className="text-[12.5px] font-semibold tracking-[0.06em] text-muted uppercase">Your check</span>
        <Link href="/doctor" aria-label={HELP.label} className="flex h-11 items-center gap-1.5 rounded-full border border-line bg-surface pr-3.5 pl-1.5 text-[12.5px] font-medium hover:bg-surface-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white"><Icon name={HELP.icon} size={16} strokeWidth={2} /></span>{HELP.short}
        </Link>
      </div>

      <div className="mt-6"><Guide key={doneCount} lines={lines} /></div>

      <div className="mt-6 flex items-center gap-4 rounded-[24px] border border-white bg-surface/80 p-4 shadow-[var(--shadow-sm)]">
        <BodyProgress done={Object.fromEntries(states.map((x) => [x.key, x.done])) as Record<ChapterKey, boolean>} current={allDone ? null : next?.key ?? null}
          className="h-[150px] w-[56px] shrink-0" label={`${doneCount} of ${states.length} sections done`} />
        <div>
          <p className="text-[15.5px] leading-snug font-semibold">{allDone ? "Your body is all filled in" : `${doneCount} of ${states.length} sections done`}</p>
          <p className="mt-1 text-[13px] leading-snug text-muted">{allDone ? "Every result is ready to see." : "Each section lights up a part. Fill them all to see your results."}</p>
        </div>
      </div>

      <SectionList className="mt-5" states={states} answers={answers} onOpen={onOpen} />

      <div className="mt-6">
        {allDone ? (
          <Button className="w-full" iconRight="arrowRight" onClick={onResults}>See my results</Button>
        ) : next && (
          <Button className="w-full" iconRight="arrowRight" onClick={() => onOpen(next.key)}>
            {next.started ? "Carry on" : doneCount === 0 ? "Start" : "Next"}: {CHAPTERS[next.index].title}
          </Button>
        )}
        {!allDone && <p className="mt-3 text-center text-[12.5px] leading-snug text-muted">Your results open once all {states.length} sections are done. No rush: come back any time.</p>}
      </div>
      <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-subtle"><Icon name="shield" size={14} strokeWidth={2} /> Saved privately on this phone as you go</p>
    </div>
  );
}

/** The list of sections with what's done, what's next and what's left. Shared with the family checks. */
export function SectionList({ states, answers, onOpen, lockAfterYou = true, about, className = "" }: {
  states: SectionState[]; answers: Answers; onOpen: (key: ChapterKey) => void;
  /** Lock the other sections until About you is done (the main check needs age and sex first). */
  lockAfterYou?: boolean;
  /** A different line for a section that hasn't started (for example, about someone else). */
  about?: (key: ChapterKey) => string | undefined;
  className?: string;
}) {
  const next = nextSection(states);
  const youDone = states.find((x) => x.key === "you")?.done ?? true;
  return (
    <ul className={`flex flex-col gap-2.5 ${className}`}>
      {states.map((s) => {
        const locked = lockAfterYou && s.key !== "you" && !youDone;
        const isNext = next?.key === s.key;
        return (
          <li key={s.key}>
            <button type="button" disabled={locked} onClick={() => onOpen(s.key)}
              className={`flex w-full items-center gap-3.5 rounded-[22px] border p-3.5 text-left transition active:scale-[.99] disabled:cursor-not-allowed ${
                isNext ? "border-ink/25 bg-surface shadow-[var(--shadow-md)]" : s.done ? "border-white bg-primary-soft" : "border-line bg-surface hover:border-line-strong"} ${locked ? "opacity-55" : ""}`}>
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${s.done ? "bg-ink text-white" : "bg-surface-2 text-ink"}`}>
                <Icon name={s.done ? "check" : locked ? "lock" : ICON[s.key]} size={20} strokeWidth={s.done ? 3 : 2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] leading-snug font-semibold">{s.title}</span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-muted">
                  {s.done ? `${sectionTeaser(s.key, answers)[0]} is ready · tap to change answers`
                    : locked ? "Opens after About you"
                    : s.started ? `${s.answered} of ${s.total} answered · about ${s.minutes} min left`
                    : `${about?.(s.key) ?? ABOUT[s.key]} · about ${s.minutes} min`}
                </span>
              </span>
              {s.done ? (
                <span className="shrink-0 rounded-full bg-surface px-2.5 py-1 text-[12px] font-semibold text-ink">Done</span>
              ) : !locked && (
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${isNext ? "bg-ink text-white" : "border border-line-strong text-ink"}`}>
                  <Icon name="arrowRight" size={16} strokeWidth={2.4} />
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
