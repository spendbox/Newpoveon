"use client";
import { useState } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { Button } from "@/components/buttons";
import { Card, Hint, SavedHere } from "@/components/tools/ui";
import { addDays, today, useToolState } from "@/lib/tools/store";

type Lvl = 0 | 1 | 2;
interface Entry { day: string; sleep: Lvl; mood: Lvl; energy: Lvl; done: boolean }
const QS: { key: "sleep" | "mood" | "energy"; q: string; opts: [IconName, string][] }[] = [
  { key: "sleep", q: "How did you sleep?", opts: [["cloud", "Badly"], ["partCloud", "Okay"], ["sun", "Well"]] },
  { key: "mood", q: "How do you feel?", opts: [["rain", "Low"], ["partCloud", "Okay"], ["sun", "Good"]] },
  { key: "energy", q: "Your energy?", opts: [["drop", "Low"], ["gauge", "Medium"], ["run", "High"]] },
];

/** One small thing for today, from the three answers. Lowest score wins; ties favour sleep, then mood. */
function plan(e: Pick<Entry, "sleep" | "mood" | "energy">): { icon: IconName; title: string; how: string; link?: [string, string] } {
  if (e.sleep === 0) return { icon: "sun", title: "Get 10 minutes of morning light", how: "Stand outside or by a window before 10am. It resets your body clock so you sleep better tonight. No nap after 3pm.", link: ["/tools/sleep-reset", "Sleep Reset"] };
  if (e.mood === 0) return { icon: "walk", title: "Do one small thing you used to enjoy", how: "Music, a short walk, a call to someone who makes you laugh. Action first, the better mood follows.", link: ["/tools/mood-steps", "Mood Steps"] };
  if (e.energy === 0) return { icon: "glass", title: "Water first, then a 5-minute walk", how: "Low energy is often thirst. Drink a full glass now, then step out and walk for 5 minutes." };
  if (e.mood === 1 || e.sleep === 1) return { icon: "wind", title: "Two minutes of slow breathing", how: "In for 4, out for 6. It steadies you for the day ahead.", link: ["/tools/calm-kit", "Calm Kit"] };
  return { icon: "target", title: "You're in good shape. Use it.", how: "Do the one task you've been putting off, while your energy is high." };
}

export function Morning() {
  const [d, setD, ready, reset] = useToolState<{ entries: Entry[] }>("morning", { entries: [] });
  const [ans, setAns] = useState<Partial<Record<"sleep" | "mood" | "energy", Lvl>>>({});
  if (!ready) return <div className="h-60 animate-pulse rounded-[var(--radius-xl)] bg-surface-2" />;

  const t = today();
  const todayE = d.entries.find((e) => e.day === t);
  const last14 = Array.from({ length: 14 }, (_, i) => addDays(t, i - 13));
  const done7 = last14.slice(-7).filter((day) => d.entries.some((e) => e.day === day)).length;
  const missedYesterday = !d.entries.some((e) => e.day === addDays(t, -1)) && d.entries.length > 0;

  const strip = (
    <Card>
      <div className="flex items-baseline justify-between"><h3 className="text-[15px] font-bold">Your last 2 weeks</h3><p className="text-[13px] text-muted"><b className="text-ink">{done7}</b> of the last 7 days</p></div>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {last14.map((day) => { const e = d.entries.find((x) => x.day === day); return <span key={day} title={day} className={`flex aspect-square items-center justify-center rounded-[10px] text-[12px] font-semibold ${e?.done ? "bg-primary text-white" : e ? "bg-primary-soft text-primary" : day === t ? "border-2 border-dashed border-line-strong text-subtle" : "bg-surface-2 text-subtle"}`}>{Number(day.slice(8))}</span>; })}
      </div>
      <p className="mt-3 text-[12.5px] text-muted">Missed a day? No problem. The rule is: never miss twice.</p>
    </Card>
  );

  if (todayE) {
    const p = plan(todayE);
    return (
      <div className="flex flex-col gap-4">
        <Card className={todayE.done ? "!bg-good-bg" : "!bg-sun-soft"}>
          <p className="text-[12.5px] font-semibold tracking-[0.06em] uppercase text-check-text">{todayE.done ? "Done for today" : "Your 2 minutes today"}</p>
          <div className="mt-3 flex gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface text-check-text"><Icon name={p.icon} size={24} strokeWidth={2} /></span><div><h2 className="text-[20.5px] leading-tight font-bold">{p.title}</h2><p className="mt-1.5 text-[14px] leading-6 text-muted">{p.how}</p></div></div>
          {p.link && <Link href={p.link[0]} className="mt-3 inline-flex min-h-[44px] items-center gap-1 text-[14px] font-semibold text-primary">Open {p.link[1]}<Icon name="arrowRight" size={14} strokeWidth={2.4} /></Link>}
          {!todayE.done && <Button className="mt-3 w-full" icon="check" onClick={() => setD({ entries: d.entries.map((e) => e.day === t ? { ...e, done: true } : e) })}>I did it</Button>}
        </Card>
        {strip}
        <SavedHere onClear={reset} />
      </div>
    );
  }

  const complete = QS.every((q) => ans[q.key] !== undefined);
  return (
    <div className="flex flex-col gap-5">
      {missedYesterday && <Hint icon="heart" title="Welcome back">Yesterday got away from you. That&rsquo;s fine. Today counts.</Hint>}
      {QS.map((q) => (
        <div key={q.key}>
          <p className="mb-2 text-[15.5px] font-bold">{q.q}</p>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={q.q}>
            {q.opts.map(([icon, label], i) => {
              const on = ans[q.key] === i;
              return <button key={label} type="button" role="radio" aria-checked={on} onClick={() => setAns({ ...ans, [q.key]: i as Lvl })} className={`flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-[var(--radius-lg)] border transition active:scale-95 ${on ? "border-primary bg-primary text-white" : "border-line bg-surface"}`}><Icon name={icon} size={26} strokeWidth={2} /><span className="text-[14px] font-semibold">{label}</span></button>;
            })}
          </div>
        </div>
      ))}
      <Button disabled={!complete} iconRight="arrowRight" onClick={() => setD({ entries: [...d.entries, { day: t, sleep: ans.sleep!, mood: ans.mood!, energy: ans.energy!, done: false }].slice(-120) })}>See my plan for today</Button>
      {d.entries.length > 0 && strip}
    </div>
  );
}
