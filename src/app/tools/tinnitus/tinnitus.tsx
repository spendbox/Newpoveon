"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/buttons";
import { Breather, Card, Chips, Choices, Hint, PlusGate, Progress, SavedHere, Slider, SoundToggle, StepTitle } from "@/components/tools/ui";
import { daysBetween, today, useToolState } from "@/lib/tools/store";
import { say } from "@/lib/tools/sound";
import { playScape, SCAPES, setScapeVolume, stopScape, type Scape } from "@/lib/tools/soundscape";
import {
  BAD_DAY_HELPS, BAD_DAY_TRIGGERS, BAND_TEXT, botherBand, botherScore, CHECK, flagAdvice, RED_FLAGS, SLEEP_TIPS, THOUGHTS, WEEKS, weekOf,
  type CheckId, type FlagId,
} from "@/lib/tools/tinnitus";

interface Data {
  flags: FlagId[] | null;
  checks: { day: string; score: number }[];
  start: string | null;
  ratings: { day: string; v: number }[];
  scape: Scape;
  volume: number;
  thoughts: { worry: string; better: string }[];
  sleep: string[];
  plan: { triggers: string[]; helps: string[] };
}
const INITIAL: Data = { flags: null, checks: [], start: null, ratings: [], scape: "rain", volume: 0.4, thoughts: [], sleep: [], plan: { triggers: [], helps: [] } };
const INK = "#1F5FA8";

export function Tinnitus() {
  const [d, setD, ready, reset] = useToolState<Data>("tinnitus", INITIAL);
  const [rechecking, setRechecking] = useState(false);
  if (!ready) return <div className="h-60 animate-pulse rounded-[var(--radius-xl)] bg-surface-2" />;

  if (d.flags === null) return <RedFlags onDone={(flags) => setD({ ...d, flags })} />;

  if (!d.checks.length || rechecking) {
    return (
      <BotherCheck first={!d.checks.length} onDone={(score) => {
        setRechecking(false);
        setD({ ...d, checks: [...d.checks, { day: today(), score }], start: d.start ?? today() });
      }} />
    );
  }

  const day = daysBetween(d.start!, today());
  const week = weekOf(day);
  const last = d.checks[d.checks.length - 1];
  const first = d.checks[0];
  const recheckDue = daysBetween(last.day, today()) >= 14;
  const advice = flagAdvice(d.flags);

  return (
    <div className="flex flex-col gap-5">
      {advice.level !== "none" && <Hint icon="alert" title={advice.level === "urgent" ? "Please see a doctor today" : "Please get your ears checked"}>{advice.text}</Hint>}

      <div className="rounded-[var(--radius-xl)] bg-[#17375E] p-6 text-white">
        <p className="text-[12.5px] font-semibold tracking-[0.06em] text-white/60 uppercase">Week {week + 1} of 6 · Day {Math.min(day + 1, 42)} of 42</p>
        <h2 className="mt-1.5 text-[24.5px] leading-tight font-bold">{WEEKS[week].title}</h2>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#7FB6F0]" style={{ width: `${Math.min(1, (day + 1) / 42) * 100}%` }} /></div>
        <div className="mt-4 flex items-end justify-between gap-3">
          <div><p className="text-[12.5px] text-white/70">Bother score</p><p className="tabular font-display text-[34.5px] leading-none font-bold">{last.score}<span className="text-[15px] text-white/60"> / 100</span></p></div>
          {d.checks.length > 1 && <p className="text-right text-[13px] text-white/80">{last.score < first.score ? `Down ${first.score - last.score} since you started` : last.score > first.score ? "A bit higher. Bad patches pass." : "Same as when you started"}</p>}
        </div>
      </div>

      {recheckDue && (
        <Card tone="sun">
          <h3 className="text-[16.5px] font-bold">Time for your 2-week check</h3>
          <p className="mt-1 text-[14px]">Five quick questions, to see how far you&rsquo;ve come.</p>
          <Button className="mt-3 w-full" onClick={() => setRechecking(true)}>Do the check</Button>
        </Card>
      )}

      <TodayRating ratings={d.ratings} onRate={(v) => setD({ ...d, ratings: [...d.ratings.filter((r) => r.day !== today()), { day: today(), v }].slice(-60) })} />

      <SoundRelief scape={d.scape} volume={d.volume} onChange={(scape, volume) => setD({ ...d, scape, volume })} />

      <Weeks week={week} d={d} setD={setD} />
      <SavedHere onClear={reset} />
    </div>
  );
}

/* ------------------------------------------------------------ First: safety */

function RedFlags({ onDone }: { onDone: (f: FlagId[]) => void }) {
  const [flags, setFlags] = useState<FlagId[]>([]);
  const [shown, setShown] = useState(false);
  const advice = flagAdvice(flags);
  return (
    <Card>
      <StepTitle step="Before we start" title="Do any of these apply to you?" sub="Most tinnitus is harmless, but a few signs mean a doctor should check your ears. Tap any that apply." />
      <Chips label="Warning signs" values={flags} onToggle={(v) => { setShown(false); setFlags(flags.includes(v as FlagId) ? flags.filter((f) => f !== v) : [...flags, v as FlagId]); }}
        options={RED_FLAGS.map((f) => ({ value: f.id, label: f.label }))} />
      {shown && advice.level !== "none" && (
        <div className={`mt-4 rounded-[var(--radius-lg)] p-4 text-[14px] leading-6 ${advice.level === "urgent" ? "bg-act-bg text-act-text" : "bg-sun-soft"}`}>
          <p className="font-bold">{advice.level === "urgent" ? "Please see a doctor today" : "Please get your ears checked"}</p>
          <p className="mt-1">{advice.text}</p>
        </div>
      )}
      {shown || !flags.length
        ? <Button className="mt-5 w-full" iconRight="arrowRight" onClick={() => onDone(flags)}>{flags.length ? "I understand, continue" : "None of these, continue"}</Button>
        : <Button className="mt-5 w-full" onClick={() => setShown(true)}>Next</Button>}
    </Card>
  );
}

/* ------------------------------------------------------------ The bother check */

function BotherCheck({ first, onDone }: { first: boolean; onDone: (score: number) => void }) {
  const [a, setA] = useState<Record<CheckId, number>>({ loud: 5, bother: 5, sleep: 5, focus: 5, worry: 5 });
  const [result, setResult] = useState<number | null>(null);
  if (result !== null) {
    const b = BAND_TEXT[botherBand(result)];
    return (
      <Card>
        <StepTitle step="Your bother score" title={`${result} out of 100`} sub={<><b>{b.word}.</b> {b.line}</>} />
        <p className="text-[13px] leading-6 text-muted">We&rsquo;ll ask again every 2 weeks, so you can see the change. Lower is better.</p>
        <Button className="mt-4 w-full" iconRight="arrowRight" onClick={() => onDone(result)}>{first ? "Start week 1" : "Back to my plan"}</Button>
      </Card>
    );
  }
  return (
    <Card>
      <StepTitle step={first ? "Step 1 · 1 minute" : "Your 2-week check"} title="How has your tinnitus been this past week?" sub="Slide each one. 0 is not at all, 10 is the worst." />
      <div className="flex flex-col gap-6">
        {CHECK.map((c) => (
          <div key={c.id}>
            <Slider id={`tin-${c.id}`} label={c.q} min={0} max={10} value={a[c.id]} onChange={(v) => setA({ ...a, [c.id]: v })} />
            <div className="mt-1 flex justify-between text-[12px] text-subtle"><span>{c.low}</span><span>{c.high}</span></div>
          </div>
        ))}
      </div>
      <Button className="mt-6 w-full" icon="check" onClick={() => setResult(botherScore(a))}>See my score</Button>
    </Card>
  );
}

/* ------------------------------------------------------------ Daily rating */

function TodayRating({ ratings, onRate }: { ratings: { day: string; v: number }[]; onRate: (v: number) => void }) {
  const mine = ratings.find((r) => r.day === today());
  const recent = ratings.slice(-14);
  return (
    <Card>
      <p className="text-[15.5px] font-bold">How much is it bothering you today?</p>
      <p className="mt-0.5 text-[13px] text-muted">0 is not at all, 10 is the worst.</p>
      <div className="mt-3 grid grid-cols-11 gap-1" role="radiogroup" aria-label="Bother today">
        {Array.from({ length: 11 }, (_, v) => (
          <button key={v} type="button" role="radio" aria-checked={mine?.v === v} onClick={() => onRate(v)}
            className={`flex h-11 items-center justify-center rounded-[var(--radius-sm)] border text-[14px] font-bold ${mine?.v === v ? "border-primary bg-primary text-white" : "border-line-strong bg-surface"}`}>{v}</button>
        ))}
      </div>
      {recent.length > 1 && (
        <div className="mt-4">
          <p className="mb-1.5 text-[12.5px] font-semibold text-muted">Your last {recent.length} days</p>
          <div className="flex h-16 items-end gap-1" aria-hidden="true">
            {recent.map((r) => <div key={r.day} className="flex-1 rounded-t-[3px]" style={{ height: `${Math.max(6, r.v * 10)}%`, background: INK, opacity: 0.35 + r.v * 0.065 }} />)}
          </div>
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------ Calming sounds (always free) */

const TIMERS = [{ value: "0", label: "No timer" }, { value: "15", label: "15 min" }, { value: "30", label: "30 min" }, { value: "60", label: "1 hour" }];

function SoundRelief({ scape, volume, onChange }: { scape: Scape; volume: number; onChange: (s: Scape, v: number) => void }) {
  const [on, setOn] = useState(false);
  const [timer, setTimer] = useState("0");
  const stopAt = useRef<number | null>(null);
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => () => stopScape(1), []);
  useEffect(() => {
    if (!on || timer === "0") { stopAt.current = null; return; }
    stopAt.current = Date.now() + Number(timer) * 60_000;
    const t = setInterval(() => {
      const ms = (stopAt.current ?? 0) - Date.now();
      if (ms <= 0) { stopScape(20); setOn(false); setLeft(null); clearInterval(t); return; }
      setLeft(Math.ceil(ms / 60_000));
    }, 1000);
    return () => { clearInterval(t); setLeft(null); };
  }, [on, timer]);

  const pick = (s: Scape) => { onChange(s, volume); if (on) playScape(s, volume); };
  const toggle = () => { if (on) { stopScape(2); setOn(false); } else { playScape(scape, volume); setOn(true); } };

  return (
    <Card>
      <StepTitle step="Calming sounds · free" title="Soften the ringing" sub="A soft sound in the background makes tinnitus easier to ignore. Use it in quiet rooms and at night." />
      <div className="grid grid-cols-2 gap-2.5">
        {SCAPES.map((s) => (
          <button key={s.id} type="button" aria-pressed={scape === s.id} onClick={() => pick(s.id)}
            className={`flex min-h-[72px] flex-col items-start justify-center rounded-[var(--radius-lg)] border p-3.5 text-left transition ${scape === s.id ? "border-[#1F5FA8] bg-[#E6F0FB]" : "border-line-strong bg-surface hover:border-ink/40"}`}>
            <span className="flex items-center gap-2 text-[15px] font-bold"><Icon name={s.id === "tone" ? "sound" : "wave"} size={18} strokeWidth={2.2} className="text-[#1F5FA8]" />{s.name}</span>
            <span className="text-[12.5px] text-muted">{s.sub}</span>
          </button>
        ))}
      </div>
      <Button className="mt-4 w-full" icon={on ? "mute" : "sound"} variant={on ? "secondary" : "primary"} onClick={toggle}>{on ? "Stop the sound" : "Play"}</Button>
      <div className="mt-5">
        <Slider id="tin-vol" label="Volume" min={0} max={100} value={Math.round(volume * 100)} format={(v) => `${v}%`}
          onChange={(v) => { onChange(scape, v / 100); setScapeVolume(v / 100); }} />
      </div>
      <p className="mt-4 mb-2 text-sm font-semibold">Stop after</p>
      <Choices label="Sleep timer" cols={2} value={timer} onChange={setTimer} options={TIMERS} />
      {left !== null && <p className="mt-2 text-[12.5px] font-semibold text-muted">Fading out in about {left} min</p>}
      <div className="mt-4"><Hint icon="ear" title="Find the mixing point">Turn the sound up until it just starts to blend with your tinnitus, so you can still hear both. Don&rsquo;t cover the tinnitus completely: your brain learns best when it can still hear it, softly.</Hint></div>
    </Card>
  );
}

/* ------------------------------------------------------------ The 6 weeks */

function Weeks({ week, d, setD }: { week: number; d: Data; setD: (d: Data) => void }) {
  const [open, setOpen] = useState(week);
  const w = WEEKS[open];
  const body = (
    <div className="flex flex-col gap-5">
      <Card tone="soft">
        <p className="text-[12.5px] font-semibold tracking-[0.06em] text-primary uppercase">Week {open + 1} · Lesson</p>
        <h3 className="mt-1 text-[19.5px] font-bold">{w.title}</h3>
        <p className="mt-2 text-[14px] leading-7">{w.lesson}</p>
        <div className="mt-4 flex gap-2.5 rounded-[var(--radius-md)] bg-surface p-3.5 text-[14px]"><Icon name="check" size={18} strokeWidth={2.4} className="mt-0.5 shrink-0 text-primary" /><span><b>This week:</b> {w.practice}</span></div>
      </Card>
      {open === 1 && <BreathePractice />}
      {open === 2 && <ThoughtRecord thoughts={d.thoughts} onSave={(t) => setD({ ...d, thoughts: [...d.thoughts, t].slice(-20) })} />}
      {open === 3 && <AttentionExercise volume={d.volume} />}
      {open === 4 && <SleepTips done={d.sleep} onToggle={(t) => setD({ ...d, sleep: d.sleep.includes(t) ? d.sleep.filter((x) => x !== t) : [...d.sleep, t] })} />}
      {open === 5 && <BadDayPlan plan={d.plan} onChange={(plan) => setD({ ...d, plan })} />}
    </div>
  );
  return (
    <section>
      <p className="mb-2 text-[12.5px] font-semibold text-muted">Your 6 weeks</p>
      <div className="mb-4 grid grid-cols-6 gap-1.5" role="tablist" aria-label="Weeks">
        {WEEKS.map((x, i) => (
          <button key={x.title} type="button" role="tab" aria-selected={open === i} disabled={i > week} onClick={() => setOpen(i)}
            className={`h-11 rounded-[var(--radius-md)] border text-[14px] font-bold disabled:opacity-40 ${open === i ? "border-primary bg-primary text-white" : "border-line-strong bg-surface"}`}>{i + 1}</button>
        ))}
      </div>
      {open === 0 ? body : <PlusGate what={`Week ${open + 1} of Tinnitus Relief`}>{body}</PlusGate>}
    </section>
  );
}

function BreathePractice() {
  const [running, setRunning] = useState(false);
  return (
    <Card tone="dark" className="flex flex-col items-center">
      <p className="mb-2 self-start text-[15.5px] font-bold">3 minutes of slow breathing</p>
      <Breather pattern="slow" totalSeconds={180} running={running} dark color="#3C82D0" onDone={() => setRunning(false)} />
      <Button className="mt-4 w-full" onClick={() => { if (!running) stopScape(1); setRunning(!running); }}>{running ? "Stop" : "Start"}</Button>
    </Card>
  );
}

function ThoughtRecord({ thoughts, onSave }: { thoughts: Data["thoughts"]; onSave: (t: Data["thoughts"][number]) => void }) {
  const [pick, setPick] = useState<number | null>(null);
  const [mine, setMine] = useState("");
  const t = pick === null ? null : THOUGHTS[pick];
  return (
    <Card>
      <StepTitle title="Catch a thought" sub="Which worry comes up most for you?" />
      <Choices label="Worrying thought" value={pick === null ? null : String(pick)} onChange={(v) => { setPick(Number(v)); setMine(THOUGHTS[Number(v)].better); }}
        options={THOUGHTS.map((x, i) => ({ value: String(i), label: `“${x.worry}”` }))} />
      {t && (
        <>
          <label htmlFor="tin-better" className="mt-5 block text-sm font-semibold">A kinder, truer answer. Make it your own:</label>
          <textarea id="tin-better" value={mine} onChange={(e) => setMine(e.target.value)} rows={3}
            className="mt-1.5 w-full rounded-[var(--radius-md)] border border-line-strong bg-surface p-3 text-[14px] leading-6" />
          <Button className="mt-3 w-full" icon="check" disabled={!mine.trim()} onClick={() => { onSave({ worry: t.worry, better: mine.trim() }); setPick(null); setMine(""); }}>Save this answer</Button>
        </>
      )}
      {thoughts.length > 0 && (
        <div className="mt-5">
          <p className="text-[14px] font-bold">Your answers</p>
          <ul className="mt-2 flex flex-col gap-2.5">
            {thoughts.slice().reverse().map((x, i) => <li key={i} className="rounded-[var(--radius-md)] bg-surface-2 p-3 text-[13px] leading-6"><span className="text-muted line-through">{x.worry}</span><br /><b>{x.better}</b></li>)}
          </ul>
        </div>
      )}
    </Card>
  );
}

/** The guided 2-minute attention exercise: the voice moves your attention around, over soft rain. */
const ATT_STEPS: { cue: string; secs: number; show: string }[] = [
  { cue: "att-start", secs: 10, show: "Get comfortable" },
  { cue: "att-tin", secs: 15, show: "Notice the tinnitus" },
  { cue: "att-rain", secs: 20, show: "Listen to the rain" },
  { cue: "att-breath", secs: 20, show: "Notice your breathing" },
  { cue: "att-body", secs: 20, show: "Feel your feet and hands" },
  { cue: "att-tin2", secs: 15, show: "Back to the tinnitus" },
  { cue: "att-rain2", secs: 15, show: "And away, to the rain" },
  { cue: "att-wide", secs: 20, show: "Take in everything" },
  { cue: "att-end", secs: 9, show: "Well done" },
];

function AttentionExercise({ volume }: { volume: number }) {
  const [step, setStep] = useState(-1);
  useEffect(() => {
    if (step < 0) return;
    if (step >= ATT_STEPS.length) { stopScape(6); return; }
    void say(ATT_STEPS[step].cue);
    const t = setTimeout(() => setStep(step + 1), ATT_STEPS[step].secs * 1000);
    return () => clearTimeout(t);
  }, [step]);
  useEffect(() => () => stopScape(1), []);
  const running = step >= 0 && step < ATT_STEPS.length;
  const start = () => { playScape("rain", Math.max(0.25, volume)); setStep(0); };
  return (
    <Card tone="dark">
      <p className="text-[15.5px] font-bold">The 2-minute attention exercise</p>
      <p className="mt-1 text-[13px] leading-6 text-white/75">A voice guides your attention from the tinnitus, to the rain, to your breath and body, and back. Use headphones if you can.</p>
      <div className="my-6 flex min-h-[110px] flex-col items-center justify-center text-center" aria-live="polite">
        {running ? (
          <>
            <p className="text-[12.5px] font-semibold text-white/60">{step + 1} of {ATT_STEPS.length}</p>
            <p className="mt-1 text-[24.5px] leading-tight font-bold">{ATT_STEPS[step].show}</p>
          </>
        ) : step >= ATT_STEPS.length ? <p className="text-[20.5px] font-bold">Done. Come back tomorrow.</p> : <Icon name="ear" size={56} strokeWidth={1.6} className="text-white/70" />}
      </div>
      {running && <div className="mb-4"><Progress value={step / ATT_STEPS.length} /></div>}
      <Button className="w-full" onClick={() => { if (running) { setStep(-1); stopScape(1.5); } else start(); }}>{running ? "Stop" : step >= ATT_STEPS.length ? "Do it again" : "Start"}</Button>
      <div className="mt-3 flex justify-center"><SoundToggle dark /></div>
    </Card>
  );
}

function SleepTips({ done, onToggle }: { done: string[]; onToggle: (t: string) => void }) {
  return (
    <Card>
      <StepTitle title="Tonight's checklist" sub="Tick what you'll try. Use the calming sounds above with the timer." />
      <ul className="flex flex-col gap-2">
        {SLEEP_TIPS.map((t) => (
          <li key={t}>
            <button type="button" aria-pressed={done.includes(t)} onClick={() => onToggle(t)} className="flex min-h-[48px] w-full items-center gap-3 rounded-[var(--radius-md)] border border-line-strong bg-surface px-3.5 text-left text-[14px]">
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${done.includes(t) ? "border-primary bg-primary text-white" : "border-line-strong"}`}>{done.includes(t) && <Icon name="check" size={14} strokeWidth={3} />}</span>{t}
            </button>
          </li>
        ))}
      </ul>
      <a href="/tools/sleep-reset" className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary">Still sleeping badly? Try Sleep Reset<Icon name="arrowRight" size={16} strokeWidth={2.4} /></a>
    </Card>
  );
}

function BadDayPlan({ plan, onChange }: { plan: Data["plan"]; onChange: (p: Data["plan"]) => void }) {
  const flip = (list: string[], v: string) => list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
  return (
    <Card>
      <StepTitle title="My plan for bad days" sub="Bad days happen, and they pass. Choose what sets yours off, and what helps." />
      <p className="mb-2 text-sm font-semibold">What makes it worse for me</p>
      <Chips label="Triggers" values={plan.triggers} onToggle={(v) => onChange({ ...plan, triggers: flip(plan.triggers, v) })} options={BAD_DAY_TRIGGERS.map((t) => ({ value: t, label: t }))} />
      <p className="mt-5 mb-2 text-sm font-semibold">What helps me</p>
      <Chips label="What helps" values={plan.helps} onToggle={(v) => onChange({ ...plan, helps: flip(plan.helps, v) })} options={BAD_DAY_HELPS.map((t) => ({ value: t, label: t }))} />
      {plan.helps.length > 0 && (
        <div className="mt-5 rounded-[var(--radius-lg)] bg-[#E6F0FB] p-4 text-[14px] leading-6">
          <p className="font-bold">On a bad day, I will:</p>
          <ul className="mt-1 list-disc pl-5">{plan.helps.map((h) => <li key={h}>{h}</li>)}</ul>
          <p className="mt-2 text-[13px] text-muted">And remind myself: it&rsquo;s a bad day, not a bad future. It will settle.</p>
        </div>
      )}
    </Card>
  );
}
