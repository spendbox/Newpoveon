export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseConfigured } from "@/lib/supabase/server";
import { listPeriods } from "@/lib/meds/server";
import { lagosDay } from "@/lib/plan/engine";
import { getUser } from "../data";
import { CycleScreen } from "./cycle-screen";

export const metadata: Metadata = { title: "Cycle tracker", robots: { index: false } };

/** Log periods; see the cycle length, next period, fertile window and a late period. Estimates only. */
export default async function CyclePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!supabaseConfigured()) redirect("/account");
  const user = await getUser();
  const [periods, sp] = await Promise.all([listPeriods(user.id), searchParams]);
  return <CycleScreen periods={periods} today={lagosDay()} err={typeof sp.err === "string" ? sp.err : ""} />;
}

