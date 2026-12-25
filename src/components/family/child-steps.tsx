"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "@/lib/router";
import { Icon } from "@/components/icons";
import { Notice } from "@/components/ui";
import { TOOLS, type EntryKind, type EntryMode, type Member } from "@/lib/family/members";
import { Paywall, type PendingAnswers, type Wall } from "./pay-box";
import { elderKnown } from "@/lib/family/elder";
import { ElderForm, GrowthForm, HabitsForm, MilestoneForm, PscForm, VaccineForm, type Submit } from "./tools";
import { AdultRunner } from "./adult-runner";

export type ChildEntry = { kind: EntryKind; mode: EntryMode; data: unknown };

/** Sections a parent may not have to hand (no recent weighing, no card nearby). */
const SKIPPABLE: EntryKind[] = ["growth", "vaccines"];

/**
 * A full check: every section that fits their age (a child's, or a parent's 60+), one after another, with the steps shown
 * at the top so nothing is missed. Answers are only handed over at the very end, all together.
 */
export function ChildSteps({ member, kinds, months, today, given = [], finishLabel, onFinish }: {
  member: Member; kinds: EntryKind[]; months: number; today: string; given?: string[];
  finishLabel: string;
  /** Returns an error, or null. */
  onFinish: (entries: ChildEntry[]) => Promise<string | null>;
}) {
  const [i, setI] = useState(0);
  const [reached, setReached] = useState(0);
  const [answers, setAnswers] = useState<Partial<Record<EntryKind, ChildEntry | "skipped">>>({});
  const [error, setError] = useState<string | null>(null);
  const k = kinds[i];
  const bar = useRef<HTMLOListElement>(null);
  // Keep the current step visible in the row of steps.
  useEffect(() => {
    const el = bar.current?.querySelector<HTMLElement>('[aria-current="step"]');
    if (el && bar.current) bar.current.scrollTo({ left: el.offsetLeft - 16, behavior: "smooth" });
  }, [i]);
  const last = i === kinds.length - 1;

  function go(n: number) {
    setI(n);
    setReached((r) => Math.max(r, n));
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function next(value: ChildEntry | "skipped") {
    const all = { ...answers, [k]: value };
    setAnswers(all);
    if (!last) {
      go(i + 1);
      return null;
    }
    const entries = kinds.flatMap((x) => { const v = all[x]; return v && v !== "skipped" ? [v] : []; });
    if (!entries.length) return "Please fill in at least one section.";
    const e = await onFinish(entries);
    setError(e);
    return e;
  }
  const submitFor = (kind: EntryKind): Submit => async (data, mode) => (kind === k ? next({ kind, mode, data }) : null);
  const label = last ? finishLabel : `Next: ${TOOLS[kinds[i + 1]].title}`;

  return (
    <div className="w-full min-w-0">
      <nav aria-label="Steps" className="min-w-0 sticky top-0 z-20 -mx-5 mb-5 bg-ground/95 px-5 pt-3 pb-3 backdrop-blur md:static md:mx-0 md:rounded-[24px] md:border md:border-white md:bg-surface/80 md:px-4 md:shadow-[var(--shadow-sm)]">
        <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
          <div className="h-full rounded-full bg-ink transition-all duration-500" style={{ width: `${((i + (answers[k] ? 1 : 0)) / kinds.length) * 100}%` }} />
        </div>
        <ol ref={bar} className="relative mt-3 flex max-w-full gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]">
          {kinds.map((x, n) => {
            const state = n === i ? "now" : answers[x] ? "done" : "todo";
            const can = n <= reached;
            return (
              <li key={x} className="shrink-0">
                <button type="button" disabled={!can} onClick={() => go(n)} aria-current={n === i ? "step" : undefined}
                  className={`flex min-h-[40px] items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-1.5 text-sm font-semibold whitespace-nowrap transition ${state === "now" ? "border-ink bg-ink text-white" : state === "done" ? "border-white bg-primary-soft text-ink" : "border-line bg-surface text-subtle"} ${can && n !== i ? "hover:border-line-strong" : ""}`}>
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full ${state === "now" ? "bg-white/15 text-white" : state === "done" ? "bg-ink text-white" : "bg-surface-2"}`}>
                    {state === "done" ? <Icon name="check" size={14} strokeWidth={3} /> : <Icon name={TOOLS[x].icon} size={15} strokeWidth={2.2} />}
                  </span>
                  {TOOLS[x].title}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <p className="text-[12.5px] font-semibold tracking-[0.06em] text-muted uppercase">{member.name}</p>
      <h2 className="mt-1 text-2xl font-bold">{TOOLS[k].title}</h2>
      <p className="mt-1 mb-5 text-[14px] text-muted">{TOOLS[k].blurb}</p>

      {/* Every section stays mounted, so going back keeps what was filled in. */}
      {kinds.map((x, n) => (
        <div key={x} hidden={x !== k}>
          {/* Mounted once reached, so it can start from what earlier steps already asked. */}
          {n <= reached && x === "elder" && <ElderForm member={member} submit={submitFor(x)} saveLabel={label} known={answers.adult && answers.adult !== "skipped" ? elderKnown(answers.adult) : {}} />}
          {x === "adult" && <AdultStep member={member} submit={submitFor(x)} label={label} />}
          {x === "growth" && <GrowthForm member={member} today={today} submit={submitFor(x)} saveLabel={label} />}
          {x === "vaccines" && <VaccineForm member={member} today={today} given={given} submit={submitFor(x)} saveLabel={label} />}
          {x === "milestones" && <MilestoneForm member={member} months={months} submit={submitFor(x)} saveLabel={label} />}
          {x === "psc" && <PscForm member={member} submit={submitFor(x)} saveLabel={label} />}
          {x === "habits" && <HabitsForm member={member} months={months} submit={submitFor(x)} saveLabel={label} />}
        </div>
      ))}
      {error && <div className="mt-3"><Notice tone="warn">{error}</Notice></div>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        {i > 0 ? (
          <button type="button" onClick={() => go(i - 1)} className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> {TOOLS[kinds[i - 1]].title}</button>
        ) : <span />}
        {SKIPPABLE.includes(k) && (
          <button type="button" onClick={() => next("skipped")} className="min-h-[44px] text-sm font-semibold whitespace-nowrap text-muted underline-offset-4 hover:text-ink hover:underline">
            {k === "growth" ? "No measurement to hand? Skip" : "Card not nearby? Skip"}
          </button>
        )}
      </div>
    </div>
  );
}

/** The dashboard version: saves every section, or shows one pay screen for all of them. */
export function FullCheck({ member, kinds, months, today, given }: { member: Member; kinds: EntryKind[]; months: number; today: string; given: string[] }) {
  const router = useRouter();
  const [wall, setWall] = useState<Wall | null>(null);
  if (wall) return <Paywall memberId={member.id} name={member.name} wall={wall} onBack={() => setWall(null)} />;
  async function finish(entries: ChildEntry[]): Promise<string | null> {
    for (const [n, e] of entries.entries()) {
      const r = await fetch("/api/family/entry", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ memberId: member.id, ...e }) }).catch(() => null);
      const j = await r?.json().catch(() => null);
      if (r?.status === 402 && j?.paywall && n === 0) {
        setWall({ price: j.price, renew: !!j.renew, entries: entries as PendingAnswers[] });
        window.scrollTo({ top: 0 });
        return null;
      }
      if (!r?.ok) return j?.error ?? "Couldn't save. Please check your connection and try again.";
    }
    router.push(`/account/family/${member.id}?saved=all`);
    router.refresh();
    return null;
  }
  return <ChildSteps member={member} kinds={kinds} months={months} today={today} given={given} finishLabel="Finish and see results" onFinish={finish} />;
}

/** The health check as one step: choose who answers, then the questions, screen by screen. */
function AdultStep({ member, submit, label }: { member: Member; submit: Submit; label: string }) {
  const [mode, setMode] = useState<EntryMode | null>(null);
  const n = member.name;
  if (!mode) {
    const options = [
      ["together", `Do it with ${n}`, `Sit together and go through it on this phone. ${n} answers the questions about feelings.`],
      ["proxy", `Answer for ${n}`, `You answer what you know. Questions about feelings are left out, since only ${n} can answer those.`],
    ] as const;
    return (
      <div className="grid gap-3">
        <p className="text-sm font-semibold">Who is answering?</p>
        {options.map(([m, t, d]) => (
          <button key={m} type="button" onClick={() => setMode(m)} className="flex items-center gap-4 rounded-[22px] border border-line bg-surface p-4 text-left transition hover:border-line-strong hover:shadow-[var(--shadow-sm)] active:scale-[.99]">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink"><Icon name={m === "together" ? "family" : "user"} size={22} strokeWidth={2} /></span>
            <span className="min-w-0 flex-1"><span className="block text-[15.5px] font-semibold">{t}</span><span className="mt-0.5 block text-[14px] leading-snug text-muted">{d}</span></span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-white"><Icon name="arrowRight" size={16} strokeWidth={2.4} /></span>
          </button>
        ))}
      </div>
    );
  }
  return <AdultRunner member={member} mode={mode} submitLabel={label} submit={async (a) => { const e = await submit(a, mode); return e ? { error: e } : {}; }} />;
}

