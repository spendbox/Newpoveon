import Link from "next/link";
import { site } from "@/config/site";
import { Icon } from "@/components/icons";
import { StatusLabel } from "@/components/ui";
import { entryStatus } from "@/components/family/results";
import { PayBox } from "@/components/family/pay-box";
import { MemberSummaryVideo } from "@/components/video/summary-video";
import type { MemberInput } from "@/lib/video/summary";
import { FamilyPlan } from "@/components/family/family-plan";
import { cardsFor } from "@/lib/cards/view";
import { liveLibrary } from "@/lib/cards/overrides";
import { familyPlan, weekOf } from "@/lib/family/plan";
import { toolsFor, TOOLS, type EntryKind, type Member } from "@/lib/family/members";
import type { Entry } from "@/lib/family/server";
import type { Answers } from "@/lib/questions";
import type { Results } from "@/lib/scoring/results";

const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: site.timeZone });
const day = (iso: string) => when.format(new Date(`${iso}T12:00:00Z`));

/**
 * Everything about one family member, in the order it's needed: what to do now (start, pay or
 * renew), this week's plan, then each check with its latest result.
 */
export async function MemberOverview({ member, latest, paid, price, today }: {
  member: Member; latest: Partial<Record<EntryKind, Entry>>; paid: boolean; price: number; today: string;
}) {
  const tools = toolsFor(member);
  const anything = tools.some((k) => latest[k]);
  const plan = familyPlan(member, latest, today);
  // Grown-ups also get a daily tip, picked from the same library as the owner's own cards.
  const adult = latest.adult;
  const tip = adult?.result
    ? cardsFor(adult.data as Answers, adult.result as unknown as Results, member.id, today, await liveLibrary().catch(() => undefined)).today[0] ?? null
    : null;
  const minutes = tools.reduce((n, k) => n + TOOLS[k].minutes, 0);
  // Their latest results, for the narrated summary.
  const res = (k: EntryKind) => (latest[k]?.result ?? null) as never;
  const video: MemberInput = {
    genotype: member.genotype, adult: res("adult"), elder: (latest.elder?.result as { parts?: MemberInput["elder"] } | null)?.parts ?? null,
    growth: (() => { const g = latest.growth?.result as { status?: "good" | "check" | "act"; readings?: { status: string; label: string }[] } | null; if (!g?.status) return null; const worst = g.readings?.find((x) => x.status === g.status); return { status: g.status, label: worst?.label }; })(),
    vaccines: res("vaccines"), milestones: res("milestones"), psc: res("psc"), habits: res("habits"),
  };

  return (
    <div className="flex flex-col gap-6">
      {!paid && member.paid_until && <PayBox memberId={member.id} name={member.name} price={price} renew ended={day(member.paid_until)} />}

      {tools.length > 1 && (
        <Link href={`/account/family/${member.id}/check`} className="group relative flex items-center gap-4 overflow-hidden rounded-[28px] bg-ink p-5 text-white md:p-6">
          <span aria-hidden="true" className="pointer-events-none absolute -top-20 -right-16 h-52 w-52 rounded-full bg-primary/40" />
          <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sun text-ink"><Icon name="clipboard" size={22} strokeWidth={2} /></span>
          <span className="relative min-w-0 flex-1">
            <span className="block text-[17.5px] font-bold">{anything ? `Do ${member.name}'s full check again` : `Start ${member.name}'s full check`}</span>
            <span className="mt-0.5 block text-[14px] text-white/75">{tools.length} sections, about {minutes} minutes.{!paid && price ? ` Free to fill in. Pay ₦${price.toLocaleString("en-NG")} once, at the end.` : ""}</span>
          </span>
          <Icon name="arrowRight" size={20} strokeWidth={2} className="relative shrink-0 transition group-hover:translate-x-0.5" />
        </Link>
      )}
      {!paid && price > 0 && !member.paid_until && tools.length < 2 && (
        <p className="rounded-[20px] border border-line bg-surface-2 p-4 text-[14px]">
          <b className="font-semibold">Free to fill in.</b> You pay ₦{price.toLocaleString("en-NG")} only when you&apos;re ready to see {member.name}&apos;s results, and that opens every check for a month.
        </p>
      )}

      {anything && <MemberSummaryVideo name={member.name} input={video} />}

      {anything && <FamilyPlan memberId={member.id} name={member.name} items={plan} week={weekOf(today)} tip={tip} />}

      {(member.genotype === "SS" || member.genotype === "SC") && (
        <p className="rounded-[20px] bg-surface-2 px-4 py-3 text-[14px]">Genotype {member.genotype}: regular care at a sickle cell clinic helps prevent crises. Daily folic acid, malaria prevention, plenty of water, and quick care for fever or pain all matter.</p>
      )}

      <section>
        <h2 className="mb-3 text-[18.5px] font-bold">{member.name}&apos;s checks</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {tools.map((k) => {
            const t = TOOLS[k];
            const e = latest[k];
            const status = e ? entryStatus(k, e.result) : null;
            return (
              <li key={k}>
                <Link href={`/account/family/${member.id}/${k}`} className="flex h-full items-center gap-3 rounded-[20px] border border-line bg-surface p-4 hover:border-primary hover:shadow-[var(--shadow-sm)]">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-surface-2"><Icon name={t.icon} size={20} strokeWidth={2} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold">{t.title}</span>
                    <span className="block text-sm text-muted">{e ? `Last done ${when.format(new Date(e.created_at))}` : `Not done yet · about ${t.minutes} min`}</span>
                  </span>
                  {status ? <StatusLabel status={status} /> : <Icon name="arrowRight" size={18} strokeWidth={2} className="shrink-0 text-subtle" />}
                </Link>
              </li>
            );
          })}
        </ul>
        {paid && member.paid_until && <p className="mt-3 text-sm text-muted">Checks open until {day(member.paid_until)}.</p>}
      </section>
    </div>
  );
}
