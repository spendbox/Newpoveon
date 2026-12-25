"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { LEARN, LEARN_ORDER, type BodyArea, type LearnSlug } from "@/content/learn";
import { STATUS_LABEL, type Status } from "@/lib/scoring/results";
import { Icon } from "./icons";
import { AREA_POINTS } from "@/content/body-points";
import { BodyFigure, ORGANS } from "./body-figure";

const RANK: Record<Status, number> = { good: 0, check: 1, act: 2 };
const TEXT: Record<Status, string> = { good: "text-good-text", check: "text-check-text", act: "text-act-text" };

export type AreaResults = Partial<Record<LearnSlug, { status: Status; value: string; summary?: string }>>;

const topicsFor = (area: BodyArea) => LEARN_ORDER.filter((s) => LEARN[s].area === area);
const AREAS = Object.keys(AREA_POINTS) as BodyArea[];

/**
 * Interactive body map. "explore": tap a point to see what we check there.
 * "results": points are coloured by your results (with the status word in the panel, never colour alone).
 */
export function BodyMap({ mode, results, initial }: { mode: "explore" | "results"; results?: AreaResults; initial?: BodyArea }) {
  const shown = mode === "results" ? AREAS.filter((a) => topicsFor(a).some((s) => results?.[s])) : AREAS;
  const worst = (a: BodyArea): Status | null => {
    const st = topicsFor(a).map((s) => results?.[s]?.status).filter(Boolean) as Status[];
    return st.length ? st.reduce((m, s) => (RANK[s] > RANK[m] ? s : m), "good" as Status) : null;
  };
  // Results: open on the area that most needs attention.
  const start = initial ?? (mode === "results" ? [...shown].sort((x, y) => RANK[worst(y) ?? "good"] - RANK[worst(x) ?? "good"])[0] : "heart");
  const [sel, setSel] = useState<BodyArea>(start && shown.includes(start) ? start : shown[0] ?? "heart");
  const panel = useRef<HTMLDivElement>(null);
  /** Tapping the body on a phone brings the explanation into view. */
  const pick = (a: BodyArea, fromBody: boolean) => {
    setSel(a);
    if (fromBody && typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches) {
      requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    }
  };

  return (
    <div className="grid items-center gap-6 md:grid-cols-[minmax(0,440px)_1fr] md:gap-10">
      <div className="mx-auto w-full max-w-[440px]">
        <BodyFigure
          selected={sel} onPick={(a) => pick(a, true)} enabled={shown}
          status={mode === "results" ? Object.fromEntries(shown.map((a) => [a, worst(a)])) : undefined}
          labels={Object.fromEntries(AREAS.map((a) => {
            const st = mode === "results" ? worst(a) : null;
            return [a, `${AREA_POINTS[a].label}${st ? `: ${STATUS_LABEL[st]}` : ""}`];
          })) as Record<BodyArea, string>}
        />
        <p className="mt-1 text-center text-[12.5px] text-muted">Tap a bubble or an organ</p>
      </div>

      <div ref={panel} aria-live="polite" className="scroll-mt-4">
        <p className="text-[12.5px] font-semibold tracking-[0.06em] text-primary uppercase">{AREA_POINTS[sel].label}</p>
        <ul className="mt-3 flex flex-col gap-3">
          {topicsFor(sel).map((s) => {
            const t = LEARN[s];
            const r = results?.[s];
            if (mode === "results" && !r) return null;
            return (
              <li key={s}>
                <Link href={`/learn/${s}`} className="group flex items-start gap-4 rounded-[var(--radius-lg)] border border-line bg-surface p-4 transition-shadow hover:shadow-[var(--shadow-md)]">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft text-primary"><Icon name={t.icon} size={22} strokeWidth={2} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-semibold">{t.title}</span>
                    {r ? (
                      <>
                        <span className="mt-1 flex flex-wrap items-baseline gap-x-2">
                          <span className="font-display text-2xl font-bold">{r.value}</span>
                          <span className={`text-sm font-semibold ${TEXT[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                        </span>
                        {r.summary && <span className="mt-1 block text-[14px] leading-snug text-ink/80">{r.summary}</span>}
                      </>
                    ) : (
                      <span className="mt-0.5 block text-[14px] text-muted">{t.tagline}</span>
                    )}
                    <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary">How to improve it <Icon name="arrowRight" size={14} strokeWidth={2} className="transition-transform group-hover:translate-x-0.5" /></span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Body areas">
          {shown.map((a) => (
            <button key={a} type="button" onClick={() => pick(a, false)} aria-pressed={a === sel}
              className={`min-h-[36px] rounded-full border px-3 text-[12.5px] font-medium transition-colors ${a === sel ? "border-ink bg-ink text-white" : "border-line bg-surface text-muted hover:text-ink"}`}>
              <span aria-hidden="true" className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: ORGANS[a].color }} />{AREA_POINTS[a].label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
