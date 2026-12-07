export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { site } from "@/config/site";
import { Icon } from "@/components/icons";
import { ChildCheck } from "@/components/family/child-steps";
import { ageInMonths, toolsFor } from "@/lib/family/members";
import { getMember, isPaid, listEntries } from "@/lib/family/server";
import { loadPlanSettings } from "@/lib/plan/settings";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../../../data";
import { PageHead } from "../../../panels";

export const metadata: Metadata = { title: "Family", robots: { index: false } };
const lagosToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: site.timeZone }).format(new Date());

/** A child's full check: every section for their age, in steps, paid for once at the end. */
export default async function ChildCheckPage({ params }: PageProps<"/account/family/[id]/check">) {
  if (!supabaseConfigured()) redirect("/account");
  const { id } = await params;
  const { user } = await getAccount();
  const member = await getMember(user.id, id);
  if (!member) notFound();
  const kinds = toolsFor(member);
  if (kinds[0] === "adult") redirect(`/account/family/${member.id}/adult`);
  const vaccines = await listEntries(user.id, member.id, "vaccines").catch(() => []);
  const given = ((vaccines[0]?.data as { given?: string[] })?.given) ?? [];
  const paid = isPaid(member);
  const price = paid ? 0 : (await loadPlanSettings()).familyPrice;
  return (
    <div className="max-w-3xl">
      <Link href={`/account/family/${member.id}`} className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> {member.name}</Link>
      <PageHead eyebrow={member.name} title={`${member.name}'s full check`} sub={paid ? `${kinds.length} short sections. Everything is saved at the end.` : `${kinds.length} short sections. Filling it in is free: you pay ₦${price.toLocaleString("en-NG")} once, at the end, to see all the results.`} />
      <ChildCheck member={member} kinds={kinds} months={ageInMonths(member.dob)} today={lagosToday()} given={given} />
    </div>
  );
}
