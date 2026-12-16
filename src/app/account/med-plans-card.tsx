import Link from "next/link";
import { Icon } from "@/components/icons";
import type { PlanRow } from "@/lib/meds/server";
import { sentAt } from "./medicines/plan-view";

const RECENT_DAYS = 14;

function Row({ p }: { p: PlanRow }) {
  const names = p.plan.items?.map((i) => i.name.split(" (")[0]) ?? [];
  return (
    <li>
      <Link href={`/account/medicines/${p.id}`} className="flex min-h-[64px] items-center gap-3 rounded-[var(--radius-md)] px-2 py-2 hover:bg-surface-2">
        <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#EAF4EF] text-[#136F58]">
          <Icon name="pill" size={19} strokeWidth={2} />
          {!p.opened_at && <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#D9452B]" aria-label="New" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15.5px] font-semibold">{names.length ? names.join(", ") : "Ask a pharmacist"}{p.person ? <span className="font-normal text-muted"> · {p.person}</span> : null}</span>
          <span className="block text-[13px] text-muted">Sent {sentAt(p.created_at)}</span>
        </span>
        <Icon name="arrowRight" size={17} strokeWidth={2.2} className="shrink-0 text-muted" />
      </Link>
    </li>
  );
}

/** Medicine plans from Dr. Pove on Home: recent ones open, older ones folded away. Tap one to open it. */
export function MedPlansCard({ plans, now }: { plans: PlanRow[]; now: number }) {
  if (!plans.length) return null;
  const cutoff = now - RECENT_DAYS * 86_400_000;
  const recent = plans.filter((p, i) => i === 0 || new Date(p.created_at).getTime() >= cutoff).slice(0, 3);
  const older = plans.filter((p) => !recent.includes(p));
  return (
    <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3 px-2 pt-1">
        <h2 className="text-[17px] font-bold">Medicine plans</h2>
        <span className="text-[12.5px] text-muted">Check with a pharmacist first</span>
      </div>
      <ul className="mt-1">{recent.map((p) => <Row key={p.id} p={p} />)}</ul>
      {older.length > 0 && (
        <details className="group mt-1 border-t border-line">
          <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between px-2 text-[14.5px] font-semibold text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
            Older plans ({older.length})<Icon name="arrowRight" size={16} strokeWidth={2.2} className="transition group-open:rotate-90" />
          </summary>
          <ul>{older.map((p) => <Row key={p.id} p={p} />)}</ul>
        </details>
      )}
    </section>
  );
}
