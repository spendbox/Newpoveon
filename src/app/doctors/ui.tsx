import type { ReactNode } from "react";

export const tile = "rounded-[var(--radius-lg)] border border-line bg-surface p-4";

/** One number on the dashboard. */
export function Stat({ label, value, sub, tone = "plain" }: { label: string; value: ReactNode; sub?: string; tone?: "plain" | "alert" | "good" | "warm" }) {
  const bg = { plain: "bg-surface border-line", alert: "bg-act-bg border-transparent text-act-text", good: "bg-good-bg border-transparent text-good-text", warm: "bg-sun-soft border-transparent text-[#6b4700]" }[tone];
  return (
    <div className={`rounded-[var(--radius-lg)] border p-4 ${bg}`}>
      <p className="text-[12.5px] font-semibold uppercase tracking-wide opacity-75">{label}</p>
      <p className="mt-1 font-display text-[32px] leading-none font-bold">{value}</p>
      {sub && <p className="mt-1.5 text-[12.5px] opacity-80">{sub}</p>}
    </div>
  );
}
export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
