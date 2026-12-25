"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/buttons";
import { Card, Choices, Hint, PlusGate, SavedHere, StepTitle } from "@/components/tools/ui";
import { PhotoButton } from "@/components/tools/photo-button";
import { today, uid, useToolState } from "@/lib/tools/store";
import { usePerson } from "@/lib/tools/person-context";
import { callName } from "@/lib/tools/people";
import { LABS, labById, toBase, type LabStatus } from "@/lib/tools/labs";
import type { LabReadingT } from "@/lib/tools/read-photo";
import type { Sex } from "@/lib/scoring/who-cvd";

interface Result { id: string; test: string; value: number; unit: string; day: string }
interface Data { sex: Sex | null; results: Result[] }

const TONE: Record<LabStatus, { cls: string; icon: "check" | "warning" | "alert" }> = {
  good: { cls: "bg-good-bg text-good-text", icon: "check" },
  check: { cls: "bg-check-bg text-check-text", icon: "warning" },
  act: { cls: "bg-act-bg text-act-text", icon: "alert" },
};

export function LabExplainer() {
  const [d, setD, ready, reset] = useToolState<Data>("lab-explainer", { sex: null, results: [] });
  const [test, setTest] = useState("fbs");
  const [value, setValue] = useState("");
  const [unit, setUnit] = useState("mg/dL");
  const [shown, setShown] = useState<Result[]>([]);
  const ctx = usePerson();
  const person = ctx?.person;
  const self = !person || person.id === "me";
  const name = person ? callName(person) : "you";
  if (!ready) return <div className="h-60 animate-pulse rounded-[var(--radius-xl)] bg-surface-2" />;
  // Known from their check or family record: no need to ask.
  const sex: Sex | null = d.sex ?? person?.facts.sex ?? null;

  if (!sex) return (
    <div className="flex flex-col gap-4">
      <StepTitle title={self ? "First, are you a man or a woman?" : `First, is ${name} a man or a woman?`} sub="Some normal ranges are different." />
      <Choices label="Sex" cols={2} value={null} onChange={(sex: Sex) => { setD({ ...d, sex }); ctx?.saveFacts({ sex }); }} options={[{ value: "female", label: "Woman", icon: "female" }, { value: "male", label: "Man", icon: "male" }]} />
    </div>
  );

  const t = labById(test)!;
  const add = (rs: Omit<Result, "id" | "day">[]) => {
    const full = rs.map((r) => ({ ...r, id: uid(), day: today() }));
    setD({ ...d, results: [...d.results, ...full] });
    setShown(full);
  };

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <StepTitle title="Add a result" />
        <label htmlFor="test" className="text-sm font-semibold">Test</label>
        <select id="test" value={test} onChange={(e) => { setTest(e.target.value); setUnit(labById(e.target.value)!.units[0].unit); }} className="mt-1.5 h-[52px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-3 text-[15px] font-semibold">
          {LABS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <p className="mt-1.5 text-[12.5px] text-muted">{t.why}</p>
        <div className="mt-4 flex gap-2">
          <input aria-label="Result" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ""))} placeholder="Result"
            className="h-[56px] min-w-0 flex-1 rounded-[var(--radius-md)] border border-line-strong bg-surface px-3 text-center font-display text-[24.5px] font-bold focus:border-primary focus:outline-none" />
          {t.units.length > 1
            ? <select aria-label="Unit" value={unit} onChange={(e) => setUnit(e.target.value)} className="h-[56px] rounded-[var(--radius-md)] border border-line-strong bg-surface px-2 text-[14px] font-semibold">{t.units.map((u) => <option key={u.unit}>{u.unit}</option>)}</select>
            : <span className="flex h-[56px] items-center px-2 text-[14px] font-semibold text-muted">{t.units[0].unit}</span>}
        </div>
        <Button className="mt-4 w-full" disabled={!Number(value)} onClick={() => { add([{ test, value: Number(value), unit }]); setValue(""); }}>{self ? "Explain my result" : `Explain ${name}'s result`}</Button>
      </Card>

      {shown.map((r) => <Explained key={r.id} r={r} sex={sex} history={d.results.filter((x) => x.test === r.test)} />)}

      <PlusGate what="Your results history" compact>
        <div className="flex flex-col gap-4">
          <PhotoButton<LabReadingT> kind="lab" label="Snap your lab result sheet" onResult={(r) => add(r.results.filter((x) => x.test !== "other").map((x) => ({ test: x.test, value: x.value, unit: x.unit })))} />
          <History results={d.results} sex={sex} />
        </div>
      </PlusGate>
      <button type="button" onClick={() => { const other: Sex = sex === "male" ? "female" : "male"; setD({ ...d, sex: other }); ctx?.saveFacts({ sex: other }); }} className="min-h-[44px] text-[13px] font-semibold text-muted underline">Ranges for a {sex === "male" ? "man" : "woman"}. Change to {sex === "male" ? "woman" : "man"}</button>
      <SavedHere onClear={reset} />
    </div>
  );
}

function Explained({ r, sex, history }: { r: Result; sex: Sex; history: Result[] }) {
  const t = labById(r.test)!;
  const j = t.judge(toBase(t, r.value, r.unit), sex);
  const prev = history.filter((h) => h.id !== r.id).at(-1);
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-[13px] font-semibold text-muted">{t.name}</p><p className="tabular mt-1 font-display text-[38.5px] leading-none font-bold">{r.value} <span className="text-[15px] text-subtle">{r.unit}</span></p></div>
        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold ${TONE[j.status].cls}`}><Icon name={TONE[j.status].icon} size={14} strokeWidth={2.6} />{j.word}</span>
      </div>
      <p className="mt-4 text-[15px] leading-6">{j.meaning}</p>
      <div className="mt-3 flex gap-2.5 rounded-[var(--radius-lg)] bg-surface-2 p-3"><Icon name="arrowRight" size={18} strokeWidth={2.4} className="mt-0.5 shrink-0 text-primary" /><p className="text-[14px] leading-6"><b>What to do:</b> {j.next}</p></div>
      {prev && <p className="mt-3 text-[13px] text-muted">Last time ({prev.day}): <b className="text-ink">{prev.value} {prev.unit}</b></p>}
    </Card>
  );
}

function History({ results, sex }: { results: Result[]; sex: Sex }) {
  if (!results.length) return <Hint icon="chart" title="Your results will build up here">Add results over time to see them change.</Hint>;
  const byTest = [...new Set(results.map((r) => r.test))];
  return (
    <Card>
      <h3 className="text-[15.5px] font-bold">Your results</h3>
      <ul className="mt-2 divide-y divide-line">
        {byTest.map((id) => {
          const t = labById(id)!, rs = results.filter((r) => r.test === id), last = rs.at(-1)!;
          const j = t.judge(toBase(t, last.value, last.unit), sex);
          return (
            <li key={id} className="flex items-center gap-3 py-3">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${TONE[j.status].cls}`}><Icon name={TONE[j.status].icon} size={14} strokeWidth={2.6} /></span>
              <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold">{t.name}</p><p className="text-[12.5px] text-muted">{j.word} · {rs.length} result{rs.length > 1 ? "s" : ""}</p></div>
              <p className="tabular text-right text-[14px]">{rs.slice(-3).map((r) => r.value).join(" → ")}</p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
