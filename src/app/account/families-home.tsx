import Link from "next/link";
import { Icon } from "@/components/icons";
import type { PersonView } from "@/lib/families/summary";

export interface HomeFamily { id: string; name: string; people: PersonView[] }

const dot = { act: "bg-[#B23A1E]", check: "bg-[#D99A1E]", good: "bg-[#2E9E6B]" } as const;
const worst = (p: PersonView) => (p.areas.some((a) => a.status === "act") ? "act" : p.areas.some((a) => a.status === "check") ? "check" : p.areas.length ? "good" : null);

function RowLink({ href, className, children }: { href?: string; className: string; children: React.ReactNode }) {
  return href ? <Link href={href} className={className}>{children}</Link> : <div className={className}>{children}</div>;
}

/** Your families on the home page: one card each, tap to see who is in it and how they are doing. */
export function FamiliesOnHome({ families, unplaced = [] }: { families: HomeFamily[]; unplaced?: PersonView[] }) {
  const groups: (HomeFamily & { loose?: boolean })[] = [...families, ...(unplaced.length ? [{ id: "loose", name: "Not in a family yet", people: unplaced, loose: true }] : [])];
  if (!groups.length) return null;
  return (
    <section aria-labelledby="fam-h" className="mt-6">
      <h2 id="fam-h" className="mb-2 flex items-baseline justify-between px-1 text-[17px] font-semibold">Your families <Link href="/account/families" className="text-[13px] font-semibold text-primary">Manage</Link></h2>
      <ul className="flex flex-col gap-2">
        {groups.map((f) => (
          <li key={f.id}>
            <details className="group rounded-[24px] border border-white bg-surface/80 shadow-[var(--shadow-sm)]">
              <summary className="flex min-h-[64px] cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"><Icon name="family" size={22} strokeWidth={2} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px] font-semibold">{f.name}</span>
                  <span className="block text-[13px] text-muted">{f.people.length} {f.people.length === 1 ? "person" : "people"} · tap to see</span>
                </span>
                <Icon name="arrowRight" size={18} strokeWidth={2} />
              </summary>
              <div className="border-t border-line px-4 pb-4">
                <ul className="divide-y divide-line">
                  {f.people.map((p) => {
                    const w = worst(p);
                    return (
                      <li key={p.key}>
                       <RowLink href={p.href} className="flex items-center gap-3 py-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[15px] font-bold text-primary">{p.name.slice(0, 1).toUpperCase()}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-semibold">{p.name}{p.you && " (you)"}</span>
                          <span className="block truncate text-[12.5px] text-muted">{p.hidden ? "Summary hidden" : w === "act" ? "Needs action" : w === "check" ? "Worth a look" : w === "good" ? "Looking good" : "Not started yet"}{p.note ? ` · ${p.note}` : ""}</span>
                        </span>
                        {w && !p.hidden && <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full ${dot[w]}`} />}
                        {p.href && <Icon name="arrowRight" size={15} strokeWidth={2} />}
                       </RowLink>
                      </li>
                    );
                  })}
                </ul>
                {f.loose
                  ? <Link href="/account/families" className="mt-2 flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-line-strong text-[14px] font-semibold hover:bg-ground">Put them in a family</Link>
                  : <Link href={`/account/families/${f.id}`} className="mt-2 flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-line-strong text-[14px] font-semibold hover:bg-ground">Open {f.name}</Link>}
              </div>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
