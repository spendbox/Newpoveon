export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { supabaseConfigured } from "@/lib/supabase/server";
import { loadHealthProfile, onFileForPatient } from "@/lib/meds/server";
import { canBePregnant } from "@/lib/meds/safety";
import { getUser } from "../data";
import { PageHead } from "../panels";
import { HealthForm } from "./health-form";

export const metadata: Metadata = { title: "My health details", robots: { index: false } };

/** Allergies, long-term conditions, medicines, pregnancy: what Dr. Pove checks before suggesting any medicine. */
export default async function HealthPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!supabaseConfigured()) redirect("/account");
  const user = await getUser();
  const [profile, onFile, sp] = await Promise.all([loadHealthProfile(user.id), onFileForPatient(user.id).catch(() => null), searchParams]);
  const woman = onFile ? (onFile.sex === "female" ? (onFile.ageMonths == null || canBePregnant(onFile) ? "yes" : "no") : onFile.sex === "male" ? "no" : "unknown") : "unknown";
  return (
    <>
      <PageHead eyebrow="My health" title="My health details" />
      <p className="-mt-2 mb-5 max-w-2xl text-[15.5px] text-muted">Dr. Pove checks these before he suggests any medicine, and so should a pharmacist. Keep them up to date. He also adds what you tell him on a call.</p>
      {sp.saved === "1" && <p role="status" className="mb-4 flex max-w-2xl items-center gap-2 rounded-[var(--radius-md)] bg-good-bg px-4 py-3 text-[15px] font-semibold text-good-text"><Icon name="check" size={18} strokeWidth={2.4} /> Saved. Dr. Pove will use this on your next call.</p>}
      {typeof sp.err === "string" && <p role="alert" className="mb-4 max-w-2xl rounded-[var(--radius-md)] bg-act-bg px-4 py-3 text-[15px] font-semibold text-act-text">{sp.err}</p>}
      <HealthForm initial={profile} woman={woman} />
      <Link href="/account/cycle" className="mt-5 flex max-w-2xl items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-line bg-surface px-4 py-4 hover:bg-surface-2">
        <span className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#FCE8EF] text-[#B4235A]"><Icon name="calendar" size={20} strokeWidth={2} /></span><span><span className="block text-[15.5px] font-semibold">Cycle tracker</span><span className="block text-[14px] text-muted">Log your periods: cycle length, next period, fertile days</span></span></span>
        <Icon name="arrowRight" size={18} strokeWidth={2.2} className="shrink-0 text-muted" />
      </Link>
    </>
  );
}
