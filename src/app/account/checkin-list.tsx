import Link from "next/link";
import { Icon } from "@/components/icons";
import { CHECKINS, type CheckinStatus } from "@/lib/checkins";

/** Check-ins, due ones first. `compact` shows only what's due (for the dashboard). */
export function CheckinList({ items, compact = false }: { items: CheckinStatus[]; compact?: boolean }) {
  const sorted = [...items].sort((a, b) => Number(b.due) - Number(a.due) || a.dueIn - b.dueIn);
  const shown = compact ? sorted.filter((x) => x.due) : sorted;
  if (!shown.length) return null;
  return (
    <ul className={`grid gap-3 ${compact ? "" : "md:grid-cols-2"}`}>
      {shown.map((s) => {
        const c = CHECKINS[s.id];
        return (
          <li key={s.id}>
            <Link href={`/account/checkin/${s.id}`} className={`group flex items-center gap-4 rounded-[var(--radius-xl)] border p-4 transition-shadow hover:shadow-[var(--shadow-md)] ${s.due ? "border-sun bg-sun-soft" : "border-line bg-surface"}`}>
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] ${s.due ? "bg-sun text-ink" : "bg-primary-soft text-primary"}`}><Icon name={c.icon} size={22} strokeWidth={2} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{c.title}</span>
                <span className="block text-sm text-muted">
                  {s.due ? `Due now · about ${c.minutes} min` : `Next in ${s.dueIn} ${s.dueIn === 1 ? "day" : "days"} · every ${s.every} days`}
                </span>
              </span>
              <span className={`hidden shrink-0 text-sm font-semibold whitespace-nowrap sm:inline ${s.due ? "text-ink" : "text-primary"}`}>{s.due ? "Answer now" : "Answer early"}</span>
              <Icon name="arrowRight" size={16} strokeWidth={2} className="shrink-0 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
