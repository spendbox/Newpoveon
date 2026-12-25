"use client";
/**
 * The Bench: problem-solving in five short steps (Friendship Bench model), with a check-back after
 * 3 days. If someone says they feel hopeless or have thought about harming themselves, we show the
 * support screen at once.
 */
import { useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/buttons";
import { SupportScreen } from "@/components/support-screen";
import { Card, Choices, Chips, Hint, Progress, SavedHere, StepTitle, teamChat } from "@/components/tools/ui";
import { addDays, daysBetween, today, uid, useToolState } from "@/lib/tools/store";

const AREAS = ["Money", "Work or business", "Family", "Relationship", "Health", "School", "Housing", "Loneliness", "Something else"];
const FEELING = [
  { value: "ok", label: "Worried but coping" },
  { value: "heavy", label: "It feels heavy every day" },
  { value: "hopeless", label: "I feel hopeless, or I've thought about not being here" },
] as const;

interface Plan { id: string; problem: string; options: string[]; chosen: string; when: string; day: string; checkDay: string; outcome?: "done" | "partly" | "not" }
interface Data { plans: Plan[] }

export function Bench() {
  const [d, setD, ready, reset] = useToolState<Data>("bench", { plans: [] });
  const [step, setStep] = useState(0);
  const [areas, setAreas] = useState<string[]>([]);
  const [feeling, setFeeling] = useState<(typeof FEELING)[number]["value"] | null>(null);
  const [support, setSupport] = useState(false);
  const [problem, setProblem] = useState("");
  const [options, setOptions] = useState<string[]>(["", "", ""]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [when, setWhen] = useState("");
  const [started, setStarted] = useState(false);

  const due = ready ? d.plans.find((p) => !p.outcome && daysBetween(p.checkDay, today()) >= 0) : undefined;
  const restart = () => { setStep(0); setAreas([]); setFeeling(null); setProblem(""); setOptions(["", "", ""]); setChosen(null); setWhen(""); };

  if (support) return <SupportScreen onClose={() => setSupport(false)} />;

  if (due && !started) return <CheckBack plan={due} onAnswer={(o) => setD({ plans: d.plans.map((p) => p.id === due.id ? { ...p, outcome: o } : p) })} onNew={() => setStarted(true)} />;

  if (!started) return (
    <div className="flex flex-col gap-4">
      <Card tone="sun">
        <p className="text-[15.5px] leading-7">On a bench in Harare, grandmothers helped thousands of people feel better, just by listening and helping them take <b>one small step</b> on one problem. This is that method, in your pocket.</p>
      </Card>
      <ol className="flex flex-col gap-2.5">
        {["Say what's on your mind", "Pick one problem", "List what you could do", "Choose one small step", "We check back in 3 days"].map((s, i) => (
          <li key={s} className="flex items-center gap-3 text-[14px]"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[13px] font-bold text-primary">{i + 1}</span>{s}</li>
        ))}
      </ol>
      <Button iconRight="arrowRight" onClick={() => setStarted(true)}>Sit on the bench</Button>
      {ready && d.plans.length > 0 && <PastPlans plans={d.plans} />}
      <SavedHere onClear={reset} />
    </div>
  );

  const steps = [
    <div key="0">
      <StepTitle step="Step 1" title="What's on your mind?" sub="Tap all that weigh on you." />
      <Chips label="Areas" values={areas} onToggle={(v) => setAreas((a) => a.includes(v) ? a.filter((x) => x !== v) : [...a, v])} options={AREAS.map((a) => ({ value: a, label: a }))} />
      <p className="mt-6 mb-2.5 text-[15px] font-semibold">How are you feeling about it?</p>
      <Choices label="Feeling" value={feeling} onChange={(v) => { setFeeling(v); if (v === "hopeless") setSupport(true); }} options={FEELING.map((f) => ({ ...f }))} />
      <Button className="mt-6 w-full" disabled={!areas.length || !feeling} iconRight="arrowRight" onClick={() => setStep(1)}>Next</Button>
    </div>,
    <div key="1">
      <StepTitle step="Step 2" title="Pick one problem to work on" sub="Choose the one you could do something about this week, not the biggest one. Say it in one line." />
      <textarea value={problem} onChange={(e) => setProblem(e.target.value)} rows={3} aria-label="The problem" placeholder={areas[0] === "Money" ? "e.g. I owe my landlord two months' rent" : "e.g. My brother and I haven't spoken since the wedding"}
        className="w-full rounded-[var(--radius-md)] border border-line-strong bg-surface p-3 text-[15px] focus:border-primary focus:outline-none" />
      <Button className="mt-5 w-full" disabled={problem.trim().length < 4} iconRight="arrowRight" onClick={() => setStep(2)}>Next</Button>
    </div>,
    <div key="2">
      <StepTitle step="Step 3" title="What could you do?" sub="Write any ideas, even small or silly ones. Who could help? What has worked before?" />
      <div className="flex flex-col gap-2.5">
        {options.map((o, i) => (
          <input key={i} value={o} aria-label={`Idea ${i + 1}`} placeholder={["e.g. Talk to the landlord about paying in parts", "e.g. Ask my sister for advice", "e.g. Sell the old generator"][i] ?? "Another idea"}
            onChange={(e) => setOptions(options.map((x, k) => k === i ? e.target.value : x))}
            className="h-[52px] rounded-[var(--radius-md)] border border-line-strong bg-surface px-3 text-[15px] focus:border-primary focus:outline-none" />
        ))}
        {options.length < 6 && <button type="button" onClick={() => setOptions([...options, ""])} className="inline-flex min-h-[44px] items-center gap-1.5 self-start text-[14px] font-semibold text-primary"><Icon name="plus" size={16} strokeWidth={2.4} />Another idea</button>}
      </div>
      <Button className="mt-5 w-full" disabled={options.filter((o) => o.trim()).length < 1} iconRight="arrowRight" onClick={() => setStep(3)}>Next</Button>
    </div>,
    <div key="3">
      <StepTitle step="Step 4" title="Choose one small step" sub="Which one is the most doable this week? Small is good. Small gets done." />
      <Choices label="Your step" value={chosen} onChange={setChosen} options={options.filter((o) => o.trim()).map((o) => ({ value: o.trim(), label: o.trim() }))} />
      <label htmlFor="when" className="mt-6 block text-[15px] font-semibold">When exactly will you do it?</label>
      <input id="when" value={when} onChange={(e) => setWhen(e.target.value)} placeholder="e.g. Saturday morning, after breakfast"
        className="mt-2 h-[52px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-3 text-[15px] focus:border-primary focus:outline-none" />
      <Button className="mt-5 w-full" disabled={!chosen || !when.trim()} icon="check" onClick={() => {
        setD({ plans: [...d.plans, { id: uid(), problem: problem.trim(), options: options.filter((o) => o.trim()), chosen: chosen!, when: when.trim(), day: today(), checkDay: addDays(today(), 3) }] });
        setStep(4);
      }}>Make my plan</Button>
    </div>,
    <div key="4" className="flex flex-col gap-4">
      <Card className="!bg-good-bg">
        <p className="text-[13px] font-semibold text-good-text">Your plan</p>
        <h2 className="mt-1 text-[22.5px] leading-tight font-bold">{chosen}</h2>
        <p className="mt-2 inline-flex items-center gap-1.5 text-[14px] text-muted"><Icon name="calendar" size={16} strokeWidth={2} />{when}</p>
        <p className="mt-3 border-t border-good-text/15 pt-3 text-[13px] text-muted">For: {problem}</p>
      </Card>
      <Hint icon="calendar" title="We'll check back in 3 days">Open The Bench again on {new Date(addDays(today(), 3) + "T12:00:00Z").toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" })} to say how it went.</Hint>
      <a href={teamChat(`Hello, I'd like to talk to someone about something on my mind.`)} target="_blank" rel="noreferrer" className="flex min-h-[54px] items-center justify-center gap-2 rounded-[var(--radius-md)] border border-line-strong bg-surface text-[15px] font-semibold"><Icon name="whatsapp" size={20} strokeWidth={2} />Talk it through with our team</a>
      <Button variant="quiet" onClick={() => { restart(); setStarted(false); }}>Done</Button>
    </div>,
  ];

  return (
    <div>
      {step < 4 && <div className="mb-6"><Progress value={(step + 1) / 5} /></div>}
      {steps[step]}
      {step > 0 && step < 4 && <button type="button" onClick={() => setStep(step - 1)} className="mt-3 min-h-[44px] w-full text-[14px] font-semibold text-muted">Back</button>}
    </div>
  );
}

function CheckBack({ plan, onAnswer, onNew }: { plan: Plan; onAnswer: (o: "done" | "partly" | "not") => void; onNew: () => void }) {
  const [ans, setAns] = useState<"done" | "partly" | "not" | null>(null);
  if (ans) return (
    <div className="flex flex-col gap-4">
      <Card className={ans === "not" ? "" : "!bg-good-bg"}>
        <h2 className="text-[22.5px] font-bold">{ans === "done" ? "You did it. Well done." : ans === "partly" ? "That's progress." : "That's okay."}</h2>
        <p className="mt-2 text-[14px] leading-6 text-muted">{ans === "done" ? "One step leads to the next. Ready for another?" : ans === "partly" ? "Part of a step is still a step. You could finish it, or pick an even smaller one." : "Sometimes the step was too big. Let's choose a smaller one together."}</p>
      </Card>
      <Button iconRight="arrowRight" onClick={onNew}>Plan my next step</Button>
    </div>
  );
  return (
    <div className="flex flex-col gap-4">
      <StepTitle step="Checking back" title={`How did it go with "${plan.chosen}"?`} sub={`You planned it for ${plan.when}.`} />
      <Choices label="How it went" value={ans} onChange={(v) => { setAns(v); onAnswer(v); }} options={[
        { value: "done", label: "I did it", icon: "check" }, { value: "partly", label: "I did some of it", icon: "target" }, { value: "not", label: "I didn't manage it", icon: "clock" },
      ]} />
    </div>
  );
}

function PastPlans({ plans }: { plans: Plan[] }) {
  const done = plans.filter((p) => p.outcome === "done" || p.outcome === "partly").length;
  return (
    <Card>
      <div className="flex items-baseline justify-between"><h3 className="text-[15.5px] font-bold">Your steps</h3><p className="text-[13px] text-muted"><b className="text-ink">{done}</b> taken</p></div>
      <ul className="mt-3 flex flex-col divide-y divide-line">
        {plans.slice(-5).reverse().map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-2.5">
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${p.outcome === "done" ? "bg-primary text-white" : p.outcome ? "bg-sun-soft text-check-text" : "bg-surface-2 text-muted"}`}><Icon name={p.outcome === "done" ? "check" : p.outcome ? "target" : "clock"} size={14} strokeWidth={2.6} /></span>
            <span className="min-w-0 flex-1 text-[14px]">{p.chosen}</span>
            <span className="text-[12px] text-subtle">{p.outcome ? { done: "Done", partly: "Partly", not: "Not yet" }[p.outcome] : "Check " + p.checkDay.slice(5).replace("-", "/")}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
