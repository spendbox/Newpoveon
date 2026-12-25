"use client";
import { useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Button } from "@/components/buttons";
import { Breather, Card, Chips, Hint, PlusGate, SavedHere, StepTitle, Stepper } from "@/components/tools/ui";
import { addDays, daysBetween, today, useToolState } from "@/lib/tools/store";

interface Data { perDay: number | null; packPrice: number | null; quitDay: string | null; reasons: string[]; cravings: { day: string; beat: boolean }[]; slips: string[] }

const REASONS = ["My health", "My children", "My partner", "Save money", "Breathe better", "Smell fresh", "My faith", "Live longer"];
const TIMELINE: [number, string][] = [
  [0, "20 minutes: your heart rate and blood pressure start to drop."],
  [1, "1 day: carbon monoxide leaves your blood. More oxygen reaches your heart."],
  [3, "3 days: breathing feels easier. Cravings peak, then start to fade."],
  [14, "2 weeks: blood flow and lung function improve."],
  [30, "1 month: less coughing and shortness of breath."],
  [365, "1 year: your risk of heart disease is about half that of a smoker."],
];
const MESSAGES = [
  "Day 1. Cravings are strongest in the first days. Each one passes in about 5 minutes. You can do 5 minutes.",
  "Day 2. Drink lots of water today. It helps flush out the nicotine and gives your hands something to do.",
  "Day 3. This is usually the hardest day. After today, it gets easier. Use the craving helper as often as you need.",
  "Day 4. Notice your mornings. Is your cough a bit lighter? Your body is already repairing.",
  "Day 5. Avoid your old smoking spots today: the beer parlour, the break with smoker friends. Just for now.",
  "Day 6. Your taste is coming back. Enjoy a good meal tonight.",
  "Day 7. One week. That's huge. Count your money saved, then buy yourself something small.",
];
const DS: [IconName, string, string][] = [
  ["clock", "Delay", "Wait it out. The craving will pass in about 5 minutes."],
  ["wind", "Deep breathe", "Breathe with the circle below."],
  ["glass", "Drink water", "Sip a full glass, slowly."],
  ["walk", "Do something", "Walk, chew gum, call a friend, wash your hands."],
];

const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;

export function QuitCoach() {
  const [d, setD, ready, reset] = useToolState<Data>("quit-coach", { perDay: 10, packPrice: 2500, quitDay: null, reasons: [], cravings: [], slips: [] });
  const [craving, setCraving] = useState(false);
  const [pick, setPick] = useState(addDays(today(), 3));
  if (!ready) return <div className="h-60 animate-pulse rounded-[var(--radius-xl)] bg-surface-2" />;

  if (craving) return <Craving onDone={(beat) => { setD({ ...d, cravings: [...d.cravings, { day: today(), beat }] }); setCraving(false); }} />;

  if (!d.quitDay) return (
    <div className="flex flex-col gap-5">
      <StepTitle title="Set up your quit plan" sub="People who set a date and get support are much more likely to stop for good." />
      <div className="grid grid-cols-2 gap-3">
        <Stepper id="per" label="Sticks a day" value={d.perDay} onChange={(perDay) => setD({ ...d, perDay })} min={1} max={60} />
        <Stepper id="price" label="Price of a pack" value={d.packPrice} onChange={(packPrice) => setD({ ...d, packPrice })} min={100} max={20000} step={100} unit="₦" />
      </div>
      {d.perDay && d.packPrice ? <Card tone="sun"><p className="text-[14px]">Smoking costs you about <b className="font-display text-[18.5px]">{naira((d.perDay / 20) * d.packPrice * 365)}</b> a year.</p></Card> : null}
      <div><p className="mb-2 text-[15px] font-semibold">Why do you want to stop?</p><Chips label="Reasons" values={d.reasons} onToggle={(r) => setD({ ...d, reasons: d.reasons.includes(r) ? d.reasons.filter((x) => x !== r) : [...d.reasons, r] })} options={REASONS.map((r) => ({ value: r, label: r }))} /></div>
      <label className="block text-[15px] font-semibold">Your quit day
        <span className="mt-0.5 block text-[13px] font-normal text-muted">Pick a day in the next 2 weeks. Not a stressful one.</span>
        <input type="date" value={pick} min={today()} max={addDays(today(), 14)} onChange={(e) => setPick(e.target.value)} className="mt-2 h-[52px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-3 text-[15.5px] font-semibold" />
      </label>
      <Button icon="check" disabled={!d.perDay || !d.packPrice} onClick={() => setD({ ...d, quitDay: pick })}>Set my quit day</Button>
    </div>
  );

  const days = daysBetween(d.quitDay, today());
  const before = days < 0;
  const sinceSlip = d.slips.length ? Math.max(0, daysBetween(d.slips.at(-1)!, today())) : days;
  const saved = Math.max(0, days) * ((d.perDay ?? 0) / 20) * (d.packPrice ?? 0);
  const notSmoked = Math.max(0, days) * (d.perDay ?? 0);
  const beaten = d.cravings.filter((c) => c.beat).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-[var(--radius-xl)] bg-[#3A1A12] p-6 text-white">
        {before ? (
          <><p className="text-[13px] font-semibold text-white/70">Your quit day is in</p><p className="mt-1 font-display text-[54.5px] leading-none font-bold">{-days} day{days === -1 ? "" : "s"}</p><p className="mt-3 text-[14px] leading-6 text-white/80">Before then: tell a friend, remove lighters and ashtrays, and plan what you&rsquo;ll do instead after meals.</p></>
        ) : (
          <><p className="text-[13px] font-semibold text-white/70">Smoke-free for</p><p className="mt-1 font-display text-[54.5px] leading-none font-bold">{sinceSlip} day{sinceSlip === 1 ? "" : "s"}</p>
            <div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-[var(--radius-lg)] bg-white/10 p-3"><p className="text-[12px] text-white/70">Money saved</p><p className="font-display text-[20.5px] font-bold text-[#FFD166]">{naira(saved)}</p></div><div className="rounded-[var(--radius-lg)] bg-white/10 p-3"><p className="text-[12px] text-white/70">Sticks not smoked</p><p className="font-display text-[20.5px] font-bold">{notSmoked}</p></div></div></>
        )}
      </div>

      <button type="button" onClick={() => setCraving(true)} className="flex min-h-[72px] items-center justify-center gap-3 rounded-[var(--radius-xl)] bg-coral text-[18.5px] font-bold text-white shadow-[0_12px_32px_-12px_#ff6b4a] active:scale-[.98]">
        <Icon name="smoke" size={26} strokeWidth={2} />I have a craving
      </button>
      {d.cravings.length > 0 && <p className="-mt-2 text-center text-[13px] text-muted"><b className="text-ink">{beaten}</b> craving{beaten === 1 ? "" : "s"} beaten so far</p>}

      {d.reasons.length > 0 && <Card tone="sun"><p className="text-[13px] font-semibold text-check-text">Remember why</p><p className="mt-1 text-[16.5px] font-bold">{d.reasons.join(" · ")}</p></Card>}

      <PlusGate what="Daily messages and your health timeline" compact>
        <div className="flex flex-col gap-4">
          {!before && <Card><p className="text-[12.5px] font-semibold tracking-[0.06em] text-primary uppercase">Today&rsquo;s message</p><p className="mt-2 text-[15px] leading-7">{MESSAGES[Math.min(days, MESSAGES.length - 1)] ?? MESSAGES[6]}</p>{days >= 7 && <p className="mt-2 text-[13px] text-muted">Keep going. Every smoke-free day adds up.</p>}</Card>}
          <Card>
            <h3 className="text-[15.5px] font-bold">What&rsquo;s happening in your body</h3>
            <ol className="mt-3 flex flex-col gap-3">
              {TIMELINE.map(([day, t]) => { const done = !before && days >= day; return <li key={day} className="flex gap-3"><span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${done ? "bg-primary text-white" : "border-2 border-line-strong"}`}>{done && <Icon name="check" size={12} strokeWidth={3} />}</span><p className={`text-[14px] leading-6 ${done ? "" : "text-muted"}`}>{t}</p></li>; })}
            </ol>
          </Card>
        </div>
      </PlusGate>

      {!before && <button type="button" onClick={() => setD({ ...d, slips: [...d.slips, today()] })} className="min-h-[44px] text-[14px] font-semibold text-muted underline">I smoked today</button>}
      {d.slips.at(-1) === today() && <Hint icon="heart" title="A slip isn't a fall">Most people slip before they stop for good. Don&rsquo;t buy a pack. Start again right now. Your money and days still count.</Hint>}
      <SavedHere onClear={reset} />
    </div>
  );
}

function Craving({ onDone }: { onDone: (beat: boolean) => void }) {
  const [running, setRunning] = useState(true);
  return (
    <div className="flex flex-col gap-4">
      <StepTitle title="This will pass. Give it 2 minutes." sub="Do the 4 Ds while you breathe." />
      <div className="grid grid-cols-2 gap-2">
        {DS.map(([icon, t, s]) => <div key={t} className="rounded-[var(--radius-lg)] border border-line bg-surface p-3"><Icon name={icon} size={20} strokeWidth={2} className="text-act-text" /><p className="mt-1.5 text-[14px] font-bold">{t}</p><p className="text-[12.5px] leading-snug text-muted">{s}</p></div>)}
      </div>
      <div className="rounded-[var(--radius-xl)] bg-[#3A1A12] px-4 py-8"><Breather pattern="sigh" totalSeconds={120} running={running} dark color="#FF8A6B" onDone={() => setRunning(false)} /></div>
      <p className="text-center text-[15px] font-semibold">{running ? "Keep breathing…" : "How's the craving now?"}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button icon="check" onClick={() => onDone(true)}>It passed</Button>
        <Button variant="secondary" onClick={() => onDone(false)}>Still there</Button>
      </div>
    </div>
  );
}
