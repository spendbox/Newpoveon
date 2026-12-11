"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/buttons";
import { Card, Hint, PlusGate, SavedHere, StepTitle, Stepper, teamChat } from "@/components/tools/ui";
import { PhotoButton } from "@/components/tools/photo-button";
import { addDays, daysBetween, today, useToolState } from "@/lib/tools/store";
import { usePerson } from "@/lib/tools/person-context";
import { callName } from "@/lib/tools/people";
import { HOME_LABEL, urgent, weekAverage, type Reading } from "@/lib/tools/bp";
import type { BpReadingT } from "@/lib/tools/read-photo";

interface Data { start: string | null; readings: Reading[] }

const PREP = [
  ["clock", "No coffee, smoking or exercise for 30 minutes before"],
  ["couch", "Sit quietly for 5 minutes, back supported, feet flat"],
  ["user", "Cuff on bare upper arm, at the level of your heart"],
  ["mic", "Don't talk during the reading"],
] as const;

const slotNow = (): "am" | "pm" => (Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "numeric", hour12: false }).format(new Date())) < 14 ? "am" : "pm");
const tones = { good: "bg-good-bg text-good-text", check: "bg-check-bg text-check-text", act: "bg-act-bg text-act-text" };

export function BpWeek() {
  const [d, setD, ready, reset] = useToolState<Data>("bp-week", { start: null, readings: [] });
  const [slot, setSlot] = useState<"am" | "pm">(slotNow);
  const [sys, setSys] = useState<number | null>(null);
  const [dia, setDia] = useState<number | null>(null);
  const [pulse, setPulse] = useState<number | null>(null);
  const [alert, setAlert] = useState(false);
  const ctx = usePerson();
  const person = ctx?.person;
  const self = !person || person.id === "me";
  const name = person ? callName(person) : "you";
  const known = person?.facts.sbp && person.facts.dbp ? `${person.facts.sbp}/${person.facts.dbp}` : null;

  if (!ready) return <div className="h-60 animate-pulse rounded-[var(--radius-xl)] bg-surface-2" />;

  if (!d.start) return (
    <div className="flex flex-col gap-4">
      <Card tone="sun"><p className="text-[17px] leading-7">One reading at the clinic can be up or down by 20 points. <b>Seven days at home shows {self ? "your" : `${name}'s`} true blood pressure</b>, the number doctors trust most.</p></Card>
      {known && <Hint icon="gauge" title={`Last known: ${known}`}>From {self ? "your" : `${name}'s`} last Poveon check or tool. BP Week will show if that&apos;s the real number.</Hint>}
      <div className="grid grid-cols-3 gap-2 text-center">
        {[["7", "days"], ["2×", "a day"], ["2", "readings each"]].map(([n, l]) => <div key={l} className="rounded-[var(--radius-lg)] bg-surface p-3 border border-line"><p className="font-display text-[28px] font-bold text-primary">{n}</p><p className="text-[13px] text-muted">{l}</p></div>)}
      </div>
      <PrepList />
      <Button icon="play" onClick={() => setD({ start: today(), readings: [] })}>{self ? "Start my BP Week today" : `Start ${name}'s BP Week today`}</Button>
      <p className="text-center text-[13px] text-subtle">You need a home blood pressure monitor (upper arm). About ₦25,000 at pharmacies.</p>
    </div>
  );

  const day = daysBetween(d.start, today());
  const thisSlot = d.readings.filter((r) => r.day === today() && r.slot === slot);
  const avg = weekAverage(d.readings);
  const save = () => {
    if (!sys || !dia) return;
    const readings = [...d.readings, { day: today(), slot, sys, dia, pulse: pulse ?? undefined }];
    setD({ ...d, readings });
    // Once there's a true average, every tool uses it (Heart Age Rewind, the dashboard...).
    const week = weekAverage(readings);
    if (week?.enough) ctx?.saveFacts({ sbp: week.sys, dbp: week.dia });
    if (urgent(sys, dia)) setAlert(true);
    setSys(null); setDia(null); setPulse(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <WeekGrid start={d.start} readings={d.readings} />

      {alert && (
        <Card className="!bg-act-bg" >
          <p className="inline-flex items-center gap-2 text-[16px] font-bold text-act-text"><Icon name="alert" size={20} strokeWidth={2.4} />That reading is very high</p>
          <p className="mt-2 text-[15px] leading-6">Sit quietly for 5 minutes and measure again. If it&rsquo;s still 180/110 or higher, see a doctor today. <b>If you have chest pain, a bad headache, weakness, trouble speaking or blurred vision, call 112 now.</b></p>
          <div className="mt-3 flex gap-2"><a href="tel:112" className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-act-text font-semibold text-white"><Icon name="phone" size={18} strokeWidth={2} />Call 112</a><Button variant="secondary" className="flex-1" onClick={() => setAlert(false)}>I understand</Button></div>
        </Card>
      )}

      {day < 7 && (
        <Card>
          <div className="mb-4 flex rounded-full bg-surface-2 p-1" role="tablist" aria-label="Time of day">
            {(["am", "pm"] as const).map((s) => <button key={s} role="tab" aria-selected={slot === s} type="button" onClick={() => setSlot(s)} className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full text-[15px] font-semibold ${slot === s ? "bg-surface shadow-[var(--shadow-sm)]" : "text-muted"}`}><Icon name={s === "am" ? "sun" : "moon"} size={16} strokeWidth={2} />{s === "am" ? "Morning" : "Evening"}</button>)}
          </div>
          {thisSlot.length >= 2 ? (
            <Hint icon="check" title={`${slot === "am" ? "Morning" : "Evening"} done`}>{thisSlot.map((r) => `${r.sys}/${r.dia}`).join(" and ")}. {slot === "am" ? "See you this evening." : "See you tomorrow morning."}</Hint>
          ) : (
            <>
              <StepTitle step={`Day ${day + 1} · ${slot === "am" ? "Morning" : "Evening"}`} title={`Reading ${thisSlot.length + 1} of 2`} sub={thisSlot.length ? "Wait one minute, then measure again." : day === 0 ? "Day 1 is practice. It isn't counted, so don't worry." : undefined} />
              <PhotoButton<BpReadingT> kind="bp" label="Snap your monitor screen" className="mb-4" onResult={(r) => { if (r.systolic) setSys(r.systolic); if (r.diastolic) setDia(r.diastolic); if (r.pulse) setPulse(r.pulse); }} />
              <div className="grid grid-cols-2 gap-3">
                <Stepper id="sys" label="Top (SYS)" value={sys} onChange={setSys} min={70} max={250} unit="mmHg" />
                <Stepper id="dia" label="Bottom (DIA)" value={dia} onChange={setDia} min={40} max={150} unit="mmHg" />
              </div>
              <div className="mt-3"><Stepper id="pulse" label="Pulse (optional)" value={pulse} onChange={setPulse} min={30} max={200} unit="bpm" /></div>
              <Button className="mt-4 w-full" icon="check" disabled={!sys || !dia || sys <= (dia ?? 0)} onClick={save}>Save reading</Button>
            </>
          )}
        </Card>
      )}

      {avg && (
        <PlusGate what="Your BP Week report">
          <Report avg={avg} readings={d.readings} start={d.start} />
        </PlusGate>
      )}
      {day >= 7 && <Button variant="secondary" icon="refresh" onClick={() => setD({ start: today(), readings: [] })}>Start a new week</Button>}
      <details className="rounded-[var(--radius-lg)] bg-surface-2 p-4"><summary className="min-h-[28px] cursor-pointer text-[15px] font-semibold">How to measure properly</summary><div className="mt-3"><PrepList bare /></div></details>
      <SavedHere onClear={reset} />
    </div>
  );
}

function PrepList({ bare = false }: { bare?: boolean }) {
  return (
    <ul className={`flex flex-col gap-3 ${bare ? "" : "rounded-[var(--radius-xl)] border border-line bg-surface p-5"}`}>
      {!bare && <li className="text-[16px] font-bold">Each time you measure</li>}
      {PREP.map(([icon, text]) => <li key={text} className="flex items-center gap-3 text-[15px]"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"><Icon name={icon} size={18} strokeWidth={2} /></span>{text}</li>)}
    </ul>
  );
}

function WeekGrid({ start, readings }: { start: string; readings: Reading[] }) {
  const t = today();
  return (
    <div className="grid grid-cols-7 gap-1.5" aria-label="Your 7 days">
      {Array.from({ length: 7 }, (_, i) => {
        const day = addDays(start, i);
        const am = readings.filter((r) => r.day === day && r.slot === "am").length >= 2;
        const pm = readings.filter((r) => r.day === day && r.slot === "pm").length >= 2;
        const isToday = day === t;
        return (
          <div key={day} className={`flex flex-col items-center gap-1.5 rounded-[12px] py-2 ${isToday ? "bg-ink text-white" : "bg-surface border border-line"}`}>
            <span className={`text-[11px] font-semibold ${isToday ? "text-white/70" : "text-subtle"}`}>Day</span>
            <span className="font-display text-[17px] leading-none font-bold">{i + 1}</span>
            <span className="flex gap-1">{[am, pm].map((ok, k) => <span key={k} className={`h-2 w-2 rounded-full ${ok ? "bg-[#2FA383]" : isToday ? "bg-white/25" : "bg-line-strong"}`} />)}</span>
          </div>
        );
      })}
    </div>
  );
}

function Report({ avg, readings, start }: { avg: NonNullable<ReturnType<typeof weekAverage>>; readings: Reading[]; start: string }) {
  const L = HOME_LABEL[avg.cls];
  const text = `My BP Week result (home readings, ${avg.days} days from ${start}): average ${avg.sys}/${avg.dia} mmHg${avg.pulse ? `, pulse ${avg.pulse}` : ""}. ${L.word}. Measured with Poveon BP Week.`;
  return (
    <Card className="print:border-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold text-muted">{avg.enough ? "Your true blood pressure" : `So far (${avg.days} of 3+ days)`}</p>
          <p className="tabular mt-1 font-display text-[52px] leading-none font-bold">{avg.sys}<span className="text-subtle">/</span>{avg.dia}</p>
          <p className="mt-1 text-[13px] text-muted">mmHg average of {avg.count} readings{avg.pulse ? ` · pulse ${avg.pulse}` : ""}</p>
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[14px] font-bold ${tones[L.tone]}`}><Icon name={L.tone === "good" ? "check" : L.tone === "check" ? "warning" : "alert"} size={14} strokeWidth={2.6} />{L.word}</span>
      </div>
      <Scale sys={avg.sys} />
      <p className="mt-4 text-[15px] leading-6">{avg.enough ? L.advice : "Keep going. You need at least 3 days after day 1 for a result you can trust."}</p>
      <details className="mt-4"><summary className="min-h-[28px] cursor-pointer text-[14px] font-semibold text-primary">All {readings.length} readings</summary>
        <table className="mt-2 w-full text-left text-[14px] tabular"><thead><tr className="text-subtle"><th className="py-1 font-semibold">Day</th><th className="font-semibold">Time</th><th className="font-semibold">Reading</th><th className="font-semibold">Pulse</th></tr></thead>
          <tbody>{readings.map((r, i) => <tr key={i} className={`border-t border-line ${r.day === start ? "text-subtle" : ""}`}><td className="py-1.5">{daysBetween(start, r.day) + 1}{r.day === start ? " (practice)" : ""}</td><td>{r.slot === "am" ? "Morning" : "Evening"}</td><td className="font-semibold">{r.sys}/{r.dia}</td><td>{r.pulse ?? "–"}</td></tr>)}</tbody>
        </table>
      </details>
      <div className="mt-5 grid grid-cols-2 gap-2 print:hidden">
        <a href={teamChat(text)} target="_blank" rel="noreferrer" className="flex min-h-[50px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary text-[15px] font-semibold text-white"><Icon name="whatsapp" size={18} strokeWidth={2} />Send to team</a>
        <Button variant="secondary" icon="download" className="!px-3" onClick={() => window.print()}>Print</Button>
      </div>
    </Card>
  );
}

function Scale({ sys }: { sys: number }) {
  const pos = Math.max(0, Math.min(100, ((sys - 100) / 90) * 100));
  return (
    <div className="mt-5" aria-hidden="true">
      <div className="relative h-3 rounded-full" style={{ background: "linear-gradient(90deg,#2FA383 0%,#2FA383 27%,#FFC23D 27%,#FFC23D 39%,#FF8A6B 39%,#FF8A6B 67%,#C0392B 67%)" }}>
        <span className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-ink shadow" style={{ left: `${pos}%` }} />
      </div>
      <div className="relative mt-1.5 h-4 text-[11px] text-subtle tabular">{[100, 125, 135, 160, 190].map((v) => <span key={v} className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full" style={{ left: `${((v - 100) / 90) * 100}%` }}>{v}</span>)}</div>
    </div>
  );
}
