"use client";
import { useMemo, useState } from "react";
import { Button, Notice, ResultCard } from "@/components/ui";
import { SupportScreen } from "@/components/support-screen";
import { Editor } from "@/app/account/edit/edit-answers";
import { adultQuestions, withProfile } from "@/lib/family/adult";
import type { EntryMode, Member } from "@/lib/family/members";
import { pruneAnswers, type Answers, type AnswerValue, type Question } from "@/lib/questions";
import type { Results } from "@/lib/scoring/results";

const INTRO: Record<EntryMode, (name: string) => string> = {
  together: (n) => `Sit with ${n} and read each question out. Let ${n} choose the answer. Questions about feelings are best answered in ${n}'s own words.`,
  proxy: (n) => `Answer as ${n} would. Where a question says "you", it means ${n}. Guess if you're not sure. Questions about feelings are left out: only ${n} can answer those.`,
  link: () => "Answer for yourself. It takes about 6 minutes.",
};

/**
 * The adult check for a family member, one topic per screen, using the same validated questions as
 * the main check. Date of birth and sex come from their profile.
 */
export function AdultRunner({ member, mode, submit, submitLabel = "See results", done }: {
  member: Pick<Member, "name" | "dob" | "sex">;
  mode: EntryMode;
  submit: (answers: Answers) => Promise<{ result?: Results; error?: string }>;
  submitLabel?: string;
  done?: { label: string; onClick: () => void };
}) {
  const [answers, setAnswers] = useState<Answers>(() => withProfile({}, member));
  const [step, setStep] = useState(0);
  const [support, setSupport] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Results | null>(null);
  const name = mode === "link" ? "you" : member.name;

  const screens = useMemo(() => {
    const out: { topic: string; qs: Question[] }[] = [];
    for (const q of adultQuestions(answers, mode)) {
      const last = out[out.length - 1];
      if (last?.topic === q.topic) last.qs.push(q);
      else out.push({ topic: q.topic, qs: [q] });
    }
    return out;
  }, [answers, mode]);
  const i = Math.min(step, screens.length - 1);
  const screen = screens[i];
  const answered = screen.qs.every((q) => answers[q.id] !== undefined);
  const last = i === screens.length - 1;

  function set(id: string, v: AnswerValue | undefined) {
    const a = { ...answers };
    if (v === undefined) delete a[id];
    else a[id] = v;
    setAnswers(pruneAnswers(withProfile(a, member)));
    // SAFETY RULE: same as the main check. Thoughts of self-harm show the support screen at once.
    if (id === "phq9" && v !== undefined && v !== "0") setSupport(true);
  }
  function go(n: number) {
    setStep(n);
    window.scrollTo({ top: 0 });
  }
  async function finish() {
    setError(null);
    const r = await submit(answers);
    if (r.error) return setError(r.error);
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

  return (
    <div className="flex flex-col gap-4 pb-10">
      {support && <SupportScreen onClose={() => setSupport(false)} />}
      {i === 0 && <Notice>{INTRO[mode](name)}</Notice>}
      <div className="flex items-center justify-between text-sm text-muted">
        <span className="font-semibold text-primary">{screen.topic}</span>
        <span className="tabular">Part {i + 1} of {screens.length}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${((i + (answered ? 1 : 0)) / screens.length) * 100}%` }} />
      </div>
      {screen.qs.map((q) => (
        <section key={q.id} className="rounded-[var(--radius-lg)] border border-line bg-surface p-4" aria-labelledby={`fq-${q.id}`}>
          <h2 id={`fq-${q.id}`} className="text-[18px] leading-snug font-semibold">{q.title}</h2>
          {q.help && <p className="mt-1 text-sm text-muted">{q.help}</p>}
          <div className="mt-3"><Editor q={q} value={answers[q.id]} onChange={(v) => set(q.id, v)} /></div>
        </section>
      ))}
      {error && <Notice tone="warn">{error}</Notice>}
      {/* On phones the main button gets its own full-width row, under Back, so long labels fit. */}
      <div className="flex flex-col gap-2 sm:flex-row">
        {i > 0 && <Button variant="secondary" className="self-start sm:self-auto" icon="arrowLeft" onClick={() => go(i - 1)} aria-label="Back">Back</Button>}
        {last ? (
          <Button className="w-full sm:flex-1" disabled={!answered} onClick={finish} iconRight="arrowRight">{submitLabel}</Button>
        ) : (
          <Button className="w-full sm:flex-1" disabled={!answered} onClick={() => go(i + 1)} iconRight="arrowRight">Continue</Button>
        )}
      </div>
    </div>
  );
}
