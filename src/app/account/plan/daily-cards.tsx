"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { DailyCard, type CardView } from "@/components/daily-card";

/** Ticks are kept on this device, shared by the plan page and the dashboard checklist. */
export type Store = { done: Record<string, string[]> };
const KEY = (u: string) => `pv.cards.v1:${u}`;
export const load = (u: string): Store => {
  try { return JSON.parse(localStorage.getItem(KEY(u)) ?? "") as Store; } catch { return { done: {} }; }
};
export const save = (u: string, s: Store) => { try { localStorage.setItem(KEY(u), JSON.stringify(s)); } catch { /* private mode: ticks just won't be remembered */ } };
const prevDay = (d: string) => new Date(Date.parse(`${d}T12:00:00Z`) - 864e5).toISOString().slice(0, 10);

/** Days in a row with at least one card done, counting today if done, otherwise up to yesterday. */
export function streakOf(s: Store, today: string): number {
  let d = s.done[today]?.length ? today : prevDay(today), n = 0;
  while (s.done[d]?.length) { n++; d = prevDay(d); }
  return n;
}

/** A row of big cards you swipe through sideways, with dots underneath and arrows on computers. */
function Swiper({ cards, render, label }: { cards: CardView[]; render: (c: CardView, i: number) => React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [edge, setEdge] = useState({ start: true, end: cards.length < 2 });
  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const w = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth;
    setAt(Math.round(el.scrollLeft / (w + 16)));
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  };
  const go = (i: number) => {
    const el = ref.current, child = el?.children[Math.max(0, Math.min(cards.length - 1, i))] as HTMLElement | undefined;
    if (el && child) el.scrollTo({ left: child.offsetLeft - el.offsetLeft, behavior: "smooth" });
  };
  const arrow = (dir: -1 | 1) => (
    <button type="button" onClick={() => go(at + dir)} disabled={dir < 0 ? edge.start : edge.end} aria-label={dir < 0 ? "Previous card" : "Next card"}
      className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface text-ink transition hover:bg-surface-2 active:scale-95 disabled:opacity-35 md:flex">
      <Icon name={dir < 0 ? "arrowLeft" : "arrowRight"} size={18} strokeWidth={2.2} />
    </button>
  );
  return (
    <div className="w-full min-w-0">
      <div ref={ref} onScroll={onScroll} role="region" aria-label={label} tabIndex={0}
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pt-1 pb-4 [scrollbar-width:none] md:mx-0 md:gap-4 md:px-0 [&::-webkit-scrollbar]:hidden">
        {cards.map((c, i) => (
          <div key={c.id} className="w-[86%] max-w-[380px] shrink-0 snap-start md:w-[360px] md:max-w-none">{render(c, i)}</div>
        ))}
      </div>
      {cards.length > 1 && (
        <div className="mt-1 flex items-center justify-center gap-4">
          {arrow(-1)}
          <div className="flex items-center gap-1.5">
            {cards.map((c, i) => (
              <button key={c.id} type="button" onClick={() => go(i)} aria-label={`Card ${i + 1} of ${cards.length}`}
                className={`h-2 rounded-full transition-all ${i === at ? "w-6 bg-primary" : "w-2 bg-ink/20"}`} />
            ))}
          </div>
          {arrow(1)}
        </div>
      )}
    </div>
  );
}

/**
 * The morning ritual: three cards picked for this person today, a tick for each, a streak,
 * and more of their cards to browse. Ticks are kept on this device for now.
 */
export function DailyCards({ today, more, day, userKey, locked = false }: {
  today: CardView[]; more: CardView[]; day: string; userKey: string;
  /** Without an active plan, only the first card is open. */
  locked?: boolean;
}) {
  const [store, setStore] = useState<Store>({ done: {} });
  const [copied, setCopied] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read this device's ticks after mount
  useEffect(() => setStore(load(userKey)), [userKey]);

  const doneToday = store.done[day] ?? [];
  const toggle = (id: string) => {
    const list = doneToday.includes(id) ? doneToday.filter((x) => x !== id) : [...doneToday, id];
    const next = { done: { ...store.done, [day]: list } };
    // Keep the last 60 days only.
    const days = Object.keys(next.done).sort();
    for (const d of days.slice(0, Math.max(0, days.length - 60))) delete next.done[d];
    setStore(next);
    save(userKey, next);
  };
  async function share(c: CardView) {
    const url = `${location.origin}/card/${c.id}`;
    const text = `${c.title}\n\n${c.body}\n\nWhy it works: ${c.why}`;
    try {
      // Share the picture where the phone allows it (WhatsApp, Instagram...), otherwise the link.
      const res = await fetch(`/card/${c.id}/image`).catch(() => null);
      const blob = res?.ok ? await res.blob() : null;
      const file = blob ? new File([blob], `poveon-${c.id}.png`, { type: "image/png" }) : null;
      if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: c.title, text: `${c.title}\n\n${url}` }); return; }
      if (navigator.share) { await navigator.share({ title: c.title, text, url }); return; }
      await navigator.clipboard.writeText(`${text}\n\n${url}`);
      setCopied(c.id);
      setTimeout(() => setCopied(null), 2000);
    } catch { /* closed the share sheet */ }
  }

  const streak = streakOf(store, day);
  const allDone = today.length > 0 && today.every((c) => doneToday.includes(c.id));
  const dateLabel = new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));

  const footer = (c: CardView, light: boolean) => {
    const done = doneToday.includes(c.id);
    return (
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => toggle(c.id)} aria-pressed={done}
          className={`flex h-12 min-w-[124px] flex-1 items-center justify-center gap-2 rounded-full px-4 text-[14px] font-bold whitespace-nowrap transition-colors ${done ? "bg-[#161B22] text-white" : light ? "bg-white text-[#161B22]" : "bg-[#161B22] text-white"}`}>
          <Icon name="check" size={18} strokeWidth={3} /> {done ? "Done" : "I'll do it"}
        </button>
        <button type="button" onClick={() => share(c)} aria-label="Share this card"
          className={`flex h-12 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-semibold whitespace-nowrap ${light ? "bg-white/15 text-white" : "bg-[#161B22]/10 text-[#161B22]"}`}>
          <Icon name="share" size={17} strokeWidth={2.2} /> {copied === c.id ? "Copied" : "Share"}
        </button>
        <a href={`/card/${c.id}/image?download=1`} download={`poveon-${c.id}.png`} aria-label="Save as an image" title="Save as an image"
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${light ? "bg-white/15 text-white" : "bg-[#161B22]/10 text-[#161B22]"}`}>
          <Icon name="download" size={18} strokeWidth={2.2} />
        </a>
      </div>
    );
  };
  const isLight = (c: CardView) => c.kind === "win" || c.kind === "fact" || c.kind === "challenge";

  return (
    <section aria-labelledby="today-cards" className="mb-10">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-[12.5px] font-semibold tracking-[0.06em] text-primary uppercase">{dateLabel}</p>
          <h2 id="today-cards" className="mt-1 text-[24.5px] leading-tight font-bold">Your 3 for today</h2>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-sun-soft px-3 py-1.5 text-[13px] font-bold whitespace-nowrap text-ink" title="Days in a row with at least one card done">
          <Icon name="sun" size={16} strokeWidth={2.4} /> {streak} {streak === 1 ? "day" : "days"}
        </div>
      </div>

      <Swiper label="Today's cards" cards={today} render={(c, i) => (
        locked && i > 0 ? (
          <div className="relative h-full">
            <DailyCard card={c} className="h-full blur-[6px] select-none" showReason={false} video={false} />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[28px] bg-white/60 p-6 text-center">
              <Icon name="lock" size={28} strokeWidth={2} />
              <p className="font-semibold">Your daily cards come with your plan</p>
              <Link href="/account/retake" className="rounded-full bg-[#161B22] px-5 py-3 text-[14px] font-bold whitespace-nowrap text-white">Get my plan</Link>
            </div>
          </div>
        ) : (
          <DailyCard card={c} className="h-full" footer={footer(c, isLight(c))} />
        )
      )} />

      <p className="mt-3 text-center text-[13px] font-medium text-muted" aria-live="polite">
        {allDone ? "All three done. Lovely work. New cards tomorrow morning." : `${doneToday.filter((id) => today.some((c) => c.id === id)).length} of ${today.length} done today. New cards every morning.`}
      </p>

      {!locked && more.length > 0 && (
        <div className="mt-10">
          <h2 className="text-xl font-bold">More cards for you</h2>
          <p className="mt-1 mb-4 text-[14px] text-muted">Picked from your check. Swipe through any time.</p>
          <Swiper label="More cards for you" cards={more} render={(c) => <DailyCard card={c} className="h-full" footer={footer(c, isLight(c))} />} />
        </div>
      )}
    </section>
  );
}
