import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { Avatar } from "./people-switcher";

export type Need = { href: string; title: string; note?: string; icon?: IconName; person?: { id: string; name: string }; tone: "act" | "check" };

/** One list of what's waiting, for you and for everyone you look after. Empty means all done. */
export function NeedsYou({ needs }: { needs: Need[] }) {
  if (!needs.length) {
    return (
      <section className="flex items-center gap-3 rounded-[28px] border border-white bg-surface/75 p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-calm-blue-soft text-ink"><Icon name="check" size={20} strokeWidth={2.6} /></span>
        <p className="text-[15px]"><b className="font-semibold">Nothing waiting.</b> <span className="text-muted">You&apos;re all caught up.</span></p>
      </section>
    );
  }
  return (
    <section aria-labelledby="needs-you" className="rounded-[28px] border border-white bg-surface/75 p-3 md:p-4">
      <h2 id="needs-you" className="mb-2 flex items-baseline justify-between gap-2 px-1 pt-1 text-[17px] font-semibold">
        Waiting for you <span className="text-[13px] font-semibold text-muted">{needs.length}</span>
      </h2>
      <ul className="flex flex-col gap-2">
        {needs.map((n) => (
          <li key={n.href + n.title}>
            <Link href={n.href} className="flex items-center gap-3 rounded-[20px] bg-surface p-3 transition hover:shadow-[var(--shadow-md)]">
              {n.person ? <Avatar id={n.person.id} name={n.person.name} size={40} /> : (
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${n.tone === "act" ? "bg-coral-soft text-[#B23A1E]" : "bg-sun-soft text-[#8A5A00]"}`}><Icon name={n.icon ?? "alert"} size={19} strokeWidth={2.2} /></span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] leading-snug font-semibold">{n.title}</span>
                {n.note && <span className="block truncate text-[13px] text-muted">{n.note}</span>}
              </span>
              {n.tone === "act" && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#D9452B]" aria-label="Needs action" />}
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line-strong"><Icon name="arrowRight" size={15} strokeWidth={2.4} /></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
