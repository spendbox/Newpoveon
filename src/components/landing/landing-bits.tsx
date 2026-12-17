"use client";
import { useState } from "react";
import { HoldButton, LiquidHeart, SearchExpand, SkeletonReveal, Toggle } from "@/components/motion";
import { Icon } from "@/components/icons";

/** The "after your call" example: a summary that shimmers in, and a checklist you can play with. */
export function AfterCallExample() {
  const [rem, setRem] = useState([true, false, false]);
  const [saved, setSaved] = useState(false);
  const [gone, setGone] = useState(false);
  const [round, setRound] = useState(0);
  const items = ["Remind me to drink water", "Check my blood pressure tomorrow", "Sleep before 11pm for 3 nights"];
  return (
    <div className="grid gap-4">
      <SkeletonReveal className="rounded-[22px] bg-surface p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.06)]">
        <p className="text-[15px] font-bold">Call summary · headache</p>
        <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">Headache for 1 day, no fever. Check your blood pressure today. See a doctor within 48 hours if it doesn&apos;t ease.</p>
      </SkeletonReveal>
      <div className="rounded-[26px] bg-surface-2 p-5 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-[21px] font-bold">Your checklist</p>
          <LiquidHeart on={saved} onChange={setSaved} />
        </div>
        <div className="mt-2">
          {items.map((t, i) => (
            <div key={t} className="flex items-center justify-between gap-4 border-t border-line py-3.5 font-medium first:border-t-0">
              <span>{t}</span>
              <Toggle checked={rem[i]} onChange={(v) => setRem((r) => r.map((x, j) => (j === i ? v : x)))} label={t} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <span className="text-[14px] text-muted">{gone ? "Example only. Dr. Pove forgets a deleted call." : "Delete a call any time. Dr. Pove forgets it."}</span>
          <HoldButton onConfirm={() => { setGone(true); setTimeout(() => { setGone(false); setRound((r) => r + 1); }, 2600); }} doneLabel={<><Icon name="check" size={15} strokeWidth={2.6} />Deleted</>} key={round}>
            <Icon name="trash" size={15} strokeWidth={2.4} />Hold to delete
          </HoldButton>
        </div>
      </div>
    </div>
  );
}

/** Questions, with a search button that unrolls into a field and filters them. */
export function FaqSearch({ items, icon }: { items: [string, string][]; icon: React.ReactNode }) {
  const [q, setQ] = useState("");
  const k = q.trim().toLowerCase();
  const list = items.filter(([a, b]) => !k || `${a} ${b}`.toLowerCase().includes(k));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        {icon}
        <SearchExpand value={q} onChange={setQ} placeholder="Search questions" className="cs-rise" />
      </div>
      <div className="cs-rise mt-6 flex flex-col gap-3 [--d:.16s]">
        {list.map(([qq, a]) => (
          <details key={qq} className="group rounded-2xl bg-surface px-5 ring-1 ring-line">
            <summary className="flex min-h-[62px] cursor-pointer list-none items-center justify-between gap-3 text-[17px] font-semibold">{qq}<span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-2 transition-transform duration-500 [transition-timing-function:var(--mx-spring)] group-open:rotate-45 group-open:bg-[#EAF4EF] group-open:text-[#136F58]"><Icon name="plus" size={16} strokeWidth={2.6} /></span></summary>
            <p className="pb-5 text-[15.5px] leading-relaxed text-muted">{a}</p>
          </details>
        ))}
        {!list.length && <p className="px-1 py-2 text-muted">No question matches &ldquo;{q}&rdquo;. Ask Dr. Pove instead.</p>}
      </div>
    </>
  );
}
