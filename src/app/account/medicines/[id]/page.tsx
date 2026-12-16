export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getPlan } from "@/lib/meds/server";
import { getUser } from "../../data";
import { PlanView } from "../plan-view";

export const metadata: Metadata = { title: "Medicine plan", robots: { index: false } };

export default async function MedPlanPage({ params }: { params: Promise<{ id: string }> }) {
  if (!supabaseConfigured()) redirect("/account");
  const [{ id }, user] = await Promise.all([params, getUser()]);
  const row = await getPlan(user.id, id);
  if (!row) notFound();
  return <PlanView plan={row.plan} person={row.person} created={row.created_at} callId={row.call_id} />;
}
