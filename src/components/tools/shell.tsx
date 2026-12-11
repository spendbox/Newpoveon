import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { BackButton } from "@/components/back-button";
import { PoveonMark } from "@/components/poveon-mark";
import type { Tool } from "@/lib/tools/registry";

/** "Free", "Plus" or "Free to start" pill. */
export function AccessPill({ tool, onDark = false }: { tool: Tool; onDark?: boolean }) {
  if (tool.access === "free") return <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${onDark ? "bg-white/15 text-white" : "bg-good-bg text-good-text"}`}>Free</span>;
  if (tool.access === "plus") return <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[12px] font-semibold text-[#FFD166]"><Icon name="sparkle" size={12} strokeWidth={2.4} />Plus</span>;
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

/**
 * The frame every tool page sits in: a quiet top bar, the tool's name and promise, the tool itself,
 * then why it works (with its source) and the safety line.
 */
export function ToolPage({ tool, children, intro, hideHead = false }: { tool: Tool; children: ReactNode; intro?: ReactNode; hideHead?: boolean }) {
  return (
    <div className="flex flex-1 flex-col bg-ground">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-[520px] items-center justify-between gap-2 px-3">
          <BackButton fallback="/tools" className="hover:bg-surface-2" />
          <Link href="/tools" className="flex items-center gap-2 text-[15px] font-semibold"><PoveonMark size={22} />Tools</Link>
          <span className="w-11" aria-hidden="true" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[520px] px-5 pt-6 pb-16">
        {!hideHead && (
          <div className="mb-6 flex items-start gap-4">
            <ToolIcon tool={tool} size={56} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><h1 className="text-[28px] leading-tight font-bold">{tool.name}</h1><AccessPill tool={tool} /></div>
              <p className="mt-1 text-[16px] leading-snug text-muted">{intro ?? tool.tagline}</p>
            </div>
          </div>
        )}
        {children}
        <WhyItWorks tool={tool} />
        <p className="mt-6 text-center text-[13px] leading-5 text-subtle">
          This tool supports your health. It is not a diagnosis. If you feel unwell, talk to a doctor. In an emergency call <a href="tel:112" className="underline">112</a>.
        </p>
      </main>
    </div>
  );
}

export function WhyItWorks({ tool }: { tool: Tool }) {
  return (
    <details className="group mt-8 rounded-[var(--radius-lg)] border border-line bg-surface p-4 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex min-h-[28px] cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold">
        <span className="inline-flex items-center gap-2"><Icon name="shield" size={18} strokeWidth={2} className="text-primary" />Why this works</span>
        <Icon name="arrowRight" size={16} strokeWidth={2} className="transition-transform group-open:rotate-90" />
      </summary>
      <p className="mt-3 text-[15px] leading-6 text-ink/90">{tool.why}</p>
      <p className="mt-2 text-xs leading-5 text-subtle">Source: {tool.source}</p>
    </details>
  );
}
