"use client";
import { useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Button } from "@/components/buttons";
import { Card, Choices, Hint, PlusGate, Progress, SavedHere, StepTitle } from "@/components/tools/ui";
import { addDays, daysBetween, today, useToolState } from "@/lib/tools/store";
import { bedtime, firstWindow, hm, nextWindow, nightStats, weekStats, type Night } from "@/lib/tools/sleep";

interface Data { nights: Night[]; wake: string | null; window: number | null; windowStart: string | null; weeks: { start: string; window: number; efficiency: number }[] }

const RULES: [IconName, string, string][] = [
  ["clock", "Same wake-up time, every day", "Even on Saturday. Even after a bad night. This sets your body clock."],
  ["moon", "Bed only when sleepy, and not before your bedtime", "Tired isn't the same as sleepy. Wait for heavy eyes."],
  ["walk", "Can't sleep after 20 minutes? Get up.", "Sit somewhere dim and do something boring. Go back when sleepy."],
  ["couch", "Bed is for sleep only", "No phone, TV or work in bed, so your brain links bed with sleep."],
  ["sun", "No naps, or 20 minutes before 3pm", "Naps steal tonight's sleep."],
];
const NAIJA: [IconName, string][] = [
  ["wind", "Hot room? A cool shower before bed and a fan pointed at you, not the ceiling."],
  ["mic", "Generator or church noise? Foam earplugs cost under ₦1,000 and work."],
  ["eye", "Light when NEPA brings power? An eye mask helps."],
  ["veg", "Finish heavy food like eba or pounded yam 3 hours before bed."],
  ["glass", "No coffee, Coke or energy drinks after 2pm."],
];

const todayNight = (): Night => ({ day: addDays(today(), -1), bed: "23:00", up: "06:00", latency: 30, wakeMins: 20, quality: 3 });

export function SleepReset() {
  const [d, setD, ready, reset] = useToolState<Data>("sleep-reset", { nights: [], wake: null, window: null, windowStart: null, weeks: [] });
  if (!ready) return <div className="h-60 animate-pulse rounded-[var(--radius-xl)] bg-surface-2" />;

  const logged = d.nights.some((n) => n.day === addDays(today(), -1));
  const saveNight = (n: Night) => setD({ ...d, nights: [...d.nights.filter((x) => x.day !== n.day), n].sort((a, b) => a.day.localeCompare(b.day)) });

  // Phase 1: one week of the sleep diary (free).
  if (!d.window) {
    const ws = weekStats(d.nights.slice(-7));
    return (
      <div className="flex flex-col gap-5">
        <Card tone="soft"><p className="text-[14px] leading-6"><b>Week 0: Your sleep diary.</b> Each morning, take 30 seconds to note how you slept. After 5 nights, we work out your personal sleep window.</p></Card>
        <Progress value={Math.min(1, d.nights.length / 5)} label={`${Math.min(d.nights.length, 5)} of 5 nights logged`} />
        {!logged ? <DiaryForm onSave={saveNight} /> : <Hint icon="check" title="Last night is logged">Come back tomorrow morning.</Hint>}
        {ws && <DiaryStats ws={ws} />}
        {d.nights.length >= 5 && ws && <SetWindow avgAsleep={ws.asleep} onSet={(wake, window) => setD({ ...d, wake, window, windowStart: today(), weeks: [{ start: today(), window, efficiency: ws.efficiency }] })} />}
        <Rules />
        <SavedHere onClear={reset} />
      </div>
    );
  }

  // Phase 2: the sleep window, adjusted each week (week 1 free, then Plus).
  const week = Math.floor(daysBetween(d.windowStart!, today()) / 7) + 1;
  const current = d.weeks[d.weeks.length - 1];
  const reviewDue = daysBetween(current.start, today()) >= 7;
  const recent = weekStats(d.nights.filter((n) => n.day >= current.start));
  const review = () => {
    const eff = recent?.efficiency ?? 0.85;
    const w = nextWindow(d.window!, eff);
    setD({ ...d, window: w, weeks: [...d.weeks, { start: today(), window: w, efficiency: eff }] });
  };

  const body = (
    <div className="flex flex-col gap-5">
      <div className="rounded-[var(--radius-xl)] bg-[#1D2A4D] p-6 text-white">
        <p className="text-[12.5px] font-semibold tracking-[0.06em] text-white/60 uppercase">Week {Math.min(week, 6)} of 6 · Your sleep window</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <div><p className="text-[12.5px] text-white/70">Go to bed</p><p className="tabular font-display text-[38.5px] leading-none font-bold">{bedtime(d.wake!, d.window!)}</p></div>
          <Icon name="arrowRight" size={24} strokeWidth={2} className="text-white/40" />
          <div className="text-right"><p className="text-[12.5px] text-white/70">Get up</p><p className="tabular font-display text-[38.5px] leading-none font-bold">{d.wake}</p></div>
        </div>
        <p className="mt-4 text-[13px] leading-6 text-white/80">{hm(d.window!)} in bed. It may feel short at first. That&rsquo;s the point: it makes your sleep deeper, then we add time back.</p>
      </div>
      {reviewDue && (
        <Card tone="sun">
          <h3 className="text-[16.5px] font-bold">Week {d.weeks.length} done. Let&rsquo;s review.</h3>
          {recent && <p className="mt-1 text-[14px]">You slept {Math.round(recent.efficiency * 100)}% of your time in bed. {recent.efficiency >= 0.9 ? "Great: we'll add 15 minutes." : recent.efficiency < 0.85 ? "We'll tighten the window by 15 minutes to deepen your sleep." : "Good: keep the same window for one more week."}</p>}
          <Button className="mt-3 w-full" onClick={review}>Update my window</Button>
        </Card>
      )}
      {!logged ? <DiaryForm onSave={saveNight} /> : <Hint icon="check" title="Last night is logged">See you tomorrow morning.</Hint>}
      {recent && <DiaryStats ws={recent} />}
      <Rules />
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      {week <= 1 ? body : <PlusGate what={`Week ${week} of Sleep Reset`}>{body}</PlusGate>}
      <SavedHere onClear={reset} />
    </div>
  );
}

function DiaryForm({ onSave }: { onSave: (n: Night) => void }) {
  const [n, setN] = useState<Night>(todayNight);
  const s = nightStats(n);
  const timeCls = "h-[52px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-1 text-center font-display text-[16.5px] font-bold";
  return (
    <Card>
      <StepTitle step="Good morning" title="How did you sleep last night?" />
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Got into bed<input type="time" value={n.bed} onChange={(e) => setN({ ...n, bed: e.target.value })} className={`mt-1.5 ${timeCls}`} /></label>
        <label className="text-sm font-semibold">Got out of bed<input type="time" value={n.up} onChange={(e) => setN({ ...n, up: e.target.value })} className={`mt-1.5 ${timeCls}`} /></label>
      </div>
      <p className="mt-5 mb-2 text-sm font-semibold">How long to fall asleep?</p>
      <Choices label="Time to fall asleep" cols={3} value={String(n.latency)} onChange={(v) => setN({ ...n, latency: Number(v) })} options={[{ value: "10", label: "Quick" }, { value: "30", label: "30 min" }, { value: "60", label: "1 hr+" }]} />
      <p className="mt-5 mb-2 text-sm font-semibold">Awake in the night, in total?</p>
      <Choices label="Awake in the night" cols={3} value={String(n.wakeMins)} onChange={(v) => setN({ ...n, wakeMins: Number(v) })} options={[{ value: "0", label: "None" }, { value: "20", label: "20 min" }, { value: "60", label: "1 hr+" }]} />
      <p className="mt-5 mb-2 text-sm font-semibold">How rested do you feel?</p>
      <div className="flex gap-2" role="radiogroup" aria-label="How rested">
        {[1, 2, 3, 4, 5].map((q) => <button key={q} type="button" role="radio" aria-checked={n.quality === q} onClick={() => setN({ ...n, quality: q })} className={`flex h-12 flex-1 items-center justify-center rounded-[var(--radius-md)] border text-[15.5px] font-bold ${n.quality === q ? "border-primary bg-primary text-white" : "border-line-strong bg-surface"}`}>{q}</button>)}
      </div>
      <div className="mt-1 flex justify-between text-[12px] text-subtle"><span>Exhausted</span><span>Fully rested</span></div>
      <p className="mt-4 rounded-[var(--radius-md)] bg-surface-2 p-3 text-[13px]">About <b>{hm(s.asleep)}</b> asleep out of {hm(s.inBed)} in bed.</p>
      <Button className="mt-4 w-full" icon="check" onClick={() => onSave(n)}>Save last night</Button>
    </Card>
  );
}

function DiaryStats({ ws }: { ws: NonNullable<ReturnType<typeof weekStats>> }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {[["Asleep", hm(ws.asleep)], ["In bed", hm(ws.inBed)], ["Sleep score", `${Math.round(ws.efficiency * 100)}%`]].map(([l, v]) => (
        <div key={l} className="rounded-[var(--radius-lg)] border border-line bg-surface p-3"><p className="text-[12px] font-semibold text-muted">{l}</p><p className="tabular mt-1 font-display text-[17.5px] font-bold">{v}</p></div>
      ))}
      <p className="col-span-3 text-[12px] text-subtle">Average a night. Sleep score is the share of time in bed spent asleep; 85% or more is good.</p>
    </div>
  );
}

function SetWindow({ avgAsleep, onSet }: { avgAsleep: number; onSet: (wake: string, window: number) => void }) {
  const [wake, setWake] = useState("06:00");
  const w = firstWindow(avgAsleep);
  return (
    <Card tone="sun">
      <h3 className="text-[18.5px] font-bold">Your diary is ready</h3>
      <p className="mt-1 text-[14px] leading-6">You sleep about <b>{hm(avgAsleep)}</b> a night. Your window starts at <b>{hm(w)}</b> in bed.</p>
      <label className="mt-4 block text-sm font-semibold">What time must you get up every day?
        <input type="time" value={wake} onChange={(e) => setWake(e.target.value)} className="mt-1.5 h-[52px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-3 text-center font-display text-[20.5px] font-bold" />
      </label>
      <p className="mt-3 text-[14px]">So your bedtime is <b>{bedtime(wake, w)}</b>.</p>
      <Button className="mt-4 w-full" iconRight="arrowRight" onClick={() => onSet(wake, w)}>Start week 1</Button>
    </Card>
  );
}

function Rules() {
  return (
    <details className="group rounded-[var(--radius-xl)] border border-line bg-surface p-5" open>
      <summary className="flex min-h-[28px] cursor-pointer list-none items-center justify-between text-[15.5px] font-bold">The 5 rules<Icon name="arrowRight" size={16} strokeWidth={2.4} className="transition-transform group-open:rotate-90" /></summary>
      <ul className="mt-4 flex flex-col gap-4">
        {RULES.map(([icon, t, s]) => <li key={t} className="flex gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lavender-soft text-[#4B3FC2]"><Icon name={icon} size={18} strokeWidth={2} /></span><div><p className="text-[14px] font-semibold">{t}</p><p className="text-[13px] leading-snug text-muted">{s}</p></div></li>)}
      </ul>
      <p className="mt-5 text-[14px] font-bold">Sleep tips for a Nigerian home</p>
      <ul className="mt-2 flex flex-col gap-2">{NAIJA.map(([icon, t]) => <li key={t} className="flex gap-2.5 text-[13px] leading-snug"><Icon name={icon} size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-primary" />{t}</li>)}</ul>
    </details>
  );
}
