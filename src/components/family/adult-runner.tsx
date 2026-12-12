"use client";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Button, Notice, ResultCard } from "@/components/ui";
import { Icon } from "@/components/icons";
import { SupportScreen } from "@/components/support-screen";
import { Editor } from "@/app/account/edit/edit-answers";
import { BodyProgress } from "@/app/check/body-progress";
import { SectionList } from "@/app/check/section-hub";
import { adultQuestions, withProfile } from "@/lib/family/adult";
import type { EntryMode, Member } from "@/lib/family/members";
import { chapterOf, CHAPTERS, minutesLeft, type ChapterKey } from "@/lib/chapters";
import { nextSection, sectionTeaser, type SectionState } from "@/lib/sections";
import { pruneAnswers, type Answers, type AnswerValue, type Question } from "@/lib/questions";
import type { Results } from "@/lib/scoring/results";

const INTRO: Record<EntryMode, (name: string) => string> = {
  together: (n) => `Sit with ${n} and read each question out. Let ${n} choose the answer. Questions about feelings are best answered in ${n}'s own words.`,
  proxy: (n) => `Answer as ${n} would. Where a question says "you", it means ${n}. Guess if you're not sure. Questions about feelings are left out: only ${n} can answer those.`,
  link: () => "Answer for yourself, one section at a time.",
};

/** Lines for sections that haven't started, about the person being checked. */
const ABOUT_THEM: Record<ChapterKey, string> = {
  you: "Height, weight and waist",
  heart: "Heart, blood sugar, kidneys and check-ups",
  day: "How active they are, and drinking",
  nights: "Sleep and snoring",
  mind: "Mood, worry and wellbeing",
};

/** Feelings answers are never kept, not even on this phone. */
const FEELINGS = /^(who|phq|gad)\d$/;
const draftKey = (m: Pick<Member, "name" | "dob">, mode: EntryMode) => `poveon.member-draft.v1:${m.name}|${m.dob}|${mode}`;

type View = { kind: "hub" } | { kind: "section"; key: ChapterKey; step: number } | { kind: "done"; key: ChapterKey };

/**
 * The adult check for a family member, in sections like the main check: a card shows what's done
 * and what's left, each section is answered on its own, and the answers (apart from feelings) stay
 * on this phone until the results are saved, so it can be finished later. Same validated questions
 * as the main check; date of birth and sex come from their profile.
 */
export function AdultRunner({ member, mode, submit, submitLabel = "See results", done }: {
  member: Pick<Member, "name" | "dob" | "sex">;
  mode: EntryMode;
  submit: (answers: Answers) => Promise<{ result?: Results; error?: string }>;
  submitLabel?: string;
  done?: { label: string; onClick: () => void };
}) {
  const reduce = useReducedMotion();
  const [answers, setAnswers] = useState<Answers>(() => withProfile({}, member));
  const [view, setView] = useState<View>({ kind: "hub" });
  const [support, setSupport] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Results | null>(null);
  const name = mode === "link" ? "you" : member.name;
  const key = draftKey(member, mode);

  // Pick up where they left off (browser storage is only there after the first render).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setAnswers(pruneAnswers(withProfile(JSON.parse(raw) as Answers, member)));
    } catch { /* nothing saved, or private mode */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const questions = useMemo(() => adultQuestions(answers, mode), [answers, mode]);
  const isAnswered = (q: Question) => { const v = answers[q.id]; return v !== undefined && !(Array.isArray(v) && v.length === 0); };

  /** The sections this person has questions in, each split into one screen per topic. */
  const sections = useMemo(() => CHAPTERS.map((c, index) => {
    const qs = questions.filter((q) => chapterOf(q.topic) === index);
    const screens: { topic: string; qs: Question[] }[] = [];
    for (const q of qs) {
      const last = screens[screens.length - 1];
      if (last?.topic === q.topic) last.qs.push(q);
      else screens.push({ topic: q.topic, qs: [q] });
    }
    return { key: c.key, title: c.title, index, qs, screens };
  }).filter((s) => s.qs.length > 0), [questions]);

  const states: SectionState[] = sections.map((s) => {
    const n = s.qs.filter(isAnswered).length;
    return { key: s.key, title: s.title, index: s.index, total: s.qs.length, answered: n, done: n === s.qs.length, started: n > 0, minutes: minutesLeft(s.qs.length - n) };
  });
  const allDone = states.every((s) => s.done);
  const next = nextSection(states);
  // Sections this person doesn't have (feelings, when answering for them) show as filled in.
  const bodyDone = Object.fromEntries(CHAPTERS.map((c) => [c.key, states.find((s) => s.key === c.key)?.done ?? true])) as Record<ChapterKey, boolean>;

  function set(id: string, v: AnswerValue | undefined) {
    const a = { ...answers };
    if (v === undefined) delete a[id];
    else a[id] = v;
    const clean = pruneAnswers(withProfile(a, member));
    setAnswers(clean);
    try { localStorage.setItem(key, JSON.stringify(Object.fromEntries(Object.entries(clean).filter(([k]) => !FEELINGS.test(k))))); } catch {}
    // SAFETY RULE: same as the main check. Thoughts of self-harm show the support screen at once.
    if (id === "phq9" && v !== undefined && v !== "0") setSupport(true);
  }
  function show(v: View) {
    setView(v);
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }
  function open(k: ChapterKey) {
    const sec = sections.find((s) => s.key === k);
    const first = sec ? sec.screens.findIndex((sc) => sc.qs.some((q) => !isAnswered(q))) : 0;
    show({ kind: "section", key: k, step: Math.max(0, first) });
  }
  async function finish() {
    setError(null);
    setBusy(true);
    const r = await submit(answers);
    setBusy(false);
    if (r.error) return setError(r.error);
    try { localStorage.removeItem(key); } catch {}
    if (r.result) {
      setResult(r.result);
      window.scrollTo({ top: 0 });
    }
  }

  if (result) {
    const hasPrivate = result.cards.some((c) => c.id === "mood" || c.id === "anxiety" || c.id === "wellbeing");
    return (
      <div className="flex flex-col gap-4">
        {result.selfHarmFlag && <Notice tone="warn">Please talk to someone today. If you are in danger, call an emergency number now.</Notice>}
        <div className="grid gap-3 md:grid-cols-2">{result.cards.map((c) => <ResultCard key={c.id} card={c} />)}</div>
        {hasPrivate && <p className="text-sm text-muted">Wellbeing, mood and worry results are shown only on this screen. They aren&apos;t saved with the family record.</p>}
        {done && <Button variant="secondary" onClick={done.onClick} icon="arrowLeft">{done.label}</Button>}
      </div>
    );
  }

  const submitBox = (
    <>
      {error && <Notice tone="warn">{error}</Notice>}
      <Button className="w-full" disabled={busy} onClick={finish} iconRight="arrowRight">{busy ? "Working it out…" : submitLabel}</Button>
    </>
  );

  /* ---------------- The sections card ---------------- */
  if (view.kind === "hub") {
    const doneCount = states.filter((s) => s.done).length;
    return (
      <div className="flex flex-col gap-4 pb-10">
        {support && <SupportScreen onClose={() => setSupport(false)} />}
        {doneCount === 0 && <Notice>{INTRO[mode](name)}</Notice>}
        <div className="flex items-center gap-4 rounded-[24px] border border-white bg-surface/80 p-4 shadow-[var(--shadow-sm)]">
          <BodyProgress done={bodyDone} current={allDone ? null : next?.key ?? null} className="h-[140px] w-[52px] shrink-0" label={`${doneCount} of ${states.length} sections done`} />
          <div>
            <p className="text-[17px] leading-snug font-semibold">{allDone ? "All filled in" : `${doneCount} of ${states.length} sections done`}</p>
            <p className="mt-1 text-[14px] leading-snug text-muted">{allDone ? "Every result is ready." : "One section at a time. Answers are kept on this phone, so you can finish later."}</p>
          </div>
        </div>
        <SectionList states={states} answers={answers} onOpen={open} lockAfterYou={false} about={(k) => (mode === "link" ? undefined : ABOUT_THEM[k])} />
        {allDone ? submitBox : next && (
          <Button className="w-full" iconRight="arrowRight" onClick={() => open(next.key)}>
            {next.started ? "Carry on" : doneCount === 0 ? "Start" : "Next"}: {next.title}
          </Button>
        )}
      </div>
    );
  }

  /* ---------------- A section just finished ---------------- */
  if (view.kind === "done") {
    const left = states.filter((s) => !s.done).length;
    return (
      <div className="flex flex-col gap-4 pb-10">
        <section className="rounded-[28px] border border-white bg-primary-soft p-5 text-center md:p-7">
          <BodyProgress done={bodyDone} glow={view.key} className="mx-auto h-[160px] w-[60px]" label={`${states.filter((s) => s.done).length} of ${states.length} sections done`} />
          <p className="mt-3 text-[13px] font-semibold tracking-[0.06em] text-muted uppercase">{CHAPTERS.find((c) => c.key === view.key)?.title}</p>
          <h2 className="mt-1 text-[26px] leading-tight font-bold">{left === 0 ? "That's everything!" : "Section done"}</h2>
          <p className="mt-1 text-[15px] text-muted">{left === 0 ? "Every result is ready." : left === 1 ? "One more section and it's all ready." : `${left} sections to go. Carry on now, or come back later.`}</p>
        </section>
        <div className="rounded-[24px] border border-line bg-surface p-4">
          <p className="text-[13px] font-semibold tracking-[0.06em] text-muted uppercase">Ready for {mode === "link" ? "you" : member.name}</p>
          <ul className="mt-3 flex flex-col gap-2">
            {sectionTeaser(view.key, answers).map((t, i) => (
              <motion.li key={t} className="flex items-center gap-3 rounded-[16px] bg-surface-2 px-3.5 py-3"
                initial={reduce ? false : { opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.1 }}>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-white"><Icon name="lock" size={14} strokeWidth={2.4} /></span>
                <span className="min-w-0 flex-1 text-[15px] font-semibold">{mode === "link" ? t : t.replace(/^Your /, `${member.name}'s `).replace("you're", `${member.name} is`)}</span>
                <span className="rounded-full bg-white px-2 py-0.5 font-display text-[15px] font-bold tracking-[0.2em] text-subtle blur-[3px] select-none" aria-hidden="true">88</span>
              </motion.li>
            ))}
          </ul>
        </div>
        {left === 0 ? submitBox : next && (
          <>
            <Button className="w-full" iconRight="arrowRight" onClick={() => open(next.key)}>Next: {next.title}</Button>
            <button type="button" onClick={() => show({ kind: "hub" })} className="mx-auto flex min-h-[44px] items-center gap-1.5 px-4 text-[15px] font-semibold text-muted hover:text-ink">
              <Icon name="clock" size={16} strokeWidth={2} /> Later: back to the sections
            </button>
          </>
        )}
      </div>
    );
  }

  /* ---------------- Answering a section ---------------- */
  const sec = sections.find((s) => s.key === view.key) ?? sections[0];
  const step = Math.min(view.step, sec.screens.length - 1);
  const screen = sec.screens[step];
  const answered = screen.qs.every(isAnswered);
  const last = step === sec.screens.length - 1;
  const fraction = (step + screen.qs.filter(isAnswered).length / screen.qs.length) / sec.screens.length;
  return (
    <div className="flex flex-col gap-4 pb-10">
      {support && <SupportScreen onClose={() => setSupport(false)} />}
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => (step === 0 ? show({ kind: "hub" }) : show({ ...view, step: step - 1 }))} aria-label={step === 0 ? "Back to the sections" : "Back"}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface hover:bg-surface-2">
          <Icon name="arrowLeft" size={18} strokeWidth={2} />
        </button>
        <BodyProgress done={bodyDone} current={sec.key} className="h-12 w-5 shrink-0" />
        <span className="text-[13px] font-semibold tracking-[0.06em] text-muted uppercase">{sec.title}</span>
      </div>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fraction * 100)} aria-label={`${sec.title}: ${Math.round(fraction * 100)}% done`}>
        <span className="absolute inset-y-0 left-0 rounded-full bg-ink transition-[width] duration-500" style={{ width: `${Math.round(fraction * 100)}%` }} />
      </div>
      {screen.qs.map((q) => (
        <section key={q.id} className="rounded-[22px] border border-line bg-surface p-4" aria-labelledby={`fq-${q.id}`}>
          <h2 id={`fq-${q.id}`} className="text-[18px] leading-snug font-semibold">{q.title}</h2>
          {q.help && <p className="mt-1 text-sm text-muted">{q.help}</p>}
          <div className="mt-3"><Editor q={q} value={answers[q.id]} onChange={(v) => set(q.id, v)} /></div>
        </section>
      ))}
      <Button className="w-full" disabled={!answered} iconRight="arrowRight"
        onClick={() => (last ? show({ kind: "done", key: sec.key }) : show({ ...view, step: step + 1 }))}>
        {last ? "Finish this section" : "Continue"}
      </Button>
      <button type="button" onClick={() => show({ kind: "hub" })} className="mx-auto flex min-h-[44px] items-center gap-1.5 px-4 text-[14px] font-medium text-muted hover:text-ink">
        <Icon name="clock" size={16} strokeWidth={2} /> Finish later: back to the sections
      </button>
    </div>
  );
}
