"use client";
import { useCallback, useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/buttons";
import { Breather, Card, Choices, Hint, PATTERNS, SavedHere, Stat, StepTitle } from "@/components/tools/ui";
import { PulseReader } from "@/components/tools/pulse-reader";
import { today, useToolState } from "@/lib/tools/store";

type Step = "intro" | "before" | "breathe" | "after" | "result";
interface Session { day: string; before: number; after: number; pattern: string }

const MINUTES = [{ value: "60", label: "1 min" }, { value: "120", label: "2 min" }, { value: "180", label: "3 min" }] as const;

export function CalmMeter() {
  const [step, setStep] = useState<Step>("intro");
  const [before, setBefore] = useState<number | null>(null);
  const [after, setAfter] = useState<number | null>(null);
  const [pattern, setPattern] = useState<"slow" | "sigh">("slow");
  const [secs, setSecs] = useState<"60" | "120" | "180">("120");
  const [running, setRunning] = useState(false);
  const [data, setData, , reset] = useToolState<{ sessions: Session[] }>("calm-meter", { sessions: [] });

  const gotBefore = useCallback((b: number) => { setBefore(b); setStep("breathe"); }, []);
  const gotAfter = useCallback((a: number) => {
    setAfter(a);
    setStep("result");
    setData((d) => ({ sessions: [...d.sessions, { day: today(), before: before ?? a, after: a, pattern }].slice(-30) }));
  }, [before, pattern, setData]);

  if (step === "before") return (
    <div>
      <StepTitle step="Step 1 of 3" title="First, your pulse now" />
      <PulseReader label="Measure your resting pulse" onResult={gotBefore} />
    </div>
  );

  if (step === "breathe") return (
    <div>
      <StepTitle step="Step 2 of 3" title={running ? PATTERNS[pattern].name : "Now, breathe slowly"} sub={running ? undefined : <>Your pulse: <b className="text-ink">{before} beats a minute</b>. Pick a way to breathe.</>} />
      {!running && (
        <div className="mb-5 flex flex-col gap-4">
          <Choices label="Breathing" value={pattern} onChange={setPattern} options={[
            { value: "slow", label: PATTERNS.slow.name, sub: PATTERNS.slow.sub, icon: "wind" },
            { value: "sigh", label: PATTERNS.sigh.name, sub: PATTERNS.sigh.sub, icon: "lungs" },
          ]} />
          <Choices label="How long" cols={3} value={secs} onChange={setSecs} options={MINUTES.map((m) => ({ ...m }))} />
        </div>
      )}
      <div className="rounded-[var(--radius-xl)] bg-[#161B22] px-4 py-8">
        <Breather pattern={pattern} totalSeconds={Number(secs)} running={running} dark color="#5B7FBF" onDone={() => { setRunning(false); setStep("after"); }} />
      </div>
      <div className="mt-5">
        {running
          ? <Button variant="secondary" className="w-full" onClick={() => { setRunning(false); setStep("after"); }}>I&rsquo;m done, measure again</Button>
          : <Button className="w-full" icon="play" onClick={() => setRunning(true)}>Start breathing</Button>}
      </div>
      {!running && <p className="mt-3 text-center text-[12.5px] text-subtle">Your phone buzzes gently when it&rsquo;s time to switch.</p>}
    </div>
  );

  if (step === "after") return (
    <div>
      <StepTitle step="Step 3 of 3" title="Well done. Measure again." sub="Same finger, same way. This shows what the breathing did." />
      <PulseReader label="Measure your pulse after breathing" onResult={gotAfter} />
    </div>
  );

  if (step === "result" && before && after) {
    const drop = before - after;
    const good = drop >= 3;
    return (
      <div className="flex flex-col gap-4">
        <Card tone={good ? "soft" : "white"} className={good ? "!bg-good-bg" : ""}>
          <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-good-text"><Icon name="check" size={16} strokeWidth={2.6} />{good ? "Your body calmed down" : "Done"}</p>
          <h2 className="mt-2 text-[26.5px] leading-tight font-bold">{good ? <>Your heart slowed by <span className="text-primary">{drop} beats</span> a minute.</> : "Your pulse stayed about the same."}</h2>
          <p className="mt-2 text-[14px] leading-6 text-muted">{good
            ? "That's your body switching from 'alert' to 'rest'. The more you practise, the faster it happens."
            : "That's normal, especially if your pulse was already calm. Slow breathing still helps your body rest. Try 3 minutes next time."}</p>
        </Card>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Before" value={before} sub="beats a minute" />
          <Stat label="After" value={after} sub="beats a minute" tone={good ? "good" : "plain"} />
        </div>
        <History sessions={data.sessions} />
        <Button icon="refresh" onClick={() => { setBefore(null); setAfter(null); setStep("before"); }}>Do it again</Button>
        <SavedHere onClear={reset} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card tone="dark" className="!bg-[#161B22]">
        <ol className="flex flex-col gap-4">
          {[["heart", "Measure your pulse", "Tap along with your heartbeat for 15 seconds."], ["wind", "Breathe slowly", "Follow the circle for 2 minutes."], ["gauge", "Measure again", "See how much your heart slowed."]].map(([icon, t, s], i) => (
            <li key={t} className="flex items-center gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#8FD3BF]"><Icon name={icon as "heart"} size={22} strokeWidth={2} /></span>
              <div><p className="text-[12.5px] font-semibold text-white/60">Step {i + 1}</p><p className="text-[15.5px] leading-tight font-semibold text-white">{t}</p><p className="text-[13px] text-white/70">{s}</p></div>
            </li>
          ))}
        </ol>
      </Card>
      <Button icon="play" onClick={() => setStep("before")}>Start</Button>
      {data.sessions.length > 0 && <History sessions={data.sessions} />}
      <Hint icon="clock" title="Best time to try it">When you feel tense, before a hard conversation, or before bed.</Hint>
    </div>
  );
}

function History({ sessions }: { sessions: Session[] }) {
  if (sessions.length < 2) return null;
  const last = sessions.slice(-7);
  const avg = Math.round(sessions.reduce((s, x) => s + (x.before - x.after), 0) / sessions.length);
  const max = Math.max(...last.flatMap((s) => [s.before, s.after]));
  const min = Math.min(...last.flatMap((s) => [s.before, s.after])) - 8;
  return (
    <Card>
      <div className="flex items-baseline justify-between"><h3 className="text-[15.5px] font-bold">Your sessions</h3><p className="text-[13px] text-muted">Average drop <b className="text-ink">{avg}</b></p></div>
      <div className="mt-4 flex h-[120px] items-end gap-2" aria-label="Pulse before and after each session">
        {last.map((s, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-[96px] w-full items-end justify-center gap-1">
              <span className="w-1/3 rounded-t-[6px] bg-coral/40" style={{ height: `${((s.before - min) / (max - min)) * 100}%` }} title={`Before ${s.before}`} />
              <span className="w-1/3 rounded-t-[6px] bg-primary" style={{ height: `${((s.after - min) / (max - min)) * 100}%` }} title={`After ${s.after}`} />
            </div>
            <span className="text-[11px] text-subtle">{s.day.slice(8)}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 flex gap-4 text-[12px] text-muted"><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-coral/40" />Before</span><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" />After</span></p>
    </Card>
  );
}
