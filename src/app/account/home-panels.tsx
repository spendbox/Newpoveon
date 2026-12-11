import Link from "next/link";
import { Icon } from "@/components/icons";
import { site } from "@/config/site";
import type { ResultCard } from "@/lib/scoring/results";

/** The dashboard's frosted panel: big, so it stays light. */
export const PANEL = "rounded-[28px] border border-white bg-surface/75";

/** "Good morning, welcome back" in Lagos time, with today's date under it. */
export function Greeting({ sub }: { sub?: string }) {
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: site.timeZone }).format(now));
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const date = new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long", timeZone: site.timeZone }).format(now);
  return (
    <header className="mb-5">
      <h1 className="text-[30px] leading-[1.1] font-semibold md:text-[40px]"><span className="font-bold">{hello},</span> <span className="text-subtle">welcome back</span></h1>
      <p className="mt-1 text-[14px] text-muted md:text-[15px]">{date}{sub && <> · {sub}</>}</p>
    </header>
  );
}

export type Next = { eyebrow: string; title: string; note?: string; href: string; cta: string; side?: string };

/** The one thing to do next. A big, pale box; only its button is dark. */
export function NextCard({ next, className = "" }: { next: Next; className?: string }) {
  return (
    <section className={`flex flex-col gap-2 rounded-[28px] border border-white bg-primary-soft p-5 md:p-6 ${className}`} aria-labelledby="next-for-you">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">{next.eyebrow}</p>
        {next.side && <span className="text-[12px] text-muted">{next.side}</span>}
      </div>
      <h2 id="next-for-you" className="text-[24px] leading-[1.12] font-bold md:text-[28px]">{next.title}</h2>
      {next.note && <p className="text-[15px] leading-normal text-muted">{next.note}</p>}
      <Link href={next.href} className="mt-2 inline-flex h-12 items-center gap-2 self-start rounded-full bg-ink px-5 text-[15px] font-semibold text-white transition hover:bg-primary-hover active:scale-[.98]">
        {next.cta}<Icon name="arrowRight" size={16} strokeWidth={2.4} />
      </Link>
    </section>
  );
}

const DOT = { good: "#5B7FBF", check: "#FFC23D", act: "#E2553A" } as const;

/** "Your health": a ring of your results (blue looking good, yellow worth checking, red act on this). */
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
  const text = !notGood.length ? "Everything looks good." : `${good} looking good. ${notGood.slice(0, 2).map((c) => c.topic).join(" and ")} ${notGood.length === 1 ? "is" : "are"} worth a look.`;
  return (
    <Link href="/account/results" className={`flex items-center gap-4 p-4 transition hover:bg-surface md:p-5 ${PANEL} ${className}`}>
      <svg width="76" height="76" viewBox="0 0 120 120" role="img" aria-label={`${good} of ${cards.length} results looking good`} className="shrink-0">
        <circle cx="60" cy="60" r="46" fill="none" stroke="#E1E6EE" strokeWidth="16" />
        {arcs.map((a) => (
          <circle key={a.s} cx="60" cy="60" r="46" fill="none" stroke={DOT[a.s]} strokeWidth="16" strokeLinecap={arcs.length > 1 ? "butt" : "round"}
            strokeDasharray={`${Math.max(0, a.len - (arcs.length > 1 ? 3 : 0))} ${C}`} strokeDashoffset={-a.at} transform="rotate(-90 60 60)" />
        ))}
        <text x="60" y="70" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="30" fill="#161B22">{good}/{cards.length}</text>
      </svg>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold">Your health</span>
        <span className="mt-0.5 block text-[14px] leading-snug text-muted">{text}</span>
      </span>
      <Icon name="arrowRight" size={18} strokeWidth={2.2} className="shrink-0 text-subtle" />
    </Link>
  );
}
