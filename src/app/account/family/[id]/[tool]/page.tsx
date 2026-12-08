export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { site } from "@/config/site";
import { Icon } from "@/components/icons";
import { Notice } from "@/components/ui";
import { GrowthChart } from "@/components/family/growth-chart";
import { EntryResult } from "@/components/family/results";
import { AdultCheck, ElderForm, GrowthForm, HabitsForm, MilestoneForm, PscForm, VaccineForm } from "@/components/family/tools";
import type { GrowthInput, GrowthResult, Measure } from "@/lib/family/growth";
import { elderKnown } from "@/lib/family/elder";
import { ageInMonths, ENTRY_KINDS, exactAgeInMonths, toolsFor, TOOLS, type EntryKind } from "@/lib/family/members";
import { getMember, isPaid, listEntries } from "@/lib/family/server";
import { confirmFamilyPayment, isFamilyReference } from "@/lib/family/payment";
import { paystackConfigured } from "@/lib/paystack";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../../../data";
import { PageHead } from "../../../panels";

export const metadata: Metadata = { title: "Family", robots: { index: false } };
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: site.timeZone });
const withinMonths = (iso: string, months: number) => Date.now() - new Date(iso).getTime() < months * 30.5 * 86_400_000;
const lagosToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: site.timeZone }).format(new Date());

export default async function ToolPage({ params, searchParams }: PageProps<"/account/family/[id]/[tool]">) {
  if (!supabaseConfigured()) redirect("/account");
  const { id, tool } = await params;
  const sp = await searchParams;
  if (!ENTRY_KINDS.includes(tool as EntryKind)) notFound();
  const kind = tool as EntryKind;
  const { user } = await getAccount();
  // Back from Paystack: confirm straight away, which also saves the answers filled in before paying.
  const justPaid = isFamilyReference(sp.reference) && paystackConfigured() ? (await confirmFamilyPayment(sp.reference, "verify").catch(() => null))?.paid : undefined;
  const member = await getMember(user.id, id);
  if (!member || !toolsFor(member).includes(kind)) notFound();
  const entries = await listEntries(user.id, member.id, kind).catch(() => []);
  const active = isPaid(member);
  const t = TOOLS[kind];
  const today = lagosToday();
  const months = ageInMonths(member.dob);
  const latest = entries[0];
  const saved = sp.saved === "1" && latest;
  const again = sp.new === "1" || !latest || kind === "growth" || kind === "vaccines";

  let form: React.ReactNode = null;
  // Not paid yet: the forms still open. The pay screen comes after the answers are filled in.
  if (kind === "adult") form = <AdultCheck member={member} paid={active} />;
  else if (kind === "elder") {
    // Reuse a recent health check (last 6 months) so weight and illnesses aren't asked again.
    const adult = (await listEntries(user.id, member.id, "adult").catch(() => []))[0];
    form = <ElderForm member={member} known={adult && withinMonths(adult.created_at, 6) ? { ...elderKnown(adult), mode: undefined } : {}} />;
  }
  else if (kind === "growth") form = <GrowthForm member={member} today={today} />;
  else if (kind === "vaccines") form = <VaccineForm key={latest?.id ?? "none"} member={member} today={today} given={((latest?.data as { given?: string[] })?.given) ?? []} />;
  else if (kind === "milestones") form = <MilestoneForm member={member} months={months} />;
  else if (kind === "psc") form = <PscForm member={member} />;
  else if (kind === "habits") form = <HabitsForm member={member} months={months} />;

  const measure: Measure = (["weight", "height", "bmi"] as const).find((m) => m === sp.m) ?? "weight";
  const growthPoints = kind === "growth" ? entries.flatMap((e) => {
    const r = e.result as unknown as GrowthResult;
    const g = r?.readings?.find((x) => x.measure === measure);
    return g ? [{ months: r.months, value: g.value, date: (e.data as unknown as GrowthInput).date }] : [];
  }) : [];

  return (
    <div className="max-w-3xl">
      <Link href={`/account/family/${member.id}`} className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> {member.name}</Link>
      <PageHead eyebrow={member.name} title={t.title} sub={t.blurb} />
      {justPaid && active && <div className="mb-4"><Notice tone="good">Paid. {member.name}&apos;s results are saved, and their checks are open until {when.format(new Date(`${member.paid_until}T12:00:00Z`))}.</Notice></div>}
      {justPaid === false && <div className="mb-4"><Notice tone="warn">We couldn&apos;t confirm that payment yet. If money left your account, {member.name}&apos;s results will show here within a few minutes.</Notice></div>}
      {saved && !justPaid && <div className="mb-4"><Notice tone="good">Saved.</Notice></div>}

      {kind === "growth" && (
        <section className="mb-8 rounded-[var(--radius-lg)] border border-line bg-surface p-4">
          <nav className="flex flex-wrap gap-2" aria-label="Chart">
            {(["weight", "height", "bmi"] as const).map((m) => (
              <Link key={m} href={`?m=${m}`} replace scroll={false} aria-current={measure === m ? "page" : undefined}
                className={`min-h-[40px] rounded-full border px-4 py-2 text-sm font-semibold whitespace-nowrap ${measure === m ? "border-ink bg-ink text-white" : "border-line-strong hover:bg-surface-2"}`}>
                {m === "weight" ? "Weight" : m === "height" ? (months < 24 ? "Length" : "Height") : "BMI"}
              </Link>
            ))}
          </nav>
          {growthPoints.length ? (
            <GrowthChart measure={measure} sex={member.sex} points={growthPoints} nowMonths={exactAgeInMonths(member.dob)} />
          ) : (
            <p className="mt-4 text-[15px] text-muted">{entries.length ? `No ${measure} saved yet.` : "Add a measurement below to start the chart."}</p>
          )}
          {measure === "weight" && months > 120 && <p className="mt-2 text-sm text-muted">WHO weight charts stop at 10 years. Use BMI after that.</p>}
        </section>
      )}

      {latest && kind !== "vaccines" && (
        <section className="mb-8">
          <h2 className="mb-3 text-xl font-semibold">{kind === "growth" ? "Latest measurement" : "Latest results"} <span className="text-sm font-normal text-muted">· {when.format(new Date(latest.created_at))}</span></h2>
          <EntryResult kind={kind} result={latest.result} />
        </section>
      )}
      {latest && kind === "vaccines" && <div className="mb-6"><EntryResult kind={kind} result={latest.result} /></div>}

      {again ? (
        <section>
          {latest && kind !== "vaccines" && <h2 className="mb-3 text-xl font-semibold">{kind === "growth" ? "Add a measurement" : "Do it again"}</h2>}
          {form}
        </section>
      ) : (
        <Link href="?new=1" className="flex min-h-[54px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-6 text-[17px] font-semibold whitespace-nowrap text-white hover:bg-primary-hover">Do it again <Icon name="arrowRight" size={18} strokeWidth={2} /></Link>
      )}

      {entries.length > 1 && kind !== "vaccines" && (
        <section className="mt-10">
          <h2 className="mb-2 text-lg font-semibold">History</h2>
          <ul className="divide-y divide-line rounded-[var(--radius-lg)] border border-line bg-surface">
            {entries.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[15px]">
                <span>{when.format(new Date(kind === "growth" ? (e.data as unknown as GrowthInput).date : e.created_at))}</span>
                <span className="text-muted tabular">{historyText(kind, e.data, e.result)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mt-10 text-xs text-subtle">{SOURCES[kind]}</p>
    </div>
  );
}

function historyText(kind: EntryKind, data: Record<string, unknown>, result: Record<string, unknown> | null): string {
  if (!result) return "";
  if (kind === "growth") { const g = data as unknown as GrowthInput; return [g.weight && `${g.weight} kg`, g.height && `${g.height} cm`].filter(Boolean).join(" · "); }
  if (kind === "elder") return `FRAIL ${result.frail}/5 · Falls ${result.falls}/14`;
  if (kind === "psc") return `Total ${(result.scores as { total: number }).total}/34`;
  if (kind === "milestones") return `${result.label}: ${(result.notYet as string[]).length} not yet`;
  if (kind === "habits") return String(result.summary);
  if (kind === "adult") return `${((result.cards as unknown[]) ?? []).length} results`;
  return "";
}

const SOURCES: Record<EntryKind, string> = {
  adult: "Uses the same validated tools as your own check. An estimate, not a diagnosis.",
  elder: "FRAIL scale (Morley and colleagues, 2012) and the CDC STEADI \"Stay Independent\" falls checklist. A screening, not a diagnosis.",
  growth: "WHO Child Growth Standards (birth to 5 years) and WHO Growth Reference (5 to 19 years). A single reading can be off: look at the line over time.",
  vaccines: "Nigeria's routine immunisation schedule (NPHCDA). Your child's vaccination card and health worker are the final word.",
  milestones: "Based on the CDC \"Learn the Signs. Act Early.\" milestone checklists (2022). Not a test: a way to notice early and talk to a doctor.",
  psc: "Pediatric Symptom Checklist-17 (PSC-17), for ages 4 to 16. A screening, not a diagnosis.",
  habits: "Based on WHO guidelines on sleep, activity and screen time for children, and WHO advice on deworming and vitamin A.",
};
