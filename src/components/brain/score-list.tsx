import Link from "next/link";
import { Icon } from "@/components/icons";
import { GAMES } from "@/lib/brain/games";
import type { LatestScore } from "@/lib/brain/server";

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" });

/** The five games, each with your latest score (or brain age) if you've played. */
export function ScoreList({ scores, compact = false }: { scores: LatestScore[]; compact?: boolean }) {
  return (
    <ul className={compact ? "grid" : "grid gap-3"}>
      {GAMES.filter((g) => g.built).map((g) => {
        const s = scores.find((x) => x.game === g.slug);
        return (
          <li key={g.slug}>
            <Link href={g.path} className={compact ? "flex min-h-[64px] items-center gap-3 rounded-[var(--radius-md)] px-2 py-2 hover:bg-surface-2" : "pv-lift flex items-center gap-4 rounded-[var(--radius-xl)] border border-line bg-surface p-4"}>
              <span className={`grid shrink-0 place-items-center bg-primary-soft text-[#136f58] ${compact ? "size-10 rounded-full" : "size-12 rounded-[14px]"}`}><Icon name={g.icon} size={compact ? 19 : 24} strokeWidth={2.2} /></span>
              <span className="min-w-0 flex-1">
                <span className={`block font-semibold ${compact ? "text-[15.5px]" : "text-[17px]"}`}>{g.name}</span>
                <span className="block text-[13px] leading-snug text-muted">
                  {s ? `${s.plays} play${s.plays === 1 ? "" : "s"} · last ${fmt.format(new Date(s.at))}${s.best > s.score ? ` · best ${s.best}` : ""}` : compact ? `Not played yet · ${g.time}` : `${g.tagline} ${g.time}.`}
                </span>
              </span>
              {s
                ? <span className="shrink-0 text-right"><span className="block text-[22px] leading-none font-bold tabular-nums">{s.headline ? s.headline.value : s.score}</span><span className="text-[11.5px] text-muted">{s.headline ? "brain age" : "score"}</span></span>
                : <span className="shrink-0 rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-bold text-white">Play</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
