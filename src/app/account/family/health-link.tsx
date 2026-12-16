import Link from "next/link";
import { Icon } from "@/components/icons";
import type { HealthProfile } from "@/lib/meds/server";

/** A family member's health details at a glance, with a link to fill them in or change them. */
export function HealthDetailsLink({ memberId, name, h, className = "" }: { memberId: string; name: string; h: HealthProfile; className?: string }) {
  const empty = !h.updated_at;
  const bits = empty ? [] : [
    h.allergies.length ? `Allergic to ${h.allergies.join(", ")}` : h.no_allergies ? "No known allergies" : "",
    h.conditions.length ? `${h.conditions.length} condition${h.conditions.length === 1 ? "" : "s"}` : "",
    h.medicines.length ? `${h.medicines.length} medicine${h.medicines.length === 1 ? "" : "s"}` : h.no_medicines ? "No medicines" : "",
  ].filter(Boolean);
  return (
    <Link href={`/account/family/${memberId}/health`} className={`flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-line bg-surface px-4 py-4 hover:bg-surface-2 ${className}`}>
      <span className="flex min-w-0 items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-act-bg text-act-text"><Icon name="shield" size={20} strokeWidth={2} /></span>
        <span className="min-w-0">
          <span className="block text-[15.5px] font-semibold">{name}&apos;s health details</span>
          <span className="block truncate text-[14px] text-muted">{empty ? "Allergies, conditions, medicines. Add them so Dr. Pove can check medicines safely." : bits.join(" · ") || "Saved"}</span>
        </span>
      </span>
      <span className={`inline-flex min-h-[36px] shrink-0 items-center rounded-full px-3.5 text-[14px] font-semibold ${empty ? "bg-ink text-white" : "text-muted"}`}>{empty ? "Add" : <Icon name="arrowRight" size={18} strokeWidth={2.2} />}</span>
    </Link>
  );
}
