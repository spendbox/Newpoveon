export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { site } from "@/config/site";
import { Icon } from "@/components/icons";
import { Notice, StatusLabel } from "@/components/ui";
import { MemberSettings } from "@/components/family/member-form";
import { entryStatus } from "@/components/family/results";
import { PayBox } from "@/components/family/pay-box";
import { ageText, RELATION_LABEL, toolsFor, TOOLS } from "@/lib/family/members";
import { confirmFamilyPayment, isFamilyReference } from "@/lib/family/payment";
import { getMember, isPaid, latestByKind } from "@/lib/family/server";
import { paystackConfigured } from "@/lib/paystack";
import { loadPlanSettings } from "@/lib/plan/settings";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../../data";
import { PageHead } from "../../panels";

export const metadata: Metadata = { title: "Family", robots: { index: false } };
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: site.timeZone });

export default async function MemberPage({ params, searchParams }: PageProps<"/account/family/[id]">) {
  if (!supabaseConfigured()) redirect("/account");
  const { id } = await params;
  const { reference, saved } = await searchParams;
  const { user } = await getAccount();
  // Back from Paystack: confirm the payment straight away (the webhook may not have arrived yet).
  const justPaid = isFamilyReference(reference) && paystackConfigured() ? (await confirmFamilyPayment(reference, "verify").catch(() => null))?.paid : undefined;
  const member = await getMember(user.id, id);
  if (!member) notFound();
  const latest = await latestByKind(user.id, member.id).catch(() => ({}) as Awaited<ReturnType<typeof latestByKind>>);
  const tools = toolsFor(member);
  const child = tools[0] !== "adult";
  const paid = isPaid(member);
  const price = paid ? 0 : (await loadPlanSettings()).familyPrice;
  return (
    <div className="max-w-3xl">
      <Link href="/account/family" className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> My family</Link>
      <PageHead eyebrow={`${RELATION_LABEL[member.relation]} · ${ageText(member.dob)}`} title={member.name} />
      {justPaid && paid && <div className="mb-5"><Notice tone="good">Paid. {member.name}&apos;s checks are open until {when.format(new Date(`${member.paid_until}T12:00:00Z`))}.</Notice></div>}
      {justPaid === false && <div className="mb-5"><Notice tone="warn">We couldn&apos;t confirm that payment yet. If money left your account, it will show here within a few minutes.</Notice></div>}
      {saved === "all" && !justPaid && <div className="mb-5"><Notice tone="good">Saved. {member.name}&apos;s results are below.</Notice></div>}
      {tools.length > 1 && (
        <Link href={`/account/family/${member.id}/check`} className="group relative mb-6 flex items-center gap-4 overflow-hidden rounded-[var(--radius-xl)] bg-ink p-5 text-white md:p-6">
          <span aria-hidden="true" className="pointer-events-none absolute -top-20 -right-16 h-52 w-52 rounded-full bg-primary/40" />
          <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-sun text-ink"><Icon name="clipboard" size={22} strokeWidth={2} /></span>
          <span className="relative min-w-0 flex-1">
            <span className="block text-[19px] font-bold">{Object.keys(latest).length ? `Do ${member.name}'s full check again` : `Start ${member.name}'s full check`}</span>
            <span className="mt-0.5 block text-[15px] text-white/75">{tools.map((k) => TOOLS[k].title).join(", ")}. One section at a time, about {tools.reduce((n, k) => n + TOOLS[k].minutes, 0)} minutes.{!paid ? " Pay once at the end." : ""}</span>
          </span>
          <Icon name="arrowRight" size={20} strokeWidth={2} className="relative shrink-0 transition group-hover:translate-x-0.5" />
        </Link>
      )}
      {!paid && !member.paid_until && tools.length < 2 && (
        <div className="mb-6 flex items-start gap-3 rounded-[var(--radius-lg)] border border-line bg-surface-2 p-4 text-[15px]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sun text-ink"><Icon name="arrowRight" size={18} strokeWidth={2.4} /></span>
          <span><b className="font-semibold">Pick a check to start.</b> Filling it in is free. You pay ₦{price.toLocaleString("en-NG")} only when you&apos;re ready to see {member.name}&apos;s results, and that opens every check for a month.</span>
        </div>
      )}
      {!paid && member.paid_until && <div className="mb-6"><PayBox memberId={member.id} name={member.name} price={price} renew ended={when.format(new Date(`${member.paid_until}T12:00:00Z`))} /></div>}
      {paid && !justPaid && <p className="-mt-3 mb-5 text-sm text-muted">Checks open until {when.format(new Date(`${member.paid_until}T12:00:00Z`))}.</p>}
      <GenotypeNote genotype={member.genotype} name={member.name} child={child} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {tools.map((k) => {
          const t = TOOLS[k];
          const e = latest[k];
          const status = e ? entryStatus(k, e.result) : null;
          return (
            <li key={k}>
              <Link href={`/account/family/${member.id}/${k}`} className="flex h-full flex-col gap-2 rounded-[var(--radius-lg)] border border-line bg-surface p-4 hover:border-primary hover:shadow-[var(--shadow-sm)]">
                <span className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-surface-2"><Icon name={t.icon} size={20} strokeWidth={2} /></span>
                  {status && <StatusLabel status={status} />}
                </span>
                <span className="text-[17px] font-semibold">{t.title}</span>
                <span className="text-sm text-muted">{t.blurb}</span>
                <span className="mt-auto pt-1 text-sm font-semibold text-primary">{e ? `Last done ${when.format(new Date(e.created_at))}` : `Start · about ${t.minutes} min`}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <MemberSettings member={member} />
    </div>
  );
}

function GenotypeNote({ genotype, name, child }: { genotype: string | null; name: string; child: boolean }) {
  if (genotype === "SS" || genotype === "SC")
    return <p className="mb-5 rounded-[var(--radius-md)] bg-surface-2 px-4 py-3 text-[15px]">Genotype {genotype}: regular care at a sickle cell clinic helps prevent crises. Daily folic acid, malaria prevention, plenty of water, and quick care for fever or pain all matter.</p>;
  if (!genotype || genotype === "unknown")
    return <p className="mb-5 rounded-[var(--radius-md)] bg-surface-2 px-4 py-3 text-[15px]">{name}&apos;s genotype isn&apos;t known yet. A simple blood test at a lab or hospital tells you{child ? ", and it matters for their health and, later, for marriage plans" : ""}. Add it under &quot;Change details&quot; once you know.</p>;
  return null;
}
