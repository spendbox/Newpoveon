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
 * Everyday cards on Home: Dr. Pove's everyday advice and today's daily cards. They aren't a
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
    <section aria-labelledby="everyday" className="mt-4">
      <button type="button" onClick={() => setAt(0)} aria-haspopup="dialog"
        className="group flex w-full flex-col rounded-[28px] bg-[#FFF4D6] p-5 text-left text-[#161B22] ring-1 ring-[#161B22]/8 transition hover:shadow-[var(--shadow-md)]">
        <span className="flex w-full items-start justify-between gap-3">
          <span className="min-w-0">
            <span className="block text-[12px] font-bold tracking-[0.08em] text-[#8a5a00] uppercase">Today · changes every day</span>
            <span id="everyday" className="mt-1 block font-display text-[24px] leading-tight font-bold">Everyday cards</span>
            <span className="mt-1 block text-[14.5px] leading-snug text-[#161B22]/70">
              {cards.length} {cards.length === 1 ? "card" : "cards"}{fromPove ? `, ${fromPove} from Dr. Pove` : ""}. Tap to see what to do and why, with a short video.
            </span>
          </span>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#161B22] text-[#FFD166] transition group-hover:translate-x-0.5"><Icon name="arrowRight" size={20} strokeWidth={2.4} /></span>
        </span>
        <span className="mt-4 flex flex-col gap-2">
          {cards.slice(0, 3).map((c) => (
            <span key={c.id} className="flex items-center gap-2.5 rounded-2xl bg-white/70 px-3 py-2.5">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${KIND_LOOK[c.kind].bg} ${KIND_LOOK[c.kind].ink}`}><Icon name={c.from === "pove" ? "stethoscope" : KIND_LOOK[c.kind].icon} size={15} strokeWidth={2.4} /></span>
              <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{c.title}</span>
            </span>
          ))}
          {cards.length > 3 && <span className="px-1 text-[13.5px] font-semibold text-[#161B22]/60">+ {cards.length - 3} more</span>}
        </span>
      </button>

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
              <span className="rounded-full bg-white px-3 py-1.5 text-[13px] font-bold text-[#161B22] shadow-md">{at! + 1} of {cards.length}</span>
              <button type="button" onClick={() => setAt(null)} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#161B22] shadow-md"><Icon name="close" size={18} strokeWidth={2.4} /></button>
            </div>
            <DailyCard key={card.id} card={card} footer={
              <div className="flex flex-col gap-3">
                {card.from === "pove" && (
                  <p className="flex items-center gap-1.5 text-[13px] font-semibold opacity-70">
                    <Icon name="stethoscope" size={14} strokeWidth={2.4} />From Dr. Pove{card.person ? ` · for ${card.person}` : ""}{card.until ? ` · every day until ${short.format(new Date(`${card.until}T12:00:00Z`))}` : ""}
                  </p>
                )}
                {card.from === "pove" && card.taskIds?.length ? (
                  <button type="button" onClick={() => { setEdit({ ids: card.taskIds!, title: card.title, note: card.body, noteLabel: "What to do", kind: "card" }); setAt(null); }}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-current/25 text-[15px] font-semibold">
                    <Icon name="edit" size={16} strokeWidth={2.4} />Edit or delete this card
                  </button>
                ) : null}
                {card.tool && (
                  <Link href={`/tools/${card.tool}`} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#161B22] text-[15px] font-bold whitespace-nowrap text-white">
                    Open {tool?.name ?? "the tool"} <Icon name="arrowRight" size={17} strokeWidth={2.6} />
                  </Link>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" disabled={at === 0} onClick={() => setAt(at! - 1)} className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-black/10 text-[15px] font-semibold disabled:opacity-35">
                    <Icon name="arrowRight" size={16} strokeWidth={2.6} className="rotate-180" /> Back
                  </button>
                  {at! < cards.length - 1
                    ? <button type="button" onClick={() => setAt(at! + 1)} className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-black/10 text-[15px] font-semibold">Next <Icon name="arrowRight" size={16} strokeWidth={2.6} /></button>
                    : <button type="button" onClick={() => setAt(null)} className="flex h-11 items-center justify-center rounded-full bg-black/10 text-[15px] font-semibold">Done</button>}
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
