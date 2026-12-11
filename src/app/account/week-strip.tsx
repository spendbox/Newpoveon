"use client";
import { useEffect, useState } from "react";
import { activeDays, markActive, streak, weekOf } from "@/lib/activity";
import { today } from "@/lib/tools/store";

const NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * "This week": seven round days. Days you showed up are soft blue, today is dark,
 * the rest are white. Opening the dashboard counts as showing up.
 */
export function WeekStrip({ className = "" }: { className?: string }) {
  const [days, setDays] = useState<string[] | null>(null);
  const now = today();
  useEffect(() => {
    markActive(now);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read this phone's saved days after mount
    setDays(activeDays());
  }, [now]);
  const run = days ? streak(days, now) : 0;
  const week = weekOf(now);
  return (
    <section className={`rounded-[28px] border border-white bg-surface/75 p-4 md:p-5 ${className}`} aria-labelledby="this-week">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id="this-week" className="text-[17px] font-semibold">This week</h2>
        {run > 1 && <span className="text-[13px] font-semibold text-muted">{run} days in a row</span>}
      </div>
      <ol className="grid grid-cols-7 gap-1 text-center">
        {week.map((d, i) => {
          const isToday = d === now;
          const done = !!days?.includes(d);
          return (
            <li key={d} className="flex flex-col items-center gap-1">
              <span className={`text-[11px] ${isToday ? "font-bold text-ink" : "text-muted"}`}>{NAMES[i]}</span>
              <span aria-label={`${NAMES[i]} ${Number(d.slice(8))}${isToday ? ", today" : ""}${done && !isToday ? ", done" : ""}`}
                className={`flex h-9 w-9 items-center justify-center rounded-full text-[14px] md:h-11 md:w-11 ${isToday ? "bg-ink font-semibold text-white" : done ? "bg-calm-blue-soft font-semibold text-ink" : "bg-surface text-muted"}`}>
                {Number(d.slice(8))}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
