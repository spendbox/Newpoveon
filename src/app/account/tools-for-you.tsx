import Link from "next/link";
import { Icon } from "@/components/icons";
import { ToolIcon } from "@/components/tools/shell";
import { toolBySlug } from "@/lib/tools/registry";
import { suggestTools } from "@/lib/tools/suggest";
import { shortName, type Person } from "@/lib/tools/people";

/**
 * "Tools for you" (or "Tools for Mum") on the dashboard: picked from what we know about the
 * selected person. Each opens the tool already set up for them.
 */
export function ToolsForYou({ person, className = "" }: { person: Person | undefined; className?: string }) {
  if (!person) return null;
  const list = suggestTools(person);
  if (!list.length) return null;
  const me = person.id === "me";
  return (
    <section className={className} aria-labelledby={`tools-${person.id}`}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 id={`tools-${person.id}`} className="text-[20.5px] font-bold">{me ? "Tools for you" : `Tools for ${shortName(person.name)}`}</h2>
          <p className="mt-0.5 text-[13px] text-muted">Picked from {me ? "your" : "their"} checks and what you&apos;ve saved.</p>
        </div>
        <Link href="/tools" className="inline-flex min-h-[44px] shrink-0 items-center gap-1 text-[13px] font-semibold text-primary">All tools<Icon name="arrowRight" size={14} strokeWidth={2.4} /></Link>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map(({ slug, reason }) => {
          const tool = toolBySlug(slug)!;
          return (
            <li key={slug}>
              <Link href={`/tools/${slug}?for=${person.id}`} className="group flex h-full items-start gap-3 rounded-[var(--radius-xl)] border border-line bg-surface p-4 transition hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--shadow-md)] active:scale-[.99]">
                <ToolIcon tool={tool} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2"><span className="text-[15.5px] font-bold">{tool.name}</span><span className="shrink-0 text-[12px] font-semibold text-subtle">{tool.time}</span></span>
                  <span className="mt-1 block text-[13px] leading-snug text-muted">{reason}</span>
                  <span className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-primary">Open<Icon name="arrowRight" size={14} strokeWidth={2.4} className="transition-transform group-hover:translate-x-0.5" /></span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
