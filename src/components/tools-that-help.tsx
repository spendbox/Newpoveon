import Link from "next/link";
import { Icon } from "@/components/icons";
import { helpersFor } from "@/lib/tools/for-result";

/** Tools and plans that help with one result. Sits near the top of the "how to improve it" page. */
export function ToolsThatHelp({ resultId, className = "" }: { resultId: string; className?: string }) {
  const list = helpersFor(resultId);
  if (!list.length) return null;
  return (
    <section className={className} aria-labelledby="tools-help">
      <h2 id="tools-help" className="font-display text-[24.5px] leading-tight font-bold tracking-tight md:text-[30.5px]">Tools that help</h2>
      <p className="mt-1 text-[14px] text-muted">Free, quick, and made for this result.</p>
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {list.map((h) => (
          <li key={h.href}>
            <Link href={h.href} className="group flex h-full items-center gap-3 rounded-[var(--radius-xl)] border border-line bg-surface p-3.5 transition hover:shadow-[var(--shadow-md)]">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]" style={{ background: h.tint, color: h.ink }}><Icon name={h.icon} size={22} strokeWidth={2.2} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] font-semibold tracking-[0.06em] text-subtle uppercase">{h.kind === "tool" ? "Tool" : "Your plan"}</span>
                <span className="block text-[15px] leading-snug font-semibold">{h.name}</span>
                {h.kind === "tool" && <span className="block text-[12.5px] leading-snug text-muted">{h.note}</span>}
              </span>
              <Icon name="arrowRight" size={16} strokeWidth={2.2} className="shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
