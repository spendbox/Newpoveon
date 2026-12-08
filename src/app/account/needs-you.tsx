import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { Avatar } from "./people-switcher";

export type Need = { href: string; title: string; note?: string; icon?: IconName; person?: { id: string; name: string }; tone: "act" | "check" };

/** One list of what's waiting, for you and for everyone you look after. Empty means all done. */
export function NeedsYou({ needs }: { needs: Need[] }) {
  if (!needs.length) {
    return (
      <section className="flex items-center gap-3 rounded-[24px] border border-line bg-surface p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"><Icon name="check" size={20} strokeWidth={2.6} /></span>
        <p className="text-[15px]"><b className="font-semibold">Nothing waiting.</b> <span className="text-muted">You&apos;re all caught up.</span></p>
      </section>
    );
  }
  return (
    <section aria-labelledby="needs-you">
      <h2 id="needs-you" className="mb-3 flex items-center gap-2 text-[20px] font-bold">
        Waiting for you <span className="rounded-full bg-[#D9452B] px-2 py-0.5 text-[13px] font-bold text-white">{needs.length}</span>
      </h2>
      <ul className="divide-y divide-line overflow-hidden rounded-[24px] border border-line bg-surface">
        {needs.map((n) => (
          <li key={n.href + n.title}>
            <Link href={n.href} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-2">
              {n.person ? <Avatar id={n.person.id} name={n.person.name} size={40} /> : (
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${n.tone === "act" ? "bg-coral-soft text-[#B23A1E]" : "bg-sun-soft text-[#8A5A00]"}`}><Icon name={n.icon ?? "alert"} size={19} strokeWidth={2.2} /></span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] leading-snug font-semibold">{n.title}</span>
                {n.note && <span className="block truncate text-[13px] text-muted">{n.note}</span>}
              </span>
              {n.tone === "act" && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#D9452B]" aria-label="Needs action" />}
              <Icon name="arrowRight" size={16} strokeWidth={2.4} className="shrink-0 text-subtle" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
