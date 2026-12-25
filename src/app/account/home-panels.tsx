import Link from "next/link";
import { Icon } from "@/components/icons";
import { site } from "@/config/site";
import type { ResultCard } from "@/lib/scoring/results";

/** The dashboard's frosted panel: big, so it stays light. */
export const PANEL = "rounded-[28px] border border-white bg-surface/75";

/** "Good evening" in Lagos time, with today's date beside it. */
export function Greeting({ sub }: { sub?: string }) {
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: site.timeZone }).format(now));
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const date = new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long", timeZone: site.timeZone }).format(now);
  return (
    <header className="mb-4">
      <h1 className="text-[24px] leading-tight font-bold md:text-[30px]">{hello}</h1>
      <p className="mt-0.5 text-[13px] text-muted">{date}{sub && <> · {sub}</>}</p>
    </header>
  );
}

/** A small square-ish tile on Home: an icon or picture, a title and one short line. */
export const TILE = "flex min-h-[118px] flex-col justify-between gap-3 rounded-[24px] bg-surface p-4 ring-1 ring-line transition hover:shadow-[var(--shadow-md)]";

const DOT = { good: "#5B7FBF", check: "#FFC23D", act: "#E2553A" } as const;

export function HealthRing({ cards, className = "" }: { cards: ResultCard[]; className?: string }) {
  const total = cards.length || 1;
  const good = cards.filter((c) => c.status === "good").length;
  const notGood = cards.filter((c) => c.status !== "good");
  const C = 2 * Math.PI * 46;
  let at = 0;
  const arcs = (["good", "check", "act"] as const).map((s) => {
    const n = cards.filter((c) => c.status === s).length;
    const len = (n / total) * C;
    const arc = { s, len, at };
    at += len;
    return arc;
  }).filter((a) => a.len > 0);
  const text = !notGood.length ? "All looking good" : `${notGood.length} worth a look`;
  return (
    <Link href="/account/results" className={`${TILE} ${className}`}>
      <svg width="48" height="48" viewBox="0 0 120 120" role="img" aria-label={`${good} of ${cards.length} results looking good`} className="shrink-0">
        <circle cx="60" cy="60" r="46" fill="none" stroke="#E1E6EE" strokeWidth="18" />
        {arcs.map((a) => (
          <circle key={a.s} cx="60" cy="60" r="46" fill="none" stroke={DOT[a.s]} strokeWidth="18" strokeLinecap={arcs.length > 1 ? "butt" : "round"}
            strokeDasharray={`${Math.max(0, a.len - (arcs.length > 1 ? 4 : 0))} ${C}`} strokeDashoffset={-a.at} transform="rotate(-90 60 60)" />
        ))}
        <text x="60" y="72" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="34" fill="#161B22">{good}/{cards.length}</text>
      </svg>
      <span>
        <span className="block text-[15px] leading-tight font-bold">Your health</span>
        <span className={`mt-0.5 block text-[12.5px] ${notGood.some((c) => c.status === "act") ? "font-semibold text-act-text" : "text-muted"}`}>{text}</span>
      </span>
    </Link>
  );
}

/** No health check yet: a tile that starts it. */
export function StartCheckTile() {
  return (
    <Link href="/check" className={`${TILE} bg-[#EAF4EF] !ring-[#136F58]/15`}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#136F58] text-white"><Icon name="heart" size={22} strokeWidth={2.2} /></span>
      <span>
        <span className="block text-[15px] leading-tight font-bold">Health check</span>
        <span className="mt-0.5 block text-[12.5px] text-muted">10 minutes · start here</span>
      </span>
    </Link>
  );
}
