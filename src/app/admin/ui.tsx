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

/**
 * A slim ring split by share (what the money was for), with the total in the middle. Small shares
 * still get a visible sliver; the exact numbers are always in the table next to it.
 */
export function Donut({ parts, size = 168, center, sub }: { parts: { label: string; value: number; color: string }[]; size?: number; center: string; sub?: string }) {
  const shown = parts.filter((p) => p.value > 0);
  const total = shown.reduce((n, p) => n + p.value, 0);
  const gap = shown.length > 1 ? 1.2 : 0; // in percent of the ring
  // Give each share at least 2% of the ring so a small one is still seen, then scale the rest to fit.
  const raw = shown.map((p) => (total ? (p.value / total) * 100 : 0));
  const lifted = raw.map((v) => Math.max(v, 2));
  const k = (100 - gap * shown.length) / (lifted.reduce((a, b) => a + b, 0) || 1);
  const lens = lifted.map((v) => v * k);
  const starts = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b + gap, 0));
  const big = center.length > 9;
  return (
    <div className="relative mx-auto shrink-0 md:mx-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 42 42" width={size} height={size} className="-rotate-90" role="img"
        aria-label={shown.map((p, i) => `${p.label} ${Math.round(raw[i])}%`).join(", ") || "No payments yet"}>
        <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#eef2f0" strokeWidth="3.2" />
        {shown.map((p, i) => {
          const len = lens[i];
          return <circle key={p.label} cx="21" cy="21" r="15.9155" fill="none" stroke={p.color} strokeWidth="3.2" strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={-(starts[i] + gap / 2)} />;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
        <span className={`font-display font-semibold leading-tight tabular ${big ? "text-[17px]" : "text-[21px]"}`}>{center}</span>
        {sub && <span className="mt-0.5 text-[11px] text-muted">{total ? sub : "No payments yet"}</span>}
      </div>
    </div>
  );
}
