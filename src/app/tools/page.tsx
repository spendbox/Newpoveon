import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader, WRAP, EYEBROW } from "@/components/page-hero";
import { Icon } from "@/components/icons";
import { AccessPill, ToolIcon } from "@/components/tools/shell";
import { NEEDS, TOOLS, toolBySlug, type Tool } from "@/lib/tools/registry";

export const metadata: Metadata = {
  title: "Health tools that work",
  description: "Calm down in 3 minutes, find your true blood pressure, sleep better, understand your lab results and look after your family. Proven methods, made simple.",
};

function ToolCard({ tool }: { tool: Tool }) {
  return (
    <Link href={`/tools/${tool.slug}`}
      className={`group flex h-full items-center gap-4 rounded-[var(--radius-xl)] border border-line bg-surface p-4 transition-[box-shadow,transform,border-color] hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--shadow-md)] active:scale-[.99] sm:flex-col sm:items-stretch sm:gap-3 sm:p-5 ${tool.comingSoon ? "opacity-75" : ""}`}>
      <div className="flex items-start justify-between gap-3"><ToolIcon tool={tool} /><span className="hidden sm:inline-flex"><AccessPill tool={tool} /></span></div>
      <div className="min-w-0 flex-1">
        <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[18px] leading-tight font-bold sm:text-[20px]">{tool.name}<span className="sm:hidden"><AccessPill tool={tool} /></span></h3>
        <p className="mt-1 text-[14px] leading-snug text-muted sm:text-[15px]">{tool.tagline}</p>
        <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-subtle sm:hidden"><Icon name="clock" size={13} strokeWidth={2} />{tool.time}</p>
      </div>
      <Icon name="arrowRight" size={18} strokeWidth={2.4} className="shrink-0 text-primary sm:hidden" />
      <p className="hidden items-center justify-between text-[13px] font-semibold text-subtle sm:flex">
        <span className="inline-flex items-center gap-1.5"><Icon name="clock" size={14} strokeWidth={2} />{tool.time}</span>
        <span className="inline-flex items-center gap-1 text-primary">{tool.comingSoon ? "Learn more" : "Open"} <Icon name="arrowRight" size={14} strokeWidth={2.4} className="transition-transform group-hover:translate-x-0.5" /></span>
      </p>
    </Link>
  );
}

const FEATURED = ["calm-meter", "bp-week", "family-watch"].map((s) => toolBySlug(s)!);

/** Public: every Poveon tool, grouped by what people need help with. */
export default function ToolsPage() {
  return (
    <main className="w-full min-w-0">
      <div className="bg-[#0E2A24] text-white">
        <SiteHeader back />
        <section className={`${WRAP} pt-4 pb-10 md:pt-10 md:pb-16`}>
          <p className={`${EYEBROW} text-[#8FD3BF]`}>Poveon tools</p>
          <h1 className="mt-3 max-w-3xl text-[40px] leading-[1] font-bold tracking-[-0.03em] md:text-[64px]">
            Small tools. <span className="text-[#FFD166]">Real results.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[17px] text-white/75 md:text-[19px]">Each one is built on a method doctors trust, made simple enough to use on your phone in a few minutes. Most are free, and nothing leaves your phone unless you send it.</p>

          <div className="mt-8 grid gap-3 md:grid-cols-3">
            {FEATURED.map((t) => (
              <Link key={t.slug} href={`/tools/${t.slug}`} className="group flex items-center gap-4 rounded-[var(--radius-xl)] bg-white/[.07] p-4 ring-1 ring-white/10 transition hover:bg-white/[.12] active:scale-[.99]">
                <ToolIcon tool={t} size={52} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2"><span className="text-[18px] font-bold">{t.name}</span><AccessPill tool={t} onDark /></span>
                  <span className="mt-0.5 block text-[14px] leading-snug text-white/70">{t.tagline}</span>
                </span>
                <Icon name="arrowRight" size={18} strokeWidth={2.4} className="shrink-0 text-white/60 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <div className={`${WRAP} py-10 md:py-14`}>
        <nav aria-label="Jump to" className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {NEEDS.map((n) => (
            <a key={n.id} href={`#${n.id}`} className="shrink-0 rounded-full border border-line-strong bg-surface px-4 py-2 text-[14px] font-semibold hover:border-ink/40">{n.title}</a>
          ))}
        </nav>

        {NEEDS.map((n) => {
          const tools = TOOLS.filter((t) => t.need === n.id);
          return (
            <section key={n.id} id={n.id} className="mb-12 scroll-mt-6">
              <h2 className="text-[28px] leading-tight font-bold md:text-[34px]">{n.title}</h2>
              <p className="mt-1 text-[16px] text-muted">{n.sub}</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {tools.map((t) => <ToolCard key={t.slug} tool={t} />)}
              </div>
            </section>
          );
        })}

        <section className="mt-4 grid gap-6 rounded-[var(--radius-xl)] bg-ink p-6 text-white md:grid-cols-[1.2fr_1fr] md:p-10">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#FFD166]"><Icon name="sparkle" size={14} strokeWidth={2.4} />Poveon Plus</p>
            <h2 className="mt-4 text-[30px] leading-tight font-bold text-white md:text-[40px]">Go further with Plus</h2>
            <p className="mt-3 max-w-md text-[16px] text-white/75">Full programmes for sleep and mood, BP reports to share with a doctor, Family Watch, and soon, photo reading for BP monitors, plates and lab results. It comes with your Poveon plan.</p>
          </div>
          <ul className="flex flex-col gap-3 self-center">
            {TOOLS.filter((t) => t.access !== "free" && !t.comingSoon).map((t) => (
              <li key={t.slug}><Link href={`/tools/${t.slug}`} className="flex items-center gap-3 rounded-[var(--radius-md)] bg-white/[.06] px-4 py-3 hover:bg-white/[.1]"><Icon name={t.icon} size={18} strokeWidth={2} className="shrink-0 text-[#8FD3BF]" /><span className="min-w-0"><span className="block text-[15px] font-semibold">{t.name}</span><span className="block text-[13px] text-white/60">{t.freePart ? `Free: ${t.freePart.toLowerCase()}` : "Plus"}</span></span><Icon name="arrowRight" size={16} strokeWidth={2.4} className="ml-auto shrink-0 text-white/50" /></Link></li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
