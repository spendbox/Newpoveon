import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { BackButton } from "@/components/back-button";
import { PoveonMark } from "@/components/poveon-mark";
import { MarkActive } from "@/components/mark-active";
import { READY_TOOLS, type Tool } from "@/lib/tools/registry";
import { AccountLink } from "@/components/account-link";
import { HomeLink } from "@/components/home-link";
import { ForPerson } from "./person";
import { ToolVideo } from "./tool-video";

/** "Free", "Plus" or "Free to start" pill. */
export function AccessPill({ tool, onDark = false }: { tool: Tool; onDark?: boolean }) {
  if (tool.comingSoon) return <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap ${onDark ? "bg-white/15 text-white" : "bg-lavender-soft text-[#4B3FC2]"}`}>Coming soon</span>;
  if (tool.access === "free") return <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${onDark ? "bg-white/15 text-white" : "bg-good-bg text-good-text"}`}>Free</span>;
  if (tool.access === "plus") return <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[12px] font-semibold text-[#FFD166]"><Icon name="plus" size={12} strokeWidth={3} />Plus</span>;
  return <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${onDark ? "bg-white/15 text-white" : "bg-sun-soft text-check-text"}`}>Free to start</span>;
}

/** The round tinted icon used on cards and tool tops. */
export function ToolIcon({ tool, size = 48 }: { tool: Tool; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-[16px]" style={{ width: size, height: size, background: tool.tint, color: tool.ink }}>
      <Icon name={tool.icon} size={Math.round(size * 0.5)} strokeWidth={2.2} />
    </span>
  );
}

const NAV = [
  { href: "/tools", label: "All tools" },
  { href: "/doctor", label: "Get help" },
  { href: "/home-tests", label: "Lab tests" },
];

/** The top bar on every tool: back, the Poveon Tools mark, the main links and the account. */
export function ToolsHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-3 md:h-16 md:px-8">
        <div className="flex min-w-0 items-center gap-1 md:gap-3">
          <BackButton fallback="/tools" className="hover:bg-surface-2 md:hidden" />
          <HomeLink label="Poveon home" className="hidden md:block"><PoveonMark size={28} /></HomeLink>
          <Link href="/tools" className="flex items-center gap-2 rounded-full px-2 py-1.5 text-[14px] font-semibold md:text-[15.5px]"><span className="md:hidden"><PoveonMark size={22} /></span>Tools</Link>
        </div>
        <nav aria-label="Main" className="flex items-center gap-1">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="hidden min-h-[44px] items-center rounded-full px-3 text-[14px] font-medium text-muted hover:bg-surface-2 hover:text-ink md:inline-flex">{n.label}</Link>)}
          <span className="hidden md:block"><AccountLink /></span>
          <Link href="/account" aria-label="My dashboard" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-2 md:hidden"><Icon name="user" size={20} strokeWidth={2.2} /></Link>
        </nav>
      </div>
    </header>
  );
}

/** Other tools for the same need, to try next. */
function Related({ tool }: { tool: Tool }) {
  const same = READY_TOOLS.filter((t) => t.need === tool.need && t.slug !== tool.slug);
  const list = [...same, ...READY_TOOLS.filter((t) => ["calm-meter", "bp-week", "heart-rewind"].includes(t.slug) && t.slug !== tool.slug && !same.includes(t))].slice(0, 3);
  return (
    <section>
      <h2 className="text-[12.5px] font-semibold tracking-[0.06em] text-muted uppercase">Try next</h2>
      <ul className="mt-3 flex flex-col gap-2">
        {list.map((t) => (
          <li key={t.slug}>
            <Link href={`/tools/${t.slug}`} className="flex min-h-[64px] items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-3 transition hover:border-line-strong hover:shadow-[var(--shadow-sm)]">
              <ToolIcon tool={t} size={40} />
              <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">{t.name}</span><span className="block truncate text-[12.5px] text-muted">{t.tagline}</span></span>
              <Icon name="arrowRight" size={16} strokeWidth={2.4} className="shrink-0 text-primary" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * The frame every tool page sits in: the tools bar, the tool's name and promise, who it's for, the
 * tool itself, then why it works (with its source), other tools and the safety line. On a phone it
 * is one column; on a computer the tool sits on the left with the extra detail beside it.
 */
export function ToolPage({ tool, children, intro, hideHead = false }: { tool: Tool; children: ReactNode; intro?: ReactNode; hideHead?: boolean }) {
  return (
    <div className="flex flex-1 flex-col bg-ground">
      {!tool.comingSoon && <MarkActive />}
      <ToolsHeader />
      <main className="mx-auto w-full max-w-[1040px] px-5 pt-6 pb-16 md:px-8 md:pt-10 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-12">
        <div className="mx-auto w-full max-w-[560px] lg:mx-0 lg:max-w-none">
          {!hideHead && (
            <div className="mb-6 flex items-start gap-4">
              <ToolIcon tool={tool} size={56} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><h1 className="text-[26.5px] leading-tight font-bold md:text-[32.5px]">{tool.name}</h1><AccessPill tool={tool} /></div>
                <p className="mt-1 text-[15px] leading-snug text-muted md:text-[15.5px]">{intro ?? tool.tagline}</p>
                {!tool.comingSoon && <ToolVideo tool={tool} />}
              </div>
            </div>
          )}
          {tool.comingSoon ? <ComingSoon tool={tool} /> : hideHead ? children : <ForPerson tool={tool}>{children}</ForPerson>}
        </div>
        <aside className="mx-auto mt-8 flex w-full max-w-[560px] flex-col gap-6 lg:sticky lg:top-24 lg:mx-0 lg:mt-0 lg:max-w-none">
          <p className="hidden items-center gap-3 text-[13px] font-semibold text-muted lg:flex">
            <span className="inline-flex items-center gap-1.5"><Icon name="clock" size={15} strokeWidth={2} />{tool.time}</span><AccessPill tool={tool} />
          </p>
          <WhyItWorks tool={tool} />
          {!hideHead && <Related tool={tool} />}
          <p className="text-center text-[12.5px] leading-5 text-subtle lg:text-left">
            This tool supports your health. It is not a diagnosis. If you feel unwell, talk to a doctor. In an emergency call <a href="tel:112" className="underline">112</a>.
          </p>
        </aside>
      </main>
    </div>
  );
}

/** In place of a tool that isn't ready yet. */
function ComingSoon({ tool }: { tool: Tool }) {
  return (
    <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-6 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-lavender-soft text-[#4B3FC2]"><Icon name="clock" size={26} strokeWidth={2.2} /></span>
      <h2 className="mt-4 text-[22.5px] leading-tight font-bold">{tool.name} is coming soon</h2>
      <p className="mx-auto mt-2 max-w-sm text-[15px] leading-6 text-muted">We&apos;re putting the finishing touches on it. In the meantime, these tools are ready to use.</p>
      <Link href="/tools" className="mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-6 text-[15px] font-semibold text-white">See all tools<Icon name="arrowRight" size={16} strokeWidth={2.4} /></Link>
    </section>
  );
}

export function WhyItWorks({ tool }: { tool: Tool }) {
  return (
    <details className="group rounded-[var(--radius-lg)] border border-line bg-surface p-4 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex min-h-[28px] cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-semibold">
        <span className="inline-flex items-center gap-2"><Icon name="shield" size={18} strokeWidth={2} className="text-primary" />Why this works</span>
        <Icon name="arrowRight" size={16} strokeWidth={2} className="transition-transform group-open:rotate-90" />
      </summary>
      <p className="mt-3 text-[14px] leading-6 text-ink/90">{tool.why}</p>
      <p className="mt-2 text-xs leading-5 text-subtle">Source: {tool.source}</p>
    </details>
  );
}
