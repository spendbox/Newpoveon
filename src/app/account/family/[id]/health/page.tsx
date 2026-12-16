export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getMember } from "@/lib/family/server";
import { ageInMonths, ageText, firstName, RELATION_LABEL } from "@/lib/family/members";
import { loadMemberHealth } from "@/lib/meds/server";
import { canBePregnant } from "@/lib/meds/safety";
import { getUser } from "../../../data";
import { PageHead } from "../../../panels";
import { HealthForm } from "../../../health/health-form";
import { saveMemberHealthAction } from "./actions";

export const metadata: Metadata = { title: "Health details", robots: { index: false } };

/** A family member's allergies, conditions, medicines and (for women 10 to 55) pregnancy: what Dr. Pove checks before suggesting a medicine for them. */
export default async function MemberHealthPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!supabaseConfigured()) redirect("/account");
  const [{ id }, sp, user] = await Promise.all([params, searchParams, getUser()]);
  const member = await getMember(user.id, id);
  if (!member) notFound();
  const profile = await loadMemberHealth(user.id, member.id);
  const first = firstName(member);
  const woman = canBePregnant({ sex: member.sex, ageMonths: ageInMonths(member.dob) }) ? "yes" : "no";
  return (
    <div className="max-w-3xl">
      <Link href={`/account/family/${member.id}`} className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> {member.name}</Link>
      <PageHead eyebrow={`${RELATION_LABEL[member.relation]} · ${ageText(member.dob)}`} title={`${first}'s health details`} />
      <p className="-mt-2 mb-5 max-w-2xl text-[15.5px] text-muted">Dr. Pove checks these before he suggests any medicine for {first}, and so should a pharmacist. He also adds what you tell him about {first} on a call.</p>
      {sp.saved === "1" && <p role="status" className="mb-4 flex max-w-2xl items-center gap-2 rounded-[var(--radius-md)] bg-good-bg px-4 py-3 text-[15px] font-semibold text-good-text"><Icon name="check" size={18} strokeWidth={2.4} /> Saved. Dr. Pove will use this when you call about {first}.</p>}
      {typeof sp.err === "string" && <p role="alert" className="mb-4 max-w-2xl rounded-[var(--radius-md)] bg-act-bg px-4 py-3 text-[15px] font-semibold text-act-text">{sp.err}</p>}
      <HealthForm initial={profile} woman={woman} action={saveMemberHealthAction} hidden={{ member: member.id }} name={first} />
    </div>
  );
}
