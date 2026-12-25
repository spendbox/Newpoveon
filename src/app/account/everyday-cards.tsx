"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { DailyCard, KIND_LOOK } from "@/components/daily-card";
import { toolBySlug } from "@/lib/tools/registry";
import type { EverydayCard } from "@/lib/checklist";
import { EditItem, type EditTarget } from "./edit-item";

const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * Everyday cards on Home: Pove's everyday advice and today's daily cards. They aren't a
 * checklist. Tap to open them: each one says what to do and why, with a short video.
 */
export function EverydayCards({ cards }: { cards: EverydayCard[] }) {
  const [at, setAt] = useState<number | null>(null);
  const [edit, setEdit] = useState<EditTarget | null>(null);
  const startX = useRef<number | null>(null);
  const open = at !== null;
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAt(null);
      if (e.key === "ArrowRight") setAt((i) => i === null ? i : Math.min(cards.length - 1, i + 1));
      if (e.key === "ArrowLeft") setAt((i) => i === null ? i : Math.max(0, i - 1));
    };
    document.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = ""; };
  }, [open, cards.length]);
  if (!cards.length) return edit ? <EditItem target={edit} onClose={() => setEdit(null)} /> : null;

  const fromPove = cards.filter((c) => c.from === "pove").length;
  const card = open ? cards[at] : null;
  const tool = card?.tool ? toolBySlug(card.tool) : undefined;

  return (
    <section aria-labelledby="everyday" className="mt-3">
      <div className="rounded-[24px] bg-surface p-4 ring-1 ring-line">
        <button type="button" onClick={() => setAt(0)} aria-haspopup="dialog" className="flex w-full items-center justify-between gap-3 text-left">
          <span className="min-w-0">
            <span id="everyday" className="block text-[16px] leading-tight font-bold">Today&apos;s cards</span>
            <span className="block text-[12.5px] text-muted">{cards.length} {cards.length === 1 ? "card" : "cards"}{fromPove ? `, ${fromPove} from Pove` : ""} · what to do and why</span>
          </span>
          <span className="shrink-0 text-[13px] font-semibold text-[#136F58]">Open</span>
        </button>
        <ul className="-mx-4 mt-3 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {cards.map((c, i) => (
            <li key={c.id} className="shrink-0 snap-start">
              <button type="button" onClick={() => setAt(i)} className="flex h-[92px] w-[132px] flex-col justify-between rounded-[18px] bg-[#FFF4D6] p-3 text-left text-[#161B22] transition active:scale-[.98]">
                <span className={`flex h-7 w-7 items-center justify-center rounded-full ${KIND_LOOK[c.kind].bg} ${KIND_LOOK[c.kind].ink}`}><Icon name={c.from === "pove" ? "stethoscope" : KIND_LOOK[c.kind].icon} size={14} strokeWidth={2.4} /></span>
                <span className="line-clamp-2 text-[13px] leading-snug font-semibold">{c.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {card && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={`Everyday card ${at! + 1} of ${cards.length}: ${card.title}`}>
          <button type="button" className="absolute inset-0 bg-[#161B22]/65" onClick={() => setAt(null)} aria-label="Close" />
          <div className="relative max-h-[94dvh] w-full max-w-[440px] overflow-y-auto p-3 sm:p-0"
            onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
              if (startX.current === null) return;
              const dx = e.changedTouches[0].clientX - startX.current;
              startX.current = null;
              if (dx < -60) setAt(Math.min(cards.length - 1, at! + 1));
              if (dx > 60) setAt(Math.max(0, at! - 1));
            }}>
            <div className="mb-2 flex items-center justify-between">
              <span className="rounded-full bg-white px-3 py-1.5 text-[12.5px] font-bold text-[#161B22] shadow-md">{at! + 1} of {cards.length}</span>
              <button type="button" onClick={() => setAt(null)} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#161B22] shadow-md"><Icon name="close" size={18} strokeWidth={2.4} /></button>
            </div>
            <DailyCard key={card.id} card={card} footer={
              <div className="flex flex-col gap-3">
                {card.from === "pove" && (
                  <p className="flex items-center gap-1.5 text-[12.5px] font-semibold opacity-70">
                    <Icon name="stethoscope" size={14} strokeWidth={2.4} />From Pove{card.person ? ` · for ${card.person}` : ""}{card.until ? ` · every day until ${short.format(new Date(`${card.until}T12:00:00Z`))}` : ""}
                  </p>
                )}
                {card.from === "pove" && card.taskIds?.length ? (
                  <button type="button" onClick={() => { setEdit({ ids: card.taskIds!, title: card.title, note: card.body, noteLabel: "What to do", kind: "card" }); setAt(null); }}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-current/25 text-[14px] font-semibold">
                    <Icon name="edit" size={16} strokeWidth={2.4} />Edit or delete this card
                  </button>
                ) : null}
                {card.tool && (
                  <Link href={`/tools/${card.tool}`} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#161B22] text-[14px] font-bold whitespace-nowrap text-white">
                    Open {tool?.name ?? "the tool"} <Icon name="arrowRight" size={17} strokeWidth={2.6} />
                  </Link>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" disabled={at === 0} onClick={() => setAt(at! - 1)} className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-black/10 text-[14px] font-semibold disabled:opacity-35">
                    <Icon name="arrowRight" size={16} strokeWidth={2.6} className="rotate-180" /> Back
                  </button>
                  {at! < cards.length - 1
                    ? <button type="button" onClick={() => setAt(at! + 1)} className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-black/10 text-[14px] font-semibold">Next <Icon name="arrowRight" size={16} strokeWidth={2.6} /></button>
                    : <button type="button" onClick={() => setAt(null)} className="flex h-11 items-center justify-center rounded-full bg-black/10 text-[14px] font-semibold">Done</button>}
                </div>
              </div>
            } />
          </div>
        </div>
      )}
      {edit && <EditItem target={edit} onClose={() => setEdit(null)} />}
    </section>
  );
}
