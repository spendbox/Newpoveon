"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { DailyCard, KIND_LOOK, type CardView } from "@/components/daily-card";
import { KIND_LABEL } from "@/lib/cards/types";
import { GOALS, type GoalKey } from "@/lib/rules";
import { load, save, streakOf, type Store } from "./plan/daily-cards";

/**
 * The top of the dashboard for members: today's three cards as a checklist, under the goals
 * they chose. Ticks here and on the plan page are the same ticks.
 */
export function TodayChecklist({ cards, day, userKey, goals }: { cards: CardView[]; day: string; userKey: string; goals: GoalKey[] }) {
  const [store, setStore] = useState<Store>({ done: {} });
  /** The card open in the pop-up. They read it first, then tick it off there. */
  const [open, setOpen] = useState<CardView | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read this device's ticks after mount
  useEffect(() => setStore(load(userKey)), [userKey]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [open]);
  const done = store.done[day] ?? [];
  const count = cards.filter((c) => done.includes(c.id)).length;
  const streak = streakOf(store, day);

  function toggle(id: string) {
    const list = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    const next = { done: { ...store.done, [day]: list } };
    setStore(next);
    save(userKey, next);
  }

  return (
    <section aria-labelledby="today-list" className="rounded-[28px] bg-[#10221D] p-5 text-white md:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-bold tracking-[0.08em] text-[#FFD166] uppercase">Today</p>
          <h2 id="today-list" className="mt-1 font-display text-[26px] leading-tight font-bold">{count === cards.length && cards.length ? "All done. Lovely." : `${count} of ${cards.length} done`}</h2>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[14px] font-bold whitespace-nowrap" title="Days in a row with at least one done">
          <Icon name="sun" size={16} strokeWidth={2.4} className="text-[#FFD166]" /> {streak} {streak === 1 ? "day" : "days"}
        </span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        <div className="h-full rounded-full bg-[#FFD166] transition-all" style={{ width: `${cards.length ? (count / cards.length) * 100 : 0}%` }} />
      </div>

      {goals.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-white/60">Working on</span>
          {goals.map((g) => <span key={g} className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[13px] font-semibold"><Icon name={GOALS[g].icon} size={13} strokeWidth={2.4} />{GOALS[g].label}</span>)}
        </div>
      )}

      <ul className="mt-4 flex flex-col gap-2">
        {cards.map((c) => {
          const on = done.includes(c.id);
          return (
            <li key={c.id}>
              <button type="button" onClick={() => setOpen(c)} aria-haspopup="dialog" aria-label={`${c.title}${on ? ", done" : ""}. Open to see how`}
                className={`flex w-full items-center gap-3 rounded-2xl p-3.5 text-left transition-colors ${on ? "bg-white/5" : "bg-white/10 hover:bg-white/15"}`}>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-[#FFD166] bg-[#FFD166] text-[#10221D]" : "border-white/40"}`}>
                  {on && <Icon name="check" size={16} strokeWidth={3.2} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[12px] font-semibold text-white/60"><Icon name={KIND_LOOK[c.kind].icon} size={12} strokeWidth={2.4} />{KIND_LABEL[c.kind]}</span>
                  <span className={`block text-[16px] leading-snug font-semibold ${on ? "text-white/50 line-through" : ""}`}>{c.title}</span>
                </span>
                <Icon name="arrowRight" size={18} strokeWidth={2.2} className="shrink-0 text-white/50" />
              </button>
            </li>
          );
        })}
      </ul>
      {open && (() => {
        const on = done.includes(open.id);
        return (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={open.title}>
            <button type="button" className="absolute inset-0 bg-[#10221D]/60" onClick={() => setOpen(null)} aria-label="Close" />
            <div className="relative max-h-[92dvh] w-full max-w-[420px] overflow-y-auto p-3 sm:p-0">
              <div className="mb-2 flex justify-end">
                <button type="button" onClick={() => setOpen(null)} aria-label="Close"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#10221D] shadow-md"><Icon name="close" size={18} strokeWidth={2.4} /></button>
              </div>
              <DailyCard card={open} footer={
                <div className="flex flex-col gap-2">
                  <button type="button" onClick={() => { toggle(open.id); setOpen(null); }}
                    className={`flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-bold whitespace-nowrap ${on ? "bg-black/10" : "bg-[#10221D] text-white"}`}>
                    <Icon name={on ? "close" : "check"} size={18} strokeWidth={3} /> {on ? "Not done yet" : "Mark as done"}
                  </button>
                  <button type="button" onClick={() => setOpen(null)} className="h-11 text-[15px] font-semibold whitespace-nowrap opacity-75">Maybe later</button>
                </div>
              } />
            </div>
          </div>
        );
      })()}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/account/plan" className="flex h-11 items-center gap-1.5 rounded-full bg-[#FFD166] px-5 text-[15px] font-bold whitespace-nowrap text-[#10221D]">See how to do them <Icon name="arrowRight" size={16} strokeWidth={2.4} /></Link>
        <Link href="/account/plan#your-rules" className="flex h-11 items-center rounded-full px-4 text-[14px] font-semibold whitespace-nowrap text-white/70 hover:text-white">Change goals</Link>
      </div>
    </section>
  );
}

/** Paid, but goals not chosen yet: the first thing on the dashboard. */
export function SetUpPlan() {
  return (
    <Link href="/account/plan" className="group flex flex-col gap-3 rounded-[28px] bg-[#FFD166] p-5 text-[#10221D] sm:flex-row sm:items-center md:p-6">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#10221D] text-[#FFD166]"><Icon name="target" size={24} strokeWidth={2.2} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[22px] leading-tight font-bold">Set up your plan</span>
        <span className="mt-0.5 block text-[15px] text-[#10221D]/75">Pick what you want to work on, and what you&apos;re keeping. 1 minute.</span>
      </span>
      <span className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#10221D] px-5 text-[15px] font-bold whitespace-nowrap text-white">Start <Icon name="arrowRight" size={16} strokeWidth={2.4} /></span>
    </Link>
  );
}
