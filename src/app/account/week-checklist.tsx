"use client";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Icon, type IconName } from "@/components/icons";
import { DailyCard, KIND_LOOK, type CardView } from "@/components/daily-card";
import { toolBySlug } from "@/lib/tools/registry";
import { KIND_LABEL } from "@/lib/cards/types";
import { activeDays, markActive, streak } from "@/lib/activity";
import type { ChecklistItem, ItemKind, Week } from "@/lib/checklist";
import { load, save, type Store } from "./plan/daily-cards";
import { markTestAction, toggleTaskAction } from "./checklist-actions";

/**
 * The one checklist on Home, for the whole week. Tap a date to see that day. Dr Pove's plan,
 * daily cards, check-ins when they're due, tests and family to-dos all live here.
 */
const LOOK: Record<Exclude<ItemKind, "card">, { icon: IconName; label: string }> = {
  pove: { icon: "stethoscope", label: "From Dr Pove" },
  start: { icon: "phone", label: "Start here" },
  checkin: { icon: "calendar", label: "Check-in" },
  test: { icon: "flask", label: "Test" },
  family: { icon: "family", label: "Family" },
  request: { icon: "edit", label: "You asked for this" },
};
const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const dayNum = (d: string) => Number(d.slice(8, 10));
const longDay = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

export function WeekChecklist({ week, cards, userKey }: { week: Week; cards: Record<string, CardView[]>; userKey: string }) {
  const { today } = week;
  const [sel, setSel] = useState(today);
  const [store, setStore] = useState<Store>({ done: {} });
  const [days, setDays] = useState<string[]>([]);
  /** Ticks made here before the page reloads: key → on/off. */
  const [local, setLocal] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<CardView | null>(null);
  const [showWeek, setShowWeek] = useState(false);
  const [, start] = useTransition();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read this phone's card ticks and active days after mount
  useEffect(() => { setStore(load(userKey)); markActive(today); setDays(activeDays()); }, [userKey, today]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [open]);

  const isDone = (it: ChecklistItem, day: string) => it.key in local ? local[it.key] : it.act === "card" ? (store.done[day] ?? []).includes(it.cardId!) : it.done;
  const dayItems = useMemo(() => Object.fromEntries(week.days.map((d) => [d.day, d.items])), [week]);
  const items = dayItems[sel] ?? [];
  const count = items.filter((it) => isDone(it, sel)).length;
  const future = sel > today;
  const run = streak(days, today);

  function tick(it: ChecklistItem, day: string) {
    if (day > today) return;
    const on = !isDone(it, day);
    if (it.act === "card") {
      const list = store.done[day] ?? [];
      const next = { done: { ...store.done, [day]: on ? [...list, it.cardId!] : list.filter((x) => x !== it.cardId) } };
      setStore(next); save(userKey, next);
      return;
    }
    setLocal((m) => ({ ...m, [it.key]: on }));
    start(async () => {
      const ok = it.act === "test" ? await markTestAction(it.ref!, it.title, on).catch(() => false) : await toggleTaskAction(it.taskId!, day, on).catch(() => false);
      if (!ok) setLocal((m) => ({ ...m, [it.key]: !on }));
    });
  }

  const row = (it: ChecklistItem, day: string) => {
    if (it.kind === "start") {
      return (
        <Link href={it.href ?? "/account/dr-pove"} className="flex w-full items-center gap-3 rounded-2xl bg-[#FFD166] p-3.5 text-[#161B22]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#161B22] text-[#FFD166]"><Icon name="phone" size={18} strokeWidth={2.4} /></span>
          <span className="min-w-0 flex-1"><span className="block text-[16px] leading-snug font-bold">{it.title}</span><span className="block text-[13px] leading-snug text-[#161B22]/70">{it.why}</span></span>
          <Icon name="arrowRight" size={18} strokeWidth={2.4} className="shrink-0" />
        </Link>
      );
    }
    const on = isDone(it, day);
    const look = it.kind === "card" ? { icon: KIND_LOOK[it.cardKind as keyof typeof KIND_LOOK]?.icon ?? "leaf", label: KIND_LABEL[it.cardKind as keyof typeof KIND_LABEL] ?? "Card" } : LOOK[it.kind];
    const canTick = (it.act === "task" || it.act === "test" || it.act === "card") && day <= today;
    const circle = (
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${on ? "border-[#FFD166] bg-[#FFD166] text-[#161B22]" : it.urgent ? "border-[#ff8a7a]" : "border-white/40"}`}>
        {on && <Icon name="check" size={16} strokeWidth={3.2} />}
      </span>
    );
    const text = (
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[12px] font-semibold text-white/60">
          <Icon name={look.icon} size={12} strokeWidth={2.4} />{look.label}{it.meta ? ` · ${it.meta}` : ""}{it.person ? ` · ${it.person}` : ""}{it.urgent ? <span className="text-[#ff8a7a]"> · soon</span> : null}
        </span>
        <span className={`block text-[16px] leading-snug font-semibold ${on ? "text-white/50 line-through" : ""}`}>{it.title}</span>
        {it.tool && !on && <span className="mt-0.5 block text-[12.5px] font-semibold text-[#FFD166]">Opens {toolBySlug(it.tool)?.name ?? "a tool"} · ticks off when you fill it in</span>}
        {it.why && !on && <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-white/60"><b className="font-semibold text-white/75">Why: </b>{it.why}</span>}
      </span>
    );
    const box = `flex w-full items-center gap-3 rounded-2xl p-3.5 text-left transition-colors ${on ? "bg-white/5" : "bg-white/10 hover:bg-white/15"}`;
    if (it.act === "card") {
      const card = (cards[day] ?? []).find((c) => c.id === it.cardId);
      return (
        <button type="button" onClick={() => card ? setOpen(card) : tick(it, day)} aria-haspopup="dialog" aria-label={`${it.title}${on ? ", done" : ""}. Open to see how`} className={box}>
          {circle}{text}<Icon name="arrowRight" size={18} strokeWidth={2.2} className="shrink-0 text-white/50" />
        </button>
      );
    }
    if (it.act === "link") {
      return <Link href={it.href ?? "/account"} className={box}>{circle}{text}<Icon name="arrowRight" size={18} strokeWidth={2.2} className="shrink-0 text-white/50" /></Link>;
    }
    // Dr Pove's items and tests: the circle ticks; the words open the page if there is one.
    return (
      <div className={box}>
        <button type="button" onClick={() => tick(it, day)} disabled={!canTick} aria-label={on ? `Mark "${it.title}" as not done` : `Mark "${it.title}" as done`} className="-m-2 p-2 disabled:opacity-50">{circle}</button>
        {it.href ? <Link href={it.href} className="flex min-w-0 flex-1 items-center gap-3">{text}<Icon name="arrowRight" size={18} strokeWidth={2.2} className="shrink-0 text-white/50" /></Link>
          : <button type="button" onClick={() => tick(it, day)} disabled={!canTick} className="flex min-w-0 flex-1 text-left">{text}</button>}
      </div>
    );
  };

  /** An "every day" item: one small line, so the daily habits don't crowd the list. */
  const chip = (it: ChecklistItem, day: string) => {
    const on = isDone(it, day);
    const canTick = day <= today;
    const ring = <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-[#FFD166] bg-[#FFD166] text-[#161B22]" : "border-white/40"}`}>{on && <Icon name="check" size={13} strokeWidth={3.4} />}</span>;
    return (
      <div className="flex min-h-[48px] items-center gap-2.5 rounded-xl px-2.5 py-1.5 hover:bg-white/5">
        <button type="button" onClick={() => tick(it, day)} disabled={!canTick} aria-label={on ? `Mark "${it.title}" as not done` : `Mark "${it.title}" as done`} className="-m-1.5 p-1.5 disabled:opacity-50">{ring}</button>
        {it.href
          ? <Link href={it.href} className={`min-w-0 flex-1 text-[15px] leading-snug font-semibold ${on ? "text-white/45 line-through" : ""}`}>{it.title}{it.tool && !on ? <span className="ml-1.5 text-[12px] font-semibold text-[#FFD166]">Open</span> : null}</Link>
          : <button type="button" onClick={() => tick(it, day)} disabled={!canTick} className={`min-w-0 flex-1 text-left text-[15px] leading-snug font-semibold ${on ? "text-white/45 line-through" : ""}`}>{it.title}</button>}
        {it.person && <span className="shrink-0 text-[12px] text-white/50">{it.person}</span>}
      </div>
    );
  };

  const daily = items.filter((it) => it.daily);
  const todo = items.filter((it) => !it.daily && !isDone(it, sel));
  const doneToday = items.filter((it) => isDone(it, sel));
  const dailyLeft = daily.filter((it) => !isDone(it, sel));
  const weekTodo = week.week.filter((it) => !isDone(it, today));
  const weekDone = week.week.filter((it) => isDone(it, today));
  const weekShown = showWeek ? weekTodo : weekTodo.slice(0, 3);
  const weekLeft = weekTodo.length;

  return (
    <section aria-labelledby="week-list" className="rounded-[28px] bg-[#161B22] p-5 text-white md:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-bold tracking-[0.08em] text-[#FFD166] uppercase">{sel === today ? "Today" : longDay.format(new Date(`${sel}T12:00:00Z`))}</p>
          <h2 id="week-list" className="mt-1 font-display text-[26px] leading-tight font-bold">
            {!items.length ? (future ? "Nothing planned yet" : "A free day") : count === items.length ? "All done. Lovely." : `${count} of ${items.length} done`}
          </h2>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[14px] font-bold whitespace-nowrap" title="Days in a row you showed up">
          <Icon name="sun" size={16} strokeWidth={2.4} className="text-[#FFD166]" /> {run} {run === 1 ? "day" : "days"}
        </span>
      </div>

      {/* The week: tap a date to see that day. */}
      <div role="tablist" aria-label="Days this week" className="mt-4 grid grid-cols-7 gap-1">
        {week.days.map(({ day, items: its }, i) => {
          const all = its.length > 0 && its.every((it) => isDone(it, day));
          const some = its.length > 0;
          const active = day === sel;
          return (
            <button key={day} type="button" role="tab" aria-selected={active} onClick={() => setSel(day)} aria-label={`${longDay.format(new Date(`${day}T12:00:00Z`))}${some ? `, ${its.length} item${its.length === 1 ? "" : "s"}` : ""}`}
              className={`flex flex-col items-center gap-1 rounded-2xl py-2 transition-colors ${active ? "bg-[#FFD166] text-[#161B22]" : "hover:bg-white/10"}`}>
              <span className={`text-[11.5px] font-semibold ${active ? "" : "text-white/55"}`}>{WD[i]}</span>
              <span className={`flex h-8 w-8 items-center justify-center rounded-full text-[15px] font-bold ${day === today && !active ? "ring-2 ring-[#FFD166]" : ""}`}>{dayNum(day)}</span>
              <span className="flex h-2.5 items-center" aria-hidden>
                {all ? <Icon name="check" size={11} strokeWidth={3.4} className={active ? "" : "text-[#FFD166]"} /> : some ? <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-[#161B22]" : day < today ? "bg-white/35" : "bg-[#FFD166]"}`} /> : null}
              </span>
            </button>
          );
        })}
      </div>
      {items.length > 0 && (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
          <div className="h-full rounded-full bg-[#FFD166] transition-all" style={{ width: `${(count / items.length) * 100}%` }} />
        </div>
      )}

      {dailyLeft.length > 0 && (
        <div className="mt-4 rounded-2xl bg-white/[0.06] p-1.5">
          <p className="flex items-center justify-between px-2.5 pt-1.5 pb-0.5 text-[12px] font-bold tracking-[0.06em] text-white/60 uppercase">
            <span className="flex items-center gap-1.5"><Icon name="refresh" size={12} strokeWidth={2.6} />Every day</span>
            <span className="tracking-normal normal-case">{daily.filter((it) => isDone(it, sel)).length} of {daily.length}</span>
          </p>
          {dailyLeft.map((it) => <div key={it.key}>{chip(it, sel)}</div>)}
          {dailyLeft.some((it) => it.why) && (
            <details className="group px-2.5 pb-1.5">
              <summary className="cursor-pointer list-none text-[12.5px] font-semibold text-white/55 hover:text-white/80">Why these? <span className="group-open:hidden">Show</span><span className="hidden group-open:inline">Hide</span></summary>
              <ul className="mt-1 flex flex-col gap-1 text-[13px] leading-snug text-white/65">{dailyLeft.filter((it) => it.why).map((it) => <li key={it.key}><b className="font-semibold text-white/80">{it.title}:</b> {it.why}</li>)}</ul>
            </details>
          )}
        </div>
      )}
      {todo.length > 0 && <ul className="mt-3 flex flex-col gap-2">{todo.map((it) => <li key={it.key}>{row(it, sel)}</li>)}</ul>}
      {!items.length && <p className="mt-4 rounded-2xl bg-white/5 p-4 text-[14.5px] text-white/65">{future ? "Things for this day show up here as they come: your plan, check-ins and cards." : "Nothing was on your list this day."}</p>}
      {items.length > 0 && !todo.length && daily.every((it) => isDone(it, sel)) && <p className="mt-3 rounded-2xl bg-white/5 p-4 text-[14.5px] text-white/70">{sel === today ? "Everything for today is done. Well done." : "All done for this day."}</p>}
      {future && items.length > 0 && <p className="mt-2 text-[12.5px] text-white/50">You can tick these off on the day.</p>}
      {doneToday.length > 0 && (
        <details className="group mt-3">
          <summary className="flex min-h-[40px] cursor-pointer list-none items-center gap-1.5 text-[14px] font-semibold text-white/60 hover:text-white/85">
            <Icon name="check" size={15} strokeWidth={2.6} className="text-[#FFD166]" />Done ({doneToday.length})<Icon name="arrowRight" size={14} strokeWidth={2.4} className="rotate-90 transition group-open:-rotate-90" />
          </summary>
          <ul className="mt-1 flex flex-col gap-1">{doneToday.map((it) => <li key={it.key}>{it.daily ? chip(it, sel) : row(it, sel)}</li>)}</ul>
        </details>
      )}

      {week.week.length > 0 && (
        <div className="mt-6 border-t border-white/10 pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-[13px] font-bold tracking-[0.08em] text-[#FFD166] uppercase">Sometime this week</h3>
            <span className="text-[13px] text-white/55">{weekLeft ? `${weekLeft} to do` : "All done"}</span>
          </div>
          {weekShown.length > 0 && <ul className="mt-2 flex flex-col gap-2">{weekShown.map((it) => <li key={it.key}>{row(it, today)}</li>)}</ul>}
          {weekTodo.length > 3 && (
            <button type="button" onClick={() => setShowWeek(!showWeek)} className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-2xl bg-white/5 text-[14.5px] font-semibold text-white/80 hover:bg-white/10">
              {showWeek ? "Show less" : `Show ${weekTodo.length - 3} more`}
            </button>
          )}
          {weekDone.length > 0 && (
            <details className="group mt-2">
              <summary className="flex min-h-[40px] cursor-pointer list-none items-center gap-1.5 text-[14px] font-semibold text-white/60 hover:text-white/85">
                <Icon name="check" size={15} strokeWidth={2.6} className="text-[#FFD166]" />Done ({weekDone.length})<Icon name="arrowRight" size={14} strokeWidth={2.4} className="rotate-90 transition group-open:-rotate-90" />
              </summary>
              <ul className="mt-1 flex flex-col gap-2">{weekDone.map((it) => <li key={it.key}>{row(it, today)}</li>)}</ul>
            </details>
          )}
        </div>
      )}

      {open && (() => {
        const it = items.find((x) => x.cardId === open.id);
        const on = it ? isDone(it, sel) : false;
        return (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={open.title}>
            <button type="button" className="absolute inset-0 bg-[#161B22]/60" onClick={() => setOpen(null)} aria-label="Close" />
            <div className="relative max-h-[92dvh] w-full max-w-[420px] overflow-y-auto p-3 sm:p-0">
              <div className="mb-2 flex justify-end">
                <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#161B22] shadow-md"><Icon name="close" size={18} strokeWidth={2.4} /></button>
              </div>
              <DailyCard card={open} footer={
                <div className="flex flex-col gap-2">
                  {sel <= today && it && (
                    <button type="button" onClick={() => { tick(it, sel); setOpen(null); }}
                      className={`flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-bold whitespace-nowrap ${on ? "bg-black/10" : "bg-[#161B22] text-white"}`}>
                      <Icon name={on ? "close" : "check"} size={18} strokeWidth={3} /> {on ? "Not done yet" : "Mark as done"}
                    </button>
                  )}
                  <button type="button" onClick={() => setOpen(null)} className="h-11 text-[15px] font-semibold whitespace-nowrap opacity-75">{sel > today ? "Close" : "Maybe later"}</button>
                </div>
              } />
            </div>
          </div>
        );
      })()}
    </section>
  );
}
