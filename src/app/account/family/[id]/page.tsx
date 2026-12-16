export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { site } from "@/config/site";
import { Icon } from "@/components/icons";
import { Notice } from "@/components/ui";
import { MemberSettings } from "@/components/family/member-form";
import { ShareLink } from "@/components/family/share-link";
import { ageText, isChild, RELATION_LABEL } from "@/lib/family/members";
import { lagosDay } from "@/lib/plan/engine";
import { MemberOverview } from "../member-overview";
import { confirmFamilyPayment, isFamilyReference } from "@/lib/family/payment";
import { getMember, isPaid, latestByKind } from "@/lib/family/server";
import { paymentsReady } from "@/lib/paystack";
import { loadPlanSettings } from "@/lib/plan/settings";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getUser } from "../../data";
import { loadMemberHealth } from "@/lib/meds/server";
import { firstName } from "@/lib/family/members";
import { HealthDetailsLink } from "../health-link";
import { PageHead } from "../../panels";

export const metadata: Metadata = { title: "Family", robots: { index: false } };
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: site.timeZone });

export default async function MemberPage({ params, searchParams }: PageProps<"/account/family/[id]">) {
  if (!supabaseConfigured()) redirect("/account");
  const { id } = await params;
  const { reference, saved } = await searchParams;
  const user = await getUser();
  // Back from Paystack: confirm the payment straight away (the webhook may not have arrived yet).
  const justPaid = isFamilyReference(reference) && paymentsReady() ? (await confirmFamilyPayment(reference, "verify").catch(() => null))?.paid : undefined;
  const member = await getMember(user.id, id);
  if (!member) notFound();
  const latest = await latestByKind(user.id, member.id).catch(() => ({}) as Awaited<ReturnType<typeof latestByKind>>);
  const paid = isPaid(member);
  const health = await loadMemberHealth(user.id, member.id);
  const price = paid ? 0 : (await loadPlanSettings()).familyPrice;
  return (
    <div className="max-w-3xl">
      <Link href="/account/family" className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> My family</Link>
      <PageHead eyebrow={`${RELATION_LABEL[member.relation]} · ${ageText(member.dob)}`} title={member.name} />
      {justPaid && paid && <div className="mb-5"><Notice tone="good">Paid. {member.name}&apos;s checks are open until {when.format(new Date(`${member.paid_until}T12:00:00Z`))}.</Notice></div>}
      {justPaid === false && <div className="mb-5"><Notice tone="warn">We couldn&apos;t confirm that payment yet. If money left your account, it will show here within a few minutes.</Notice></div>}
      {saved === "all" && !justPaid && <div className="mb-5"><Notice tone="good">Saved. {member.name}&apos;s results are below.</Notice></div>}
      {!isChild(member.dob) && <div className="mb-5"><ShareLink memberId={member.id} name={member.name} /></div>}
      <MemberOverview member={member} latest={latest} paid={paid} price={price} today={lagosDay()} />
      <HealthDetailsLink memberId={member.id} name={firstName(member)} h={health} className="mt-6" />
      <MemberSettings member={member} />
    </div>
  );
}

