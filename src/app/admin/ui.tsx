import type { ReactNode } from "react";
import { DropMenu } from "./menu";

export const aInput = "min-h-[40px] w-full rounded-lg border border-line bg-surface px-3 text-sm font-semibold focus:border-ink focus:outline-none";
export const aBtn = "min-h-[40px] rounded-lg bg-ink px-4 text-sm font-semibold text-white hover:bg-[#1b4038] disabled:opacity-50";
export const aBtnQuiet = "min-h-[40px] rounded-lg border border-line bg-surface px-3 text-sm font-semibold hover:bg-ground";

export function H1({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-2xl">{children}</h1>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
    </div>
  );
}
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-line bg-surface p-4 ${className}`}>{children}</div>;
}
export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" }) {
  const t = { neutral: "bg-ground text-muted", good: "bg-good-bg text-good-text", warn: "bg-check-bg text-check-text" }[tone];
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${t}`}>{children}</span>;
}
/** Views of one page, as a single menu button (not a row of buttons). */
export function Tabs({ items, active, label = "Show" }: { items: { href: string; label: string; key: string }[]; active: string; label?: string }) {
  return <DropMenu label={label} items={items} active={active} className="mb-4 sm:max-w-xs" />;
}

/** A ring split by share (what the money was for). The numbers are given next to it as well. */
export function Donut({ parts, size = 172, center, sub }: { parts: { label: string; value: number; color: string }[]; size?: number; center: string; sub?: string }) {
  const total = parts.reduce((n, p) => n + p.value, 0);
  const r = 15.9155, c = 2 * Math.PI * r; // circumference 100
  let acc = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 42 42" width={size} height={size} role="img" aria-label={parts.filter((p) => p.value).map((p) => `${p.label} ${total ? Math.round((p.value / total) * 100) : 0}%`).join(", ") || "Nothing yet"}>
        <circle cx="21" cy="21" r={r} fill="none" stroke="#eef2f0" strokeWidth="5" />
        {total > 0 && parts.filter((p) => p.value > 0).map((p) => {
          const len = (p.value / total) * c;
          const gap = parts.filter((q) => q.value > 0).length > 1 ? 0.6 : 0;
          const el = <circle key={p.label} cx="21" cy="21" r={r} fill="none" stroke={p.color} strokeWidth="5" strokeDasharray={`${Math.max(0, len - gap)} ${c - Math.max(0, len - gap)}`} strokeDashoffset={25 - acc} />;
          acc += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="max-w-[72%] truncate font-display text-[15px] font-semibold tabular">{center}</span>
        {sub && <span className="text-[11px] text-muted">{sub}</span>}
      </div>
    </div>
  );
}
