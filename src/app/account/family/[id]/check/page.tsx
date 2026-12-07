export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { site } from "@/config/site";
import { Icon } from "@/components/icons";
import { FullCheck } from "@/components/family/child-steps";
import { ageInMonths, toolsFor } from "@/lib/family/members";
import { getMember, isPaid, listEntries } from "@/lib/family/server";
import { loadPlanSettings } from "@/lib/plan/settings";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../../../data";
import { PageHead } from "../../../panels";

export const metadata: Metadata = { title: "Family", robots: { index: false } };
const lagosToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: site.timeZone }).format(new Date());

/** A full check (a child's, or a parent's 60+): every section for their age, in steps, paid for once at the end. */
export default async function FullCheckPage({ params }: PageProps<"/account/family/[id]/check">) {
  if (!supabaseConfigured()) redirect("/account");
  const { id } = await params;
  const { user } = await getAccount();
  const member = await getMember(user.id, id);
  if (!member) notFound();
  const kinds = toolsFor(member);
  // One check only (a grown-up under 60): straight to it.
  if (kinds.length < 2) redirect(`/account/family/${member.id}/${kinds[0]}`);
  const vaccines = await listEntries(user.id, member.id, "vaccines").catch(() => []);
  const given = ((vaccines[0]?.data as { given?: string[] })?.given) ?? [];
  const paid = isPaid(member);
  const price = paid ? 0 : (await loadPlanSettings()).familyPrice;
  return (
    <div className="max-w-3xl">
      <Link href={`/account/family/${member.id}`} className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> {member.name}</Link>
      <PageHead eyebrow={member.name} title={`${member.name}'s full check`} sub={paid ? `${kinds.length} short sections. Everything is saved at the end.` : `${kinds.length} short sections. Filling it in is free: you pay ₦${price.toLocaleString("en-NG")} once, at the end, to see all the results.`} />
      <FullCheck member={member} kinds={kinds} months={ageInMonths(member.dob)} today={lagosToday()} given={given} />
    </div>
  );
}
