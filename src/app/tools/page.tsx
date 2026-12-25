import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader, WRAP, EYEBROW } from "@/components/page-hero";
import { Icon } from "@/components/icons";
import { AccessPill, ToolIcon } from "@/components/tools/shell";
import { NEEDS, TOOLS, toolBySlug, type Tool } from "@/lib/tools/registry";
import { GAMES } from "@/lib/brain/games";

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
        <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[16.5px] leading-tight font-bold sm:text-[18.5px]">{tool.name}<span className="sm:hidden"><AccessPill tool={tool} /></span></h3>
        <p className="mt-1 text-[13px] leading-snug text-muted sm:text-[14px]">{tool.tagline}</p>
        <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-subtle sm:hidden"><Icon name="clock" size={13} strokeWidth={2} />{tool.time}</p>
      </div>
      <Icon name="arrowRight" size={18} strokeWidth={2.4} className="shrink-0 text-primary sm:hidden" />
      <p className="hidden items-center justify-between text-[12.5px] font-semibold text-subtle sm:flex">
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
      <div>
        <SiteHeader back light />
        <section className={`${WRAP} pt-4 pb-10 md:pt-10 md:pb-16`}>
          <p className={`${EYEBROW} text-muted`}>Poveon tools</p>
          <h1 className="mt-3 max-w-3xl text-[38.5px] leading-[1] font-bold tracking-[-0.03em] md:text-[62.5px]">
            Small tools. <span className="text-subtle">Real results.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[15.5px] text-muted md:text-[17.5px]">Each one is built on a method doctors trust, made simple enough to use on your phone in a few minutes. Most are free, and nothing leaves your phone unless you send it.</p>

          <div className="mt-8 grid gap-3 md:grid-cols-3">
            {FEATURED.map((t) => (
              <Link key={t.slug} href={`/tools/${t.slug}`} className="group flex items-center gap-4 rounded-[var(--radius-xl)] border border-white bg-surface/75 p-4 transition hover:bg-surface hover:shadow-[var(--shadow-md)] active:scale-[.99]">
                <ToolIcon tool={t} size={52} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2"><span className="text-[16.5px] font-bold">{t.name}</span><AccessPill tool={t} /></span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-muted">{t.tagline}</span>
                </span>
                <Icon name="arrowRight" size={18} strokeWidth={2.4} className="shrink-0 text-subtle transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <div className={`${WRAP} py-10 md:py-14`}>
        <nav aria-label="Jump to" className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {NEEDS.map((n) => (
            <a key={n.id} href={`#${n.id}`} className="shrink-0 rounded-full border border-line-strong bg-surface px-4 py-2 text-[13px] font-semibold hover:border-ink/40">{n.title}</a>
          ))}
          <a href="#brain" className="shrink-0 rounded-full border border-line-strong bg-surface px-4 py-2 text-[13px] font-semibold hover:border-ink/40">Brain games</a>
        </nav>

        {NEEDS.map((n) => {
          const tools = TOOLS.filter((t) => t.need === n.id);
          return (
            <section key={n.id} id={n.id} className="mb-12 scroll-mt-6">
              <h2 className="text-[26.5px] leading-tight font-bold md:text-[32.5px]">{n.title}</h2>
              <p className="mt-1 text-[15px] text-muted">{n.sub}</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {tools.map((t) => <ToolCard key={t.slug} tool={t} />)}
              </div>
            </section>
          );
        })}

        <section id="brain" className="mb-12 scroll-mt-6">
          <h2 className="text-[26.5px] leading-tight font-bold md:text-[32.5px]"><Link href="/brain" className="hover:underline">Brain games</Link></h2>
          <p className="mt-1 text-[15px] text-muted">Test your memory, speed and reasoning with Pove. Free to play, new questions every time.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {GAMES.map((g) => {
              const inner = (
                <>
                  <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-primary-soft text-[#136f58]"><Icon name={g.icon} size={24} strokeWidth={2.2} /></span>
                  <span className="min-w-0 flex-1"><span className="block text-[15.5px] font-semibold">{g.name}</span><span className="block text-[13px] leading-snug text-muted">{g.tagline}</span>
                    <span className="mt-1 block text-[12.5px] font-semibold text-subtle">{g.built ? g.time : "Coming soon"}</span></span>
                </>
              );
              return g.built
                ? <Link key={g.slug} href={g.path} className="pv-lift flex items-center gap-4 rounded-[var(--radius-xl)] border border-line bg-surface p-4">{inner}<Icon name="arrowRight" size={18} strokeWidth={2.4} className="shrink-0 text-subtle" /></Link>
                : <div key={g.slug} className="flex items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-line bg-surface/60 p-4 opacity-75">{inner}</div>;
            })}
          </div>
        </section>

        <section className="mt-4 grid gap-6 rounded-[var(--radius-xl)] border border-white bg-sun-soft p-6 md:grid-cols-[1.2fr_1fr] md:p-10">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-[12.5px] font-semibold text-[#FFD166]"><Icon name="plus" size={14} strokeWidth={3} />Poveon Plus</p>
            <h2 className="mt-4 text-[28.5px] leading-tight font-bold md:text-[38.5px]">Go further with Plus</h2>
            <p className="mt-3 max-w-md text-[15px] text-muted">Full programmes for sleep and mood, BP reports to share with a doctor, Family Watch, and soon, photo reading for BP monitors, plates and lab results. It comes with your Poveon plan.</p>
          </div>
          <ul className="flex flex-col gap-3 self-center">
            {TOOLS.filter((t) => t.access !== "free" && !t.comingSoon).map((t) => (
              <li key={t.slug}><Link href={`/tools/${t.slug}`} className="flex items-center gap-3 rounded-[var(--radius-md)] bg-surface px-4 py-3 hover:shadow-[var(--shadow-md)]"><Icon name={t.icon} size={18} strokeWidth={2} className="shrink-0 text-[#7A4A00]" /><span className="min-w-0"><span className="block text-[14px] font-semibold">{t.name}</span><span className="block text-[12.5px] text-muted">{t.freePart ? `Free: ${t.freePart.toLowerCase()}` : "Plus"}</span></span><Icon name="arrowRight" size={16} strokeWidth={2.4} className="ml-auto shrink-0 text-subtle" /></Link></li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
