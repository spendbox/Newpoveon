import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { currentUser, supabaseUser } from "@/lib/supabase/server";
import type { Booking, Row } from "./panels";

/** Just who is signed in (no history): cheap, and shared by everything on the page. */
export const getUser = cache(async () => {
  const user = await currentUser();
  if (!user) redirect("/login?next=/account");
  return user;
});

/** The signed-in person's checks and bookings, loaded once per request. Row-level security keeps it to their own data. */
export const getAccount = cache(async () => {
  const user = await getUser();
  const sb = await supabaseUser();
  // Only unlocked (paid) checks count; falls back gracefully on a database without SQL 16.
  const cols = "id, created_at, heart_age, risk_percent, results, answers, consent_text";
  const paidOnly = sb.from("screenings").select(cols).eq("paid", true).order("created_at", { ascending: false }).limit(50).then(async (r) => (r.error ? await sb.from("screenings").select(cols).order("created_at", { ascending: false }).limit(50) : r));
  const [{ data: rows }, { data: bookings }] = await Promise.all([
    paidOnly,
    sb.from("bookings").select("id, slot_starts_at, status, consult_type_name, created_at").order("created_at", { ascending: false }).limit(20),
  ]);
  return { user, history: (rows ?? []) as Row[], bookings: (bookings ?? []) as Booking[] };
});
