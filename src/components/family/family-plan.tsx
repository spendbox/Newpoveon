"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { KIND_LOOK, type CardView } from "@/components/daily-card";
import type { PlanItem, Tone } from "@/lib/family/plan";

const TONE: Record<Tone, { chip: string; label: string }> = {
  act: { chip: "bg-coral-soft text-[#B23A1E]", label: "Do soon" },
  check: { chip: "bg-sun-soft text-[#8A5A00]", label: "This week" },
  good: { chip: "bg-primary-soft text-primary", label: "Keep going" },
};

const key = (memberId: string, week: string) => `pv-fplan:${memberId}:${week}`;
function load(k: string): string[] {
  try { const v = JSON.parse(localStorage.getItem(k) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}

/** A family member's plan for the week, ticked off on this phone, with today's tip for grown-ups. */
export function FamilyPlan({ memberId, name, items, week, tip }: { memberId: string; name: string; items: PlanItem[]; week: string; tip?: CardView | null }) {
  const [done, setDone] = useState<string[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read this device's ticks after mount
  useEffect(() => setDone(load(key(memberId, week))), [memberId, week]);
  function toggle(id: string) {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    try { localStorage.setItem(key(memberId, week), JSON.stringify(next)); } catch { /* private mode: ticks just aren't kept */ }
  }
  const count = items.filter((i) => done.includes(i.id)).length;
  const share = `${name}'s health plan this week:\n${items.map((i) => `• ${i.title}`).join("\n")}\n\nFrom Poveon`;
  const look = tip ? KIND_LOOK[tip.kind] : null;

  return (
    <section aria-labelledby={`plan-${memberId}`} className="overflow-hidden rounded-[28px] border border-line bg-surface">
      <div className="flex items-start justify-between gap-3 p-5 pb-3 md:p-6 md:pb-3">
        <div className="min-w-0">
          <p className="text-[12.5px] font-semibold tracking-[0.06em] text-primary uppercase">Plan for this week</p>
          <h2 id={`plan-${memberId}`} className="mt-1 text-[20.5px] leading-tight font-bold">{items.length === 1 && items[0].id === "start" ? `Start ${name}'s plan` : `${count} of ${items.length} done`}</h2>
        </div>
        <Ring value={items.length ? count / items.length : 0} />
      </div>

      {tip && look && (
        <div className={`mx-5 mb-3 rounded-[20px] p-4 md:mx-6 ${look.bg} ${look.ink}`}>
          <p className="flex items-center gap-2 text-[12.5px] font-semibold opacity-80"><Icon name={look.icon} size={16} strokeWidth={2.2} /> Today&apos;s tip for {name}</p>
          <p className="mt-1 text-[15.5px] leading-snug font-bold">{tip.title}</p>
          <p className="mt-1 text-[13px] leading-snug opacity-85">{tip.body}</p>
          <a href={`https://wa.me/?text=${encodeURIComponent(`${tip.title}\n\n${tip.body}`)}`} target="_blank" rel="noopener noreferrer"
            className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-full bg-black/10 px-4 text-sm font-semibold whitespace-nowrap hover:bg-black/15">
            <Icon name="whatsapp" size={16} /> Send it to {name}
          </a>
        </div>
      )}

      <ul className="divide-y divide-line border-t border-line">
        {items.map((it) => {
          const on = done.includes(it.id);
          return (
            <li key={it.id} className="flex items-start gap-3 px-5 py-4 md:px-6">
              <button type="button" onClick={() => toggle(it.id)} aria-pressed={on} aria-label={on ? `Mark "${it.title}" as not done` : `Mark "${it.title}" as done`}
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition ${on ? "border-primary bg-primary text-white" : "border-line-strong bg-surface hover:border-primary"}`}>
                {on && <Icon name="check" size={16} strokeWidth={3} />}
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex h-6 items-center gap-1 rounded-full px-2 text-[12px] font-semibold whitespace-nowrap ${TONE[it.tone].chip}`}><Icon name={it.icon} size={13} strokeWidth={2.4} /> {TONE[it.tone].label}</span>
                </div>
                <p className={`mt-1 text-[15px] leading-snug font-semibold ${on ? "text-subtle line-through" : ""}`}>{it.title}</p>
                {it.detail && <p className="mt-0.5 text-[13px] leading-snug text-muted">{it.detail}</p>}
              </div>
              {it.href && (
                <Link href={it.href} aria-label={`Open: ${it.title}`} className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink hover:bg-primary-soft">
                  <Icon name="arrowRight" size={16} strokeWidth={2.4} />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      {items.length > 1 && (
        <div className="border-t border-line px-5 py-3 md:px-6">
          <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold whitespace-nowrap text-primary hover:underline">
            <Icon name="whatsapp" size={16} /> Share the plan with family
          </a>
        </div>
      )}
    </section>
  );
}

function Ring({ value }: { value: number }) {
  const r = 20, c = 2 * Math.PI * r;
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" className="shrink-0" aria-hidden="true">
      <circle cx="26" cy="26" r={r} fill="none" stroke="var(--color-line)" strokeWidth="6" />
      <circle cx="26" cy="26" r={r} fill="none" stroke="var(--color-primary)" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value)} transform="rotate(-90 26 26)" className="transition-[stroke-dashoffset] duration-500" />
    </svg>
  );
}
