"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Notice } from "@/components/ui";
import { SupportScreen } from "@/components/support-screen";
import { pruneAnswers, type Answers, type AnswerValue } from "@/lib/questions";
import { sectionQuestions, type CheckinId } from "@/lib/checkins";
import { Editor } from "../../edit/edit-answers";

/**
 * One section, answered fresh. Everything else is kept from the last check, then the scores are
 * recalculated on the server and saved as a new entry in the person's history.
 */
export function CheckinForm({ id, base }: { id: CheckinId; base: Answers }) {
  const router = useRouter();
  // Start the section empty, so answers describe now, not last time.
  const start = useMemo(() => {
    const a = { ...base };
    for (const q of sectionQuestions(id, base)) delete a[q.id];
    return pruneAnswers(a);
  }, [id, base]);
  const [answers, setAnswers] = useState<Answers>(start);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [support, setSupport] = useState(false);
  const qs = sectionQuestions(id, answers);
  const complete = qs.every((q) => answers[q.id] !== undefined);

  function set(qid: string, v: AnswerValue | undefined) {
    const a = { ...answers };
    if (v === undefined) delete a[qid];
    else a[qid] = v;
    setAnswers(pruneAnswers(a));
    if (qid === "phq9" && v !== undefined && v !== "0") setSupport(true); // same safety rule as the questionnaire
  }

  async function save() {
    setBusy(true);
    setError(null);
    const r = await fetch("/api/account/answers", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers, checkin: id }) }).catch(() => null);
    if (r?.ok) {
      router.push(`/account/progress?saved=${id}`);
      router.refresh();
    } else {
      setBusy(false);
      setError((await r?.json().catch(() => null))?.error ?? "Couldn't save. Please try again.");
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-4 pb-10">
      {support && <SupportScreen onClose={() => setSupport(false)} />}
      {qs.map((q, i) => (
        <section key={q.id} className="rounded-[var(--radius-lg)] border border-line bg-surface p-4" aria-labelledby={`q-${q.id}`}>
          <p className="text-[12px] font-semibold tracking-[0.06em] text-subtle uppercase">Question {i + 1} of {qs.length}</p>
          <h2 id={`q-${q.id}`} className="mt-1 text-[18px] leading-snug font-semibold">{q.title}</h2>
          {q.help && <p className="mt-1 text-sm text-muted">{q.help}</p>}
          <div className="mt-3"><Editor q={q} value={answers[q.id]} onChange={(v) => set(q.id, v)} /></div>
        </section>
      ))}
      {error && <Notice tone="warn">{error}</Notice>}
      <Button disabled={!complete || busy} onClick={save} iconRight="arrowRight">{busy ? "Saving…" : "Save and see my trend"}</Button>
    </div>
  );
}
