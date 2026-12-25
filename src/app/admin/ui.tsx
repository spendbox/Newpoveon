import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { DropMenu } from "./menu";

export const aInput = "min-h-[42px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm font-medium text-ink placeholder:text-subtle transition focus:border-accent focus:ring-4 focus:ring-accent/15 focus:outline-none";
export const aBtn = "inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold text-white shadow-[0_1px_2px_rgb(16_24_40/0.12)] transition hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50";
export const aBtnQuiet = "inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-ink transition hover:bg-surface-2 active:scale-[0.98]";

/** The page title, big, with an optional button on the right (like "+ Record payment"). */
export function H1({ children, sub, action }: { children: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0 max-w-3xl">
        <h1 className="text-[26.5px] leading-tight font-semibold tracking-tight sm:text-[30.5px]">{children}</h1>
        {sub && <p className="mt-1.5 text-sm text-muted">{sub}</p>}
      </div>
      {action && <div className="flex shrink-0 gap-2">{action}</div>}
    </div>
  );
}
/** A white panel with soft corners. No hard outline in light mode; a fine one in dark mode. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line/60 bg-surface p-4 shadow-[0_1px_2px_rgb(16_24_40/0.04)] sm:p-5 ${className}`}>{children}</div>;
}
/** A heading inside a card, with an optional arrow link to the full page. */
export function CardHead({ title, sub, href, children }: { title: ReactNode; sub?: ReactNode; href?: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[15.5px] font-semibold">{title}</h2>
        {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}{href && <ArrowLink href={href} />}</div>
    </div>
  );
}
/** The small square "open" button in a card's corner. */
export function ArrowLink({ href, label = "Open" }: { href: string; label?: string }) {
  return (
    <Link href={href} aria-label={label} title={label} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-muted transition hover:bg-line hover:text-ink">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9" /></svg>
    </Link>
  );
}
export type Tone = "green" | "red" | "amber" | "grey" | "violet" | "blue";
const TILE: Record<Tone, string> = {
  green: "bg-good-bg text-good-text", red: "bg-act-bg text-act-text", amber: "bg-check-bg text-check-text",
  grey: "bg-surface-2 text-muted", violet: "bg-lavender-soft text-lavender", blue: "bg-calm-blue-soft text-calm-blue",
};
/** A number card: coloured icon, title, big number and a short note, with an arrow to its page. */
export function StatTile({ icon, tone = "green", title, value, note, href, children }: { icon: IconName; tone?: Tone; title: string; value: ReactNode; note?: ReactNode; href?: string; children?: ReactNode }) {
  return (
    <Card className="flex min-w-0 flex-col !p-4">
      <div className="mb-3 flex items-start justify-between gap-2">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${TILE[tone]}`}><Icon name={icon} size={18} strokeWidth={2.3} /></span>
        {href && <ArrowLink href={href} label={`Open ${title.toLowerCase()}`} />}
      </div>
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-2.5 font-display text-[24.5px] leading-none font-semibold tabular sm:text-[28.5px]">{value}</p>
      {note && <p className="mt-1.5 text-xs text-muted">{note}</p>}
      {children}
    </Card>
  );
}
/** A small coloured pill with a dot, for a status (Paid, Refunded, New...). */
export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" }) {
  const t = { neutral: "bg-surface-2 text-muted", good: "bg-good-bg text-good-text", warn: "bg-check-bg text-check-text", bad: "bg-act-bg text-act-text" }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${t}`}><span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />{children}</span>;
}
/** A round picture made from someone's first letter. */
export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const hues = ["#2FA88A", "#5B7FBF", "#E07A5F", "#7C6CF0", "#D4A017", "#3D9BD1"];
  const h = hues[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % hues.length];
  return <span className="flex shrink-0 items-center justify-center rounded-full text-[12.5px] font-bold text-white uppercase" style={{ width: size, height: size, background: h }} aria-hidden="true">{name.trim().slice(0, 1) || "?"}</span>;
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
        <circle cx="21" cy="21" r="15.9155" fill="none" stroke="var(--chart-grid)" strokeWidth="3.2" />
        {shown.map((p, i) => {
          const len = lens[i];
          return <circle key={p.label} cx="21" cy="21" r="15.9155" fill="none" stroke={p.color} strokeWidth="3.2" strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={-(starts[i] + gap / 2)} />;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
        <span className={`font-display font-semibold leading-tight tabular ${big ? "text-[15.5px]" : "text-[19.5px]"}`}>{center}</span>
        {sub && <span className="mt-0.5 text-[11px] text-muted">{total ? sub : "No payments yet"}</span>}
      </div>
    </div>
  );
}
