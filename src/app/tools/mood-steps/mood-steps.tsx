"use client";
/**
 * Mood Steps: 4 weeks of behavioural activation (plan small activities, notice mood), three good
 * things at night, and the PHQ-9 at the start and every 2 weeks. Item 9 opens the support screen.
 * Week 1 is free; weeks 2–4 need Plus (when the paywall is on).
 */
import { useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Button } from "@/components/buttons";
import { SupportScreen } from "@/components/support-screen";
import { Card, Choices, Hint, PlusGate, Progress, SavedHere, Slider, StepTitle } from "@/components/tools/ui";
import { daysBetween, today, uid, useToolState } from "@/lib/tools/store";
import { phq9 } from "@/lib/scoring/tools";

const PHQ = [
  "Little interest or pleasure in doing things",
  "Feeling down, depressed, or hopeless",
  "Trouble falling or staying asleep, or sleeping too much",
  "Feeling tired or having little energy",
  "Poor appetite or overeating",
  "Feeling bad about yourself, or that you are a failure or have let yourself or your family down",
  "Trouble concentrating on things, such as reading the newspaper or watching television",
  "Moving or speaking so slowly that other people could have noticed. Or the opposite: being so fidgety or restless that you have been moving around a lot more than usual",
  "Thoughts that you would be better off dead, or of hurting yourself in some way",
];
const FREQ = [{ value: "0", label: "Not at all" }, { value: "1", label: "Several days" }, { value: "2", label: "More than half the days" }, { value: "3", label: "Nearly every day" }];

const WEEKS: { title: string; lesson: string; kinds: Kind[] }[] = [
  { title: "Notice", lesson: "When we feel low, we do less, and doing less makes us feel lower. This week, just do one small thing a day and notice your mood before and after.", kinds: ["enjoy", "move", "connect"] },
  { title: "Do what you enjoy", lesson: "Plan one thing you used to enjoy, even if you don't feel like it. Action comes first; the good feeling follows.", kinds: ["enjoy", "connect", "move"] },
  { title: "Do what matters", lesson: "Add one thing that matters to you: a task, a promise, something for your family or faith. Finishing small tasks rebuilds confidence.", kinds: ["matter", "connect", "enjoy"] },
  { title: "Face what you've avoided", lesson: "Pick one thing you've been putting off. Break it into the smallest first step, and do only that.", kinds: ["avoid", "matter", "move"] },
];

type Kind = "enjoy" | "move" | "connect" | "matter" | "avoid";
const IDEAS: Record<Kind, { label: string; icon: IconName; list: string[] }> = {
  enjoy: { label: "Enjoy", icon: "sun", list: ["Listen to music I love", "Cook a meal I like", "Watch a funny video", "Sit outside for 10 minutes", "Play a game", "Get my hair done"] },
  move: { label: "Move", icon: "walk", list: ["Walk for 10 minutes", "Stretch for 5 minutes", "Dance to one song", "Walk to the shop instead of driving", "Sweep the compound"] },
  connect: { label: "Connect", icon: "chat", list: ["Call a friend", "Voice-note my mum", "Visit a neighbour", "Go to church or mosque", "Reply to the family group"] },
  matter: { label: "Matters", icon: "target", list: ["Tidy one corner", "Pay one bill", "Help someone with something small", "Pray or reflect for 10 minutes", "Finish one work task"] },
  avoid: { label: "Avoided", icon: "clipboard", list: ["Send that message I've been avoiding", "Open the letter", "Book the appointment", "Start the form, just page 1"] },
};

interface Act { id: string; day: string; text: string; kind: Kind; done: boolean; before?: number; after?: number }
interface Data { start: string | null; scores: { day: string; score: number }[]; acts: Act[]; good: { day: string; items: string[] }[] }

export function MoodSteps() {
  const [d, setD, ready, reset] = useToolState<Data>("mood-steps", { start: null, scores: [], acts: [], good: [] });
  const [quiz, setQuiz] = useState(false);
  if (!ready) return <div className="h-60 animate-pulse rounded-[var(--radius-xl)] bg-surface-2" />;

  if (quiz) return <Phq9 onDone={(score) => { setD({ ...d, start: d.start ?? today(), scores: [...d.scores, { day: today(), score }] }); setQuiz(false); }} onCancel={() => setQuiz(false)} />;

  if (!d.start) return (
    <div className="flex flex-col gap-4">
      <Card tone="sun">
        <h2 className="text-[20.5px] leading-tight font-bold">Low mood shrinks your world. This plan grows it back, one small step a day.</h2>
        <p className="mt-2 text-[14px] leading-6 text-muted">In a big UK trial, this simple method worked as well as full therapy.</p>
      </Card>
      <ol className="flex flex-col gap-3">
        {WEEKS.map((w, i) => (
          <li key={w.title} className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[12px] bg-surface-2 text-[11px] leading-none font-semibold text-muted">Week<b className="text-[14px] text-ink">{i + 1}</b></span><span className="text-[15px] font-semibold">{w.title}</span>{i > 0 && <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-[#FFD166]"><Icon name="plus" size={10} strokeWidth={3} />Plus</span>}</li>
        ))}
      </ol>
      <Hint icon="chart" title="First, a 2-minute check">9 short questions, so you can see your progress every 2 weeks.</Hint>
      <Button iconRight="arrowRight" onClick={() => setQuiz(true)}>Start with the check</Button>
    </div>
  );

  const day = daysBetween(d.start, today());
  const week = Math.min(3, Math.floor(day / 7));
  const W = WEEKS[week];
  const todays = d.acts.filter((a) => a.day === today());
  const lastScore = d.scores[d.scores.length - 1];
  const retestDue = daysBetween(lastScore.day, today()) >= 14;

  const body = (
    <div className="flex flex-col gap-5">
      <Card>
        <p className="text-[12.5px] font-semibold tracking-[0.06em] text-primary uppercase">Week {week + 1} · {W.title}</p>
        <p className="mt-2 text-[14px] leading-6">{W.lesson}</p>
      </Card>
      <TodayPlan acts={todays} kinds={W.kinds} onChange={(acts) => setD({ ...d, acts: [...d.acts.filter((a) => a.day !== today()), ...acts] })} />
      <GoodThings value={d.good.find((g) => g.day === today())?.items ?? []} onSave={(items) => setD({ ...d, good: [...d.good.filter((g) => g.day !== today()), { day: today(), items }] })} />
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="flex items-baseline justify-between"><p className="text-[14px] font-semibold">Day {Math.min(day + 1, 28)} of 28</p><p className="text-[12.5px] text-muted">{d.acts.filter((a) => a.done).length} step{d.acts.filter((a) => a.done).length === 1 ? "" : "s"} done</p></div>
        <div className="mt-2"><Progress value={Math.min(1, (day + 1) / 28)} /></div>
      </div>
      {retestDue && <Card tone="sun" className="flex items-center gap-3"><Icon name="chart" size={22} strokeWidth={2} className="shrink-0 text-check-text" /><p className="flex-1 text-[14px] font-semibold">Time for your 2-week check</p><Button variant="secondary" className="!min-h-[44px]" onClick={() => setQuiz(true)}>Start</Button></Card>}
      {week === 0 ? body : <PlusGate what={`Week ${week + 1} of Mood Steps`}>{body}</PlusGate>}
      <Scores scores={d.scores} acts={d.acts} />
      <SavedHere onClear={reset} />
    </div>
  );
}

function TodayPlan({ acts, kinds, onChange }: { acts: Act[]; kinds: Kind[]; onChange: (a: Act[]) => void }) {
  const [kind, setKind] = useState<Kind>(kinds[0]);
  const [rating, setRating] = useState<{ id: string; stage: "before" | "after" } | null>(null);
  const [val, setVal] = useState(5);
  const add = (text: string) => onChange([...acts, { id: uid(), day: today(), text, kind, done: false }]);
  const r = rating && acts.find((a) => a.id === rating.id);
  return (
    <Card>
      <h3 className="text-[17.5px] font-bold">Today&rsquo;s small step</h3>
      {acts.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {acts.map((a) => (
            <li key={a.id} className={`flex items-center gap-3 rounded-[var(--radius-lg)] p-3 ${a.done ? "bg-good-bg" : "bg-surface-2"}`}>
              <Icon name={IDEAS[a.kind].icon} size={20} strokeWidth={2} className={a.done ? "text-good-text" : "text-muted"} />
              <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold">{a.text}</p>{a.done && a.before !== undefined && a.after !== undefined && <p className="text-[12.5px] text-good-text">Mood {a.before} → {a.after}{a.after > a.before ? ". It helped." : ""}</p>}</div>
              {!a.done && <button type="button" onClick={() => { setRating({ id: a.id, stage: "before" }); setVal(5); }} className="min-h-[44px] shrink-0 rounded-full bg-primary px-4 text-[13px] font-semibold text-white">I did it</button>}
            </li>
          ))}
        </ul>
      )}
      {r && rating && (
        <div className="mt-4 rounded-[var(--radius-lg)] border border-primary p-4">
          <Slider id="mood" label={rating.stage === "before" ? "Your mood before you did it" : "Your mood now"} value={val} onChange={setVal} min={0} max={10} format={(v) => `${v}/10`} />
          <div className="mt-1 flex justify-between text-[12px] text-subtle"><span>Very low</span><span>Very good</span></div>
          <Button className="mt-3 w-full" onClick={() => {
            if (rating.stage === "before") { onChange(acts.map((a) => a.id === r.id ? { ...a, before: val } : a)); setRating({ id: r.id, stage: "after" }); }
            else { onChange(acts.map((a) => a.id === r.id ? { ...a, after: val, done: true } : a)); setRating(null); }
          }}>{rating.stage === "before" ? "Next" : "Save"}</Button>
        </div>
      )}
      <p className="mt-5 text-[13px] font-semibold text-muted">{acts.length ? "Add another (optional)" : "Pick one small thing for today"}</p>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {kinds.map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold ${kind === k ? "bg-ink text-white" : "bg-surface-2"}`}><Icon name={IDEAS[k].icon} size={14} strokeWidth={2.2} />{IDEAS[k].label}</button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {IDEAS[kind].list.filter((t) => !acts.some((a) => a.text === t)).map((t) => (
          <button key={t} type="button" onClick={() => add(t)} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 text-[13px] font-medium hover:border-primary"><Icon name="plus" size={14} strokeWidth={2.4} className="text-primary" />{t}</button>
        ))}
      </div>
    </Card>
  );
}

function GoodThings({ value, onSave }: { value: string[]; onSave: (v: string[]) => void }) {
  const [items, setItems] = useState<string[]>(value.length ? value : ["", "", ""]);
  const [saved, setSaved] = useState(value.length > 0);
  return (
    <Card tone="soft">
      <h3 className="text-[17.5px] font-bold">Tonight: three good things</h3>
      <p className="mt-1 text-[13px] text-muted">Small is fine. &ldquo;The jollof was nice.&rdquo; &ldquo;NEPA brought light.&rdquo;</p>
      <div className="mt-3 flex flex-col gap-2">
        {items.map((v, i) => (
          <input key={i} value={v} aria-label={`Good thing ${i + 1}`} placeholder={`${i + 1}.`} onChange={(e) => { setItems(items.map((x, k) => k === i ? e.target.value : x)); setSaved(false); }}
            className="h-12 rounded-[var(--radius-md)] border border-line-strong bg-surface px-3 text-[15px] focus:border-primary focus:outline-none" />
        ))}
      </div>
      <Button variant="secondary" className="mt-3 w-full" icon={saved ? "check" : undefined} disabled={saved || !items.some((x) => x.trim())} onClick={() => { onSave(items.filter((x) => x.trim())); setSaved(true); }}>{saved ? "Saved" : "Save tonight's three"}</Button>
    </Card>
  );
}

function Scores({ scores, acts }: { scores: Data["scores"]; acts: Act[] }) {
  const rated = acts.filter((a) => a.done && a.before !== undefined && a.after !== undefined);
  const lift = rated.length ? (rated.reduce((s, a) => s + (a.after! - a.before!), 0) / rated.length) : null;
  const first = scores[0], last = scores[scores.length - 1];
  const band = (s: number) => s <= 4 ? "Minimal" : s <= 9 ? "Mild" : s <= 14 ? "Moderate" : s <= 19 ? "Moderately severe" : "Severe";
  return (
    <Card>
      <h3 className="text-[15.5px] font-bold">Your progress</h3>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-[var(--radius-lg)] bg-surface-2 p-3"><p className="text-[12.5px] font-semibold text-muted">Mood score</p><p className="tabular mt-1 font-display text-[24.5px] font-bold">{last.score}<span className="text-[13px] text-subtle">/27</span></p><p className="text-[12.5px] text-muted">{band(last.score)}{scores.length > 1 && last.score < first.score ? `, down from ${first.score}` : ""}</p></div>
        <div className="rounded-[var(--radius-lg)] bg-surface-2 p-3"><p className="text-[12.5px] font-semibold text-muted">Mood lift per step</p><p className="tabular mt-1 font-display text-[24.5px] font-bold">{lift === null ? "–" : `${lift > 0 ? "+" : ""}${lift.toFixed(1)}`}</p><p className="text-[12.5px] text-muted">{lift === null ? "Rate your next step" : "points out of 10"}</p></div>
      </div>
      {last.score >= 15 && <p className="mt-3 rounded-[var(--radius-md)] bg-act-bg p-3 text-[13px] leading-6 text-act-text">Your score is high. This plan helps, but please also talk to a doctor or our team. You don&rsquo;t have to carry this alone.</p>}
      <p className="mt-3 text-[12px] text-subtle">Lower is better. Mood score uses the PHQ-9, which doctors use worldwide.</p>
    </Card>
  );
}

function Phq9({ onDone, onCancel }: { onDone: (score: number) => void; onCancel: () => void }) {
  const [ans, setAns] = useState<number[]>([]);
  const [support, setSupport] = useState(false);
  const i = ans.length;
  if (support) return <SupportScreen onClose={() => { setSupport(false); onDone(phq9(ans).score); }} />;
  return (
    <div>
      <Progress value={i / 9} label={`Question ${Math.min(i + 1, 9)} of 9`} />
      <StepTitle step="Over the last 2 weeks, how often have you been bothered by:" title={PHQ[i]} />
      <Choices label={PHQ[i]} value={null} onChange={(v) => {
        const next = [...ans, Number(v)];
        if (next.length === 9) { setAns(next); if (next[8] > 0) setSupport(true); else onDone(phq9(next).score); }
        else setAns(next);
      }} options={FREQ} />
      <div className="mt-4 flex justify-between">
        <button type="button" className="min-h-[44px] text-[14px] font-semibold text-muted" onClick={() => (i ? setAns(ans.slice(0, -1)) : onCancel())}>{i ? "Back" : "Cancel"}</button>
      </div>
    </div>
  );
}
