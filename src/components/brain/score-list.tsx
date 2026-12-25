import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon } from "@/components/icons";
import { GAMES } from "@/lib/brain/games";
import type { LatestScore } from "@/lib/brain/server";

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" });

/**
 * The five games, each with your latest score (or brain age) if you've played. `compact` is the short list
 * on the Home card; the full version is a grid of colourful game tiles, Brain Age first and wide.
 */
export function ScoreList({ scores, compact = false }: { scores: LatestScore[]; compact?: boolean }) {
  const games = GAMES.filter((g) => g.built);
  if (compact) {
    return (
      <ul className="grid">
        {games.map((g) => {
          const s = scores.find((x) => x.game === g.slug);
          return (
            <li key={g.slug}>
              <Link href={g.path} className="flex min-h-[64px] items-center gap-3 rounded-[var(--radius-md)] px-2 py-2 hover:bg-surface-2">
                <span className="grid size-10 shrink-0 place-items-center rounded-[13px] text-white" style={{ background: g.theme.accent }}><Icon name={g.icon} size={19} strokeWidth={2.2} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-semibold">{g.name}</span>
                  <span className="block text-[12.5px] leading-snug text-muted">{s ? `${s.plays} play${s.plays === 1 ? "" : "s"} · last ${fmt.format(new Date(s.at))}${s.best > s.score ? ` · best ${s.best}` : ""}` : `Not played yet · ${g.time}`}</span>
                </span>
                {s
                  ? <span className="shrink-0 text-right"><span className="block text-[20.5px] leading-none font-bold tabular-nums">{s.headline ? s.headline.value : s.score}</span><span className="text-[11.5px] text-muted">{s.headline ? "brain age" : "score"}</span></span>
                  : <span className="shrink-0 rounded-full bg-ink px-3.5 py-1.5 text-[12.5px] font-bold text-white">Play</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }
  const ordered = [...games.filter((g) => g.slug === "brain-age"), ...games.filter((g) => g.slug !== "brain-age")];
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {ordered.map((g, i) => {
        const s = scores.find((x) => x.game === g.slug);
        const wide = i === 0;
        const vars = { "--ga": g.theme.accent, "--gd": g.theme.deep, "--gs": g.theme.soft, "--go": g.theme.on } as CSSProperties;
        return (
          <li key={g.slug} className={wide ? "sm:col-span-2" : ""} style={vars}>
            <Link href={g.path} className={`group relative flex h-full flex-col overflow-hidden rounded-[26px] p-4 transition-transform active:scale-[.98] md:hover:-translate-y-0.5 ${wide ? "bg-[linear-gradient(135deg,var(--ga),var(--gd))] text-white shadow-[0_20px_40px_-24px_var(--gd)]" : "bg-[var(--gs)] text-[var(--go)]"}`}>
              <span aria-hidden className={`absolute -top-10 -right-8 size-32 rounded-full ${wide ? "bg-white/10" : "bg-[var(--ga)]/[.08]"}`} />
              <span className="relative flex items-start gap-3">
                <span className={`grid size-12 shrink-0 place-items-center rounded-[16px] ${wide ? "bg-white/18 ring-1 ring-white/25" : "bg-[var(--ga)] text-white shadow-[0_10px_20px_-12px_var(--gd)]"}`}><Icon name={g.icon} size={24} strokeWidth={2.2} /></span>
                <span className="min-w-0 flex-1">
                  {wide && <span className="mb-1 inline-block rounded-full bg-[#FFD166] px-2.5 py-0.5 text-[11.5px] font-extrabold text-ink">Start here</span>}
                  <span className="block font-display text-[17.5px] leading-tight font-bold">{g.name}</span>
                  <span className={`mt-1 block text-[13px] leading-snug ${wide ? "text-white/85" : "opacity-80"}`}>{g.tagline}</span>
                </span>
              </span>
              <span className="relative mt-auto flex items-end justify-between gap-2 pt-4">
                <span className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${wide ? "bg-white/15" : "bg-white/70"}`}>{g.time}</span>
                {s ? (
                  <span className="text-right">
                    <span className="block font-display text-[26.5px] leading-none font-bold tabular-nums">{s.headline ? s.headline.value : s.score}</span>
                    <span className={`text-[12px] font-semibold ${wide ? "text-white/80" : "opacity-75"}`}>{s.headline ? "brain age" : s.best > s.score ? `last · best ${s.best}` : "last score"}</span>
                  </span>
                ) : (
                  <span className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-[13px] font-bold ${wide ? "bg-white text-[var(--gd)]" : "bg-[var(--ga)] text-white"}`}>
                    <Icon name="play" size={14} strokeWidth={2.6} />Play
                  </span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
