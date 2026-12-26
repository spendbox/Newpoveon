"use server";
import { giftMinutes, saveCallSettings } from "@/lib/pove-call/server";
import { saveAdminNotes } from "@/lib/pove-call/knowledge";
import { testEmail } from "@/lib/email";
import { markPaidOut, setDoctorPercent } from "@/lib/doctors/card";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { deleteUserAndData } from "@/lib/delete-user";
import { requireAdmin } from "./guard";
import { emailAdminRx } from "@/lib/doctors/admin-rx-send";
import { isGameSlug } from "@/lib/brain/games";
import { saveBundleSettings, saveGameSettings } from "@/lib/brain/server";
import { addDoctor, setDoctorFee, setDoctorStatus } from "@/lib/doctors/server";
import { addReviewDoctor, cleanSignature, reassignReview, setReviewDoctorActive, setReviewDoctorSignature } from "@/lib/doctors/reviews";
import { addPartner, partnerById, saveNetworkSettings, savePayout, setPartnerActive, updatePartner, type OrgInput } from "@/lib/partners";
import { createSubaccount, paystackConfigured } from "@/lib/paystack";
import { createAdminRx } from "@/lib/doctors/admin-rx";

const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);
const uuid = (f: FormData, k: string) => {
  const v = str(f, k, 40);
  if (!/^[0-9a-f-]{36}$/i.test(v)) throw new Error("bad id");
  return v;
};

/* ---------------- Bookings ---------------- */
export async function setBookingStatus(f: FormData) {
  await requireAdmin();
  const status = str(f, "status");
  if (!["completed", "cancelled", "paid"].includes(status)) throw new Error("bad status");
  const id = uuid(f, "id");
  await supabaseAdmin().from("bookings").update({ status, admin_notes: str(f, "notes", 2000) || undefined }).eq("id", id);
  if (status === "cancelled") await supabaseAdmin().from("availability_slots").update({ status: "open", booking_id: null, held_until: null }).eq("booking_id", id);
  revalidatePath("/admin/bookings");
}
export async function saveBookingNotes(f: FormData) {
  await requireAdmin();
  await supabaseAdmin().from("bookings").update({ admin_notes: str(f, "notes", 2000), needs_reschedule: f.get("needs_reschedule") === "on" }).eq("id", uuid(f, "id"));
  revalidatePath("/admin/bookings");
}

/* ---------------- Weekly schedule ---------------- */
const hhmm = (f: FormData, k: string) => {
  const v = str(f, k, 5);
  if (!/^\d{2}:\d{2}$/.test(v)) throw new Error("bad time");
  return v;
};
const revalidateSchedule = () => {
  revalidatePath("/admin/slots");
  revalidatePath("/doctor");
};

export async function saveBookingSettings(f: FormData) {
  await requireAdmin();
  const n = (k: string, lo: number, hi: number, d: number) => Math.max(lo, Math.min(hi, Number(f.get(k) || d)));
  await supabaseAdmin().from("booking_settings").upsert({
    id: 1, slot_minutes: n("slot_minutes", 5, 180, 20), min_notice_hours: n("min_notice_hours", 0, 168, 2),
    horizon_days: n("horizon_days", 1, 120, 21), hold_minutes: n("hold_minutes", 5, 120, 30), updated_at: new Date().toISOString(),
  });
  revalidateSchedule();
}

export async function addRule(f: FormData) {
  await requireAdmin();
  const days = f.getAll("weekday").map(Number).filter((d) => d >= 0 && d <= 6);
  const start = hhmm(f, "start_time");
  const end = hhmm(f, "end_time");
  if (end <= start) throw new Error("End must be after start");
  const capacity = Math.max(1, Math.min(50, Number(f.get("capacity") || 1)));
  if (days.length) await supabaseAdmin().from("availability_rules").insert(days.map((weekday) => ({ weekday, start_time: start, end_time: end, capacity })));
  revalidateSchedule();
}

export async function deleteRule(f: FormData) {
  await requireAdmin();
  await supabaseAdmin().from("availability_rules").delete().eq("id", uuid(f, "id"));
  revalidateSchedule();
}

export async function addException(f: FormData) {
  await requireAdmin();
  const date = str(f, "on_date", 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("bad date");
  const kind = str(f, "kind") === "extra" ? "extra" : "closed";
  const row: Record<string, unknown> = { on_date: date, kind, note: str(f, "note", 120) || null };
  if (kind === "extra") Object.assign(row, { start_time: hhmm(f, "start_time"), end_time: hhmm(f, "end_time"), capacity: Math.max(1, Number(f.get("capacity") || 1)) });
  await supabaseAdmin().from("availability_exceptions").insert(row);
  revalidateSchedule();
}

export async function deleteException(f: FormData) {
  await requireAdmin();
  await supabaseAdmin().from("availability_exceptions").delete().eq("id", uuid(f, "id"));
  revalidateSchedule();
}

/* ---------------- Consult types ---------------- */
export async function saveConsultType(f: FormData) {
  await requireAdmin();
  const priceRaw = str(f, "price_naira", 12).replace(/[^\d]/g, "");
  const row = {
    code: str(f, "code", 60).toLowerCase().replace(/[^a-z0-9-]/g, "-"),
    name: str(f, "name", 160),
    description: str(f, "description", 300) || null,
    grp: str(f, "grp", 40) || "Common",
    doctor_type: str(f, "doctor_type", 60) || "General physician",
    duration_min: Math.max(5, Math.min(180, Number(f.get("duration_min") || 20))),
    price_naira: priceRaw ? Number(priceRaw) : null,
    urgent_check: f.get("urgent_check") === "on",
    credit_to_plan: f.get("credit_to_plan") === "on",
    active: f.get("active") === "on",
    sort: Number(f.get("sort") || 100),
    updated_at: new Date().toISOString(),
  };
  if (!row.code || !row.name) throw new Error("Code and name are required");
  const id = str(f, "id", 40);
  if (id) await supabaseAdmin().from("consult_types").update(row).eq("id", id);
  else await supabaseAdmin().from("consult_types").insert(row);
  revalidatePath("/admin/consults");
  revalidatePath("/doctor");
}

/* ---------------- Requests ---------------- */
export async function setRequestStatus(f: FormData) {
  await requireAdmin();
  const status = str(f, "status");
  if (!["new", "in_progress", "handled", "cancelled"].includes(status)) throw new Error("bad status");
  await supabaseAdmin().from("service_requests").update({ status, handled_at: status === "handled" ? new Date().toISOString() : null, admin_notes: str(f, "notes", 2000) || undefined }).eq("id", uuid(f, "id"));
  revalidatePath("/admin/requests");
}

/* ---------------- Home tests ---------------- */
export async function saveTest(f: FormData) {
  await requireAdmin();
  const priceRaw = str(f, "price", 12).replace(/[^\d]/g, "");
  const cats = ["full", "heart", "diabetes", "women", "men", "fertility", "sexual", "premarital", "pregnancy", "organs", "wellness", "single"];
  const includes = str(f, "includes", 4000).split(/\n|,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean).slice(0, 60);
  const row = {
    code: str(f, "code", 60).toLowerCase().replace(/[^a-z0-9-]/g, "-"),
    name: str(f, "name", 120),
    description: str(f, "description", 500) || null,
    price_naira: priceRaw ? Number(priceRaw) : null,
    category: cats.includes(str(f, "category")) ? str(f, "category") : "single",
    is_bundle: includes.length > 1,
    includes,
    sample: str(f, "sample", 80) || null,
    fasting: f.get("fasting") === "on",
    turnaround: str(f, "turnaround", 40) || null,
    notes: str(f, "notes", 600) || null,
    for_sex: ["female", "male"].includes(str(f, "for_sex")) ? str(f, "for_sex") : null,
    collection: ["home", "lab", "both"].includes(str(f, "collection")) ? str(f, "collection") : "home",
    featured: f.get("featured") === "on",
    active: f.get("active") === "on",
    sort: Number(f.get("sort") || 100),
    updated_at: new Date().toISOString(),
  };
  if (!row.code || !row.name) throw new Error("Code and name are required");
  const id = str(f, "id", 40);
  if (id) await supabaseAdmin().from("home_tests").update(row).eq("id", id);
  else await supabaseAdmin().from("home_tests").insert(row);
  revalidatePath("/admin/tests");
  revalidatePath("/home-tests");
}

/* ---------------- Emergency contacts ---------------- */
export async function saveContact(f: FormData) {
  await requireAdmin();
  const phone = str(f, "phone", 30).replace(/[^\d+ ]/g, "") || null;
  const row = { label: str(f, "label", 120), phone, description: str(f, "description", 300) || null, active: f.get("active") === "on", sort: Number(f.get("sort") || 100), is_placeholder: !phone };
  if (!row.label) throw new Error("Label is required");
  const id = str(f, "id", 40);
  if (f.get("delete") === "1" && id) await supabaseAdmin().from("emergency_contacts").delete().eq("id", id);
  else if (id) await supabaseAdmin().from("emergency_contacts").update(row).eq("id", id);
  else await supabaseAdmin().from("emergency_contacts").insert(row);
  revalidatePath("/admin/contacts");
}

/* ---------------- Care plan pricing ---------------- */
const num = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").replace(/[^\d.]/g, "");
  return v === "" ? null : Number(v);
};
const revalidatePricing = () => {
  revalidatePath("/family");
  revalidatePath("/admin/pricing");
  revalidatePath("/admin/plans");
};

export async function savePricingSettings(f: FormData) {
  await requireAdmin();
  const markup = num(f, "default_markup");
  const q = num(f, "quarterly_premium");
  const m = num(f, "monthly_premium");
  const r = num(f, "round_to");
  await supabaseAdmin().from("pricing_settings").upsert({
    id: 1,
    default_markup: markup && markup >= 1 ? markup : 4,
    quarterly_premium: q != null ? Math.min(q, 100) / 100 : 0.1,
    monthly_premium: m != null ? Math.min(m, 100) / 100 : 0.15,
    round_to: r ?? 1000,
    fx_gbp: num(f, "fx_gbp"),
    fx_usd: num(f, "fx_usd"),
    fx_eur: num(f, "fx_eur"),
    fx_cad: num(f, "fx_cad"),
    fx_updated_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  revalidatePath("/family");
  revalidatePricing();
}

export async function saveComponent(f: FormData) {
  await requireAdmin();
  const cats = ["doctor", "coordinator", "test", "visit", "medicine", "device", "delivery", "partner", "overhead", "other"];
  const row = {
    code: str(f, "code", 60).toLowerCase().replace(/[^a-z0-9-]/g, "-"),
    name: str(f, "name", 120),
    category: cats.includes(str(f, "category")) ? str(f, "category") : "other",
    unit: str(f, "unit", 40) || "each",
    cost_naira: num(f, "cost_naira"),
    notes: str(f, "notes", 300) || null,
    active: f.get("active") === "on",
    sort: Number(f.get("sort") || 100),
    updated_at: new Date().toISOString(),
  };
  if (!row.code || !row.name) throw new Error("Code and name are required");
  const id = str(f, "id", 40);
  if (id) await supabaseAdmin().from("care_components").update(row).eq("id", id);
  else await supabaseAdmin().from("care_components").insert(row);
  revalidatePricing();
}

export async function saveCareGoal(f: FormData) {
  await requireAdmin();
  const row = {
    code: str(f, "code", 60).toLowerCase().replace(/[^a-z0-9-]/g, "-"),
    name: str(f, "name", 160),
    area: str(f, "area", 60) || "Other",
    description: str(f, "description", 500) || null,
    active: f.get("active") === "on",
    sort: Number(f.get("sort") || 100),
  };
  if (!row.code || !row.name) throw new Error("Code and name are required");
  const id = str(f, "id", 40);
  if (id) await supabaseAdmin().from("care_goals").update(row).eq("id", id);
  else await supabaseAdmin().from("care_goals").insert(row);
  revalidatePricing();
}

export async function saveCarePlan(f: FormData) {
  await requireAdmin();
  const tiers = ["essential", "plus", "premium", "concierge", "custom"];
  const markup = num(f, "markup_override");
  const row = {
    goal_id: uuid(f, "goal_id"),
    tier: tiers.includes(str(f, "tier")) ? str(f, "tier") : "custom",
    name: str(f, "name", 160),
    summary: str(f, "summary", 500) || null,
    markup_override: markup && markup >= 1 ? markup : null,
    price_override_naira: num(f, "price_override_naira"),
    audience: ["self", "family", "both"].includes(str(f, "audience")) ? str(f, "audience") : "self",
    active: f.get("active") === "on",
    sort: Number(f.get("sort") || 100),
    updated_at: new Date().toISOString(),
  };
  if (!row.name) throw new Error("Name is required");
  const id = str(f, "id", 40);
  if (id) await supabaseAdmin().from("care_plans").update(row).eq("id", id);
  else await supabaseAdmin().from("care_plans").insert(row);
  revalidatePricing();
}

export async function savePlanItem(f: FormData) {
  await requireAdmin();
  const qty = num(f, "quantity");
  const plan = uuid(f, "plan_id");
  const comp = uuid(f, "component_id");
  if (!qty || qty <= 0) await supabaseAdmin().from("care_plan_items").delete().eq("plan_id", plan).eq("component_id", comp);
  else await supabaseAdmin().from("care_plan_items").upsert({ plan_id: plan, component_id: comp, quantity: qty }, { onConflict: "plan_id,component_id" });
  revalidatePricing();
}

export async function saveCareOption(f: FormData) {
  await requireAdmin();
  const row = {
    code: str(f, "code", 60).toLowerCase().replace(/[^a-z0-9-]/g, "-"),
    name: str(f, "name", 120),
    description: str(f, "description", 300) || null,
    category: str(f, "category") || null,
    multiplier: num(f, "multiplier") || 1,
    add_naira: num(f, "add_naira") ?? 0,
    active: f.get("active") === "on",
    sort: Number(f.get("sort") || 100),
  };
  if (!row.code || !row.name) throw new Error("Code and name are required");
  const id = str(f, "id", 40);
  if (id) await supabaseAdmin().from("care_options").update(row).eq("id", id);
  else await supabaseAdmin().from("care_options").insert(row);
  revalidatePricing();
}

/* ---------------- Users ---------------- */
/** Delete a registered user and their saved checks. The admin must type the user's email to confirm. */
export async function deleteUser(f: FormData) {
  await requireAdmin();
  const id = uuid(f, "id");
  const confirm = str(f, "confirm", 320).toLowerCase();
  const sb = supabaseAdmin();
  const { data: profile } = await sb.from("profiles").select("email").eq("id", id).maybeSingle();
  const email = (profile?.email ?? "").toLowerCase();
  if (!email || confirm !== email) redirect(`/admin/users?error=confirm&open=${id}`);
  await deleteUserAndData(id, email);
  revalidatePath("/admin/users");
  revalidatePath("/admin");
  redirect("/admin/users?deleted=1");
}

/* ---------------- Health plan price and member discount ---------------- */
export async function savePlanPerks(f: FormData) {
  await requireAdmin();
  const type = ["none", "percent", "fixed"].includes(String(f.get("plan_discount_type"))) ? String(f.get("plan_discount_type")) : "fixed";
  const price = Math.round(Number(f.get("plan_price_naira") || 1500));
  let value = Math.round(Number(f.get("plan_discount_value") || 0));
  if (!Number.isFinite(price) || price < 100 || price > 1_000_000) throw new Error("The plan price must be between ₦100 and ₦1,000,000.");
  if (!Number.isFinite(value) || value < 0) value = 0;
  if (type === "percent") value = Math.min(100, value);
  value = Math.min(1_000_000, value);
  const months = Math.round(Number(f.get("plan_months") || 1));
  if (!Number.isFinite(months) || months < 1 || months > 24) throw new Error("The plan length must be between 1 and 24 months.");
  const family = Math.round(Number(f.get("family_price_naira") || 750));
  if (!Number.isFinite(family) || family < 100 || family > 1_000_000) throw new Error("The family member price must be between ₦100 and ₦1,000,000.");
  const row = { id: 1, plan_price_naira: price, plan_months: months, plan_discount_type: type, plan_discount_value: value, updated_at: new Date().toISOString() };
  let { error } = await supabaseAdmin().from("booking_settings").upsert({ ...row, family_price_naira: family });
  // Before SQL 25 there's no family price column: save the rest.
  if (error) ({ error } = await supabaseAdmin().from("booking_settings").upsert(row));
  if (error) throw new Error("Couldn't save. Have SQL 14 and SQL 16 been run?");
  revalidatePath("/account/family");
  revalidatePath("/family-check");
  revalidatePath("/admin/consults");
  revalidatePath("/doctor");
  revalidatePath("/account/plan");
  revalidatePath("/");
  revalidatePath("/results");
}

/* ---------------- Daily cards ---------------- */
/** Saves new wording for a card, hides it, or resets it to the default. Only differences from the default are stored. */
export async function saveCardOverride(f: FormData) {
  await requireAdmin();
  const { LIBRARY } = await import("@/lib/cards/library");
  const id = str(f, "id", 40);
  const card = LIBRARY.find((c) => c.id === id);
  if (!card) throw new Error("Unknown card");
  const sb = supabaseAdmin();
  const keep = (k: "title" | "body" | "why", max: number) => {
    const v = str(f, k, max).replace(/\s+/g, " ");
    return v && v !== card[k] ? v : null;
  };
  const row = { id, title: keep("title", 80), body: keep("body", 400), why: keep("why", 400), hidden: f.get("hidden") === "on" };
  const { error } = f.get("reset") === "1" || (!row.title && !row.body && !row.why && !row.hidden)
    ? await sb.from("daily_card_overrides").delete().eq("id", id)
    : await sb.from("daily_card_overrides").upsert({ ...row, updated_at: new Date().toISOString() });
  if (error) throw new Error(/relation|does not exist/i.test(error.message) ? "Run SQL 20 (daily card edits) in Supabase first." : error.message);
  revalidatePath("/admin/cards");
  revalidatePath("/account/plan");
  revalidatePath("/account");
  revalidatePath(`/card/${id}`);
}

/* ---------------- Health challenge cards ---------------- */
/** Approves a card, asks for changes, rewords it, hides it, or puts the default back. Only differences from the default are stored. */
export async function saveChallengeReview(f: FormData) {
  await requireAdmin();
  const { CHALLENGES } = await import("@/lib/challenges");
  const { TEXT_FIELDS, LIST_FIELDS } = await import("@/lib/challenges/live");
  const slug = str(f, "slug", 60);
  const card = CHALLENGES.find((c) => c.slug === slug);
  if (!card) throw new Error("Unknown card");
  const sb = supabaseAdmin();

  const statusIn = f.get("approve") === "1" ? "approved" : str(f, "status", 12);
  const status = ["draft", "approved", "changes"].includes(statusIn) ? statusIn : "draft";
  const reviewer = str(f, "reviewer", 80) || null;
  const notes = str(f, "notes", 2000) || null;
  const edits: Record<string, string | string[]> = {};
  for (const k of TEXT_FIELDS) {
    const v = str(f, k, 300).replace(/\s+/g, " ");
    if (v && v !== card[k]) edits[k] = v;
  }
  for (const k of LIST_FIELDS) {
    const lines = String(f.get(k) ?? "").split(/\r?\n/).map((l) => l.trim().replace(/\s+/g, " ").slice(0, 700)).filter(Boolean).slice(0, 8);
    const base = (card[k] as string[] | undefined) ?? [];
    if (lines.length && JSON.stringify(lines) !== JSON.stringify(base)) edits[k] = lines;
  }
  const hidden = f.get("hidden") === "on";
  const blank = status === "draft" && !reviewer && !notes && !hidden && !Object.keys(edits).length;
  const { error } = f.get("reset") === "1" || blank
    ? await sb.from("challenge_reviews").delete().eq("slug", slug)
    : await sb.from("challenge_reviews").upsert({ slug, status, reviewer, notes, edits, hidden, reviewed_at: status === "approved" ? new Date().toISOString() : null, updated_at: new Date().toISOString() });
  if (error) throw new Error(/relation|does not exist/i.test(error.message) ? "Run SQL 28 (health challenge reviews) in Supabase first." : error.message);
  revalidatePath("/admin/challenges");
  revalidatePath("/tools/challenges");
  revalidatePath(`/tools/challenges/${slug}`);
}

/** Approve many health challenge cards at once. Keeps any rewording, notes and hidden flags; skips cards marked "needs changes". */
export async function approveAllChallenges(f: FormData) {
  await requireAdmin();
  const { CHALLENGES } = await import("@/lib/challenges");
  const reviewer = str(f, "reviewer", 80) || null;
  const sb = supabaseAdmin();
  const { data, error: readErr } = await sb.from("challenge_reviews").select("*");
  if (readErr) throw new Error(/relation|does not exist/i.test(readErr.message) ? "Run SQL 28 (health challenge reviews) in Supabase first." : readErr.message);
  const have = new Map((data ?? []).map((r: { slug: string }) => [r.slug, r as Record<string, unknown>]));
  const now = new Date().toISOString();
  const rows = CHALLENGES.filter((c) => have.get(c.slug)?.status !== "changes").map((c) => {
    const r = have.get(c.slug);
    return { slug: c.slug, status: "approved", reviewer: reviewer ?? (r?.reviewer as string | null) ?? null, notes: (r?.notes as string | null) ?? null, edits: (r?.edits as object) ?? {}, hidden: (r?.hidden as boolean) ?? false, reviewed_at: now, updated_at: now };
  });
  const { error } = await sb.from("challenge_reviews").upsert(rows);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/challenges");
  revalidatePath("/tools/challenges", "layout");
}

/* ---------------- Doctors ---------------- */
export async function addDoctorAction(f: FormData) {
  await requireAdmin();
  let err = "";
  try { await addDoctor({ name: str(f, "name", 80), email: str(f, "email", 120), licence: str(f, "licence", 40), fee: str(f, "fee", 12) }); } catch (e) { err = (e as Error).message; }
  revalidatePath("/admin/doctors");
  redirect(`/admin/doctors${err ? `?err=${encodeURIComponent(err)}` : "?added=1"}`);
}
export async function doctorStatusAction(f: FormData) {
  await requireAdmin();
  await setDoctorStatus(uuid(f, "id"), str(f, "status", 10) === "paused" ? "paused" : "active");
  revalidatePath("/admin/doctors");
}
export async function doctorFeeAction(f: FormData) {
  await requireAdmin();
  await setDoctorFee(uuid(f, "id"), str(f, "fee", 12));
  revalidatePath("/admin/doctors");
}

export async function doctorPercentAction(f: FormData) {
  await requireAdmin();
  await setDoctorPercent(uuid(f, "id"), Number(str(f, "percent", 3)));
  revalidatePath("/admin/doctors");
}
export async function doctorPaidOutAction(f: FormData) {
  await requireAdmin();
  await markPaidOut(uuid(f, "id"));
  revalidatePath("/admin/doctors");
}

export async function testEmailAction(f: FormData) {
  await requireAdmin();
  const to = str(f, "to", 120).trim().toLowerCase();
  const msg = /\S+@\S+\.\S+/.test(to) ? await testEmail(to) : "Please enter a valid email.";
  redirect(`/admin?mail=${encodeURIComponent(msg)}`);
}

export async function saveCallSettingsAction(f: FormData) {
  await requireAdmin();
  let err = "";
  try { const chat = str(f, "chat", 4); await saveCallSettings(Number(str(f, "price", 8)), chat === "" ? undefined : Number(chat)); } catch (e) { err = (e as Error).message; }
  revalidatePath("/admin/dr-pove");
  redirect(`/admin/dr-pove?${err ? `err=${encodeURIComponent(err)}` : "saved=1"}`);
}

/** Give a patient free minutes for Pove calls. */
export async function giftMinutesAction(f: FormData) {
  await requireAdmin();
  let q = "";
  try {
    const r = await giftMinutes(str(f, "email", 160), Number(str(f, "minutes", 4)));
    q = `gift=${encodeURIComponent(`Gave ${r.minutes} free minutes to ${r.email}.`)}`;
  } catch (e) { q = `err=${encodeURIComponent((e as Error).message)}`; }
  revalidatePath("/admin/dr-pove");
  redirect(`/admin/dr-pove?${q}`);
}

/** What's new at Poveon, for Pove to know on every call. */
export async function savePoveKnowledgeAction(f: FormData) {
  await requireAdmin();
  let err = "";
  try { await saveAdminNotes(String(f.get("notes") ?? "")); } catch (e) { err = (e as Error).message; }
  revalidatePath("/admin/dr-pove");
  redirect(`/admin/dr-pove?${err ? `err=${encodeURIComponent(err)}` : "saved=1"}`);
}

/** Admin → Medicines: switch medicines on or off, a pharmacist's note per medicine, and extra rules for Pove. */
export async function saveMedSettingsAction(f: FormData) {
  await requireAdmin();
  const { FORMULARY } = await import("@/lib/meds/formulary");
  const { saveMedSettings } = await import("@/lib/meds/server");
  const off = FORMULARY.filter((m) => f.get(`on_${m.slug}`) !== "on").map((m) => m.slug);
  const notes: Record<string, string> = {};
  for (const m of FORMULARY) { const n = String(f.get(`note_${m.slug}`) ?? "").trim(); if (n) notes[m.slug] = n.slice(0, 600); }
  let err = "";
  try { await saveMedSettings({ off, notes, rules: String(f.get("rules") ?? "").slice(0, 6000) }); } catch (e) { err = (e as Error).message; }
  revalidatePath("/admin/medicines");
  redirect(`/admin/medicines?${err ? `err=${encodeURIComponent(err)}` : "saved=1"}`);
}

/* ---------------- Doctor reviews (SQL 43) ---------------- */
export async function addReviewDoctorAction(f: FormData) {
  await requireAdmin();
  let err = "";
  try { await addReviewDoctor({ name: str(f, "name", 80), email: str(f, "email", 120), mdcn: str(f, "mdcn", 40) }); } catch (e) { err = (e as Error).message; }
  revalidatePath("/admin/reviews");
  redirect(`/admin/reviews${err ? `?err=${encodeURIComponent(err)}` : "?added=1"}`);
}
export async function reviewDoctorActiveAction(f: FormData) {
  await requireAdmin();
  await setReviewDoctorActive(uuid(f, "id"), str(f, "active", 5) === "yes");
  revalidatePath("/admin/reviews");
}
export async function doctorSignatureAction(f: FormData) {
  await requireAdmin();
  let err = "";
  try {
    const raw = f.get("signature");
    const sig = f.get("remove") === "1" ? null : cleanSignature(typeof raw === "string" ? raw : "");
    if (sig === null && f.get("remove") !== "1") throw new Error("Draw or upload a signature first.");
    await setReviewDoctorSignature(uuid(f, "id"), sig);
  } catch (e) { err = (e as Error).message; }
  revalidatePath("/admin/reviews");
  redirect(err ? `/admin/reviews?err=${encodeURIComponent(err)}` : "/admin/reviews?signed=1");
}
export async function reassignReviewAction(f: FormData) {
  await requireAdmin();
  await reassignReview(uuid(f, "id"));
  revalidatePath("/admin/reviews");
}

/* Poveon Network: organisations (pharmacies, labs, hospitals, clinics, doctors) */
const NET = "/admin/network";
const orgInput = (f: FormData): OrgInput => {
  const raw = str(f, "minute_price", 10).replace(/[₦,\s]/g, "");
  return {
    name: str(f, "name", 100), kind: str(f, "kind", 20), area: str(f, "area", 100), contact_name: str(f, "contact", 80), phone: str(f, "phone", 30),
    email: str(f, "email", 120), licence_no: str(f, "licence", 60), about: str(f, "about", 400), minute_price: raw === "" ? null : Number(raw),
  };
};
const back = (q: string) => { revalidatePath(NET); redirect(`${NET}${q}`); };
export async function addPartnerAction(f: FormData) {
  await requireAdmin();
  let err = "", id = "";
  try { id = (await addPartner(orgInput(f))).id; } catch (e) { err = (e as Error).message; }
  back(err ? `?err=${encodeURIComponent(err)}` : `?added=${id}`);
}
export async function updatePartnerAction(f: FormData) {
  await requireAdmin();
  const id = uuid(f, "id");
  let err = "";
  try { await updatePartner(id, orgInput(f)); } catch (e) { err = (e as Error).message; }
  back(err ? `?edit=${id}&err=${encodeURIComponent(err)}` : `?saved=${id}`);
}
/** Make the organisation's Paystack sub-account, so its share is paid to its bank automatically. */
export async function payoutAction(f: FormData) {
  await requireAdmin();
  const id = uuid(f, "id");
  let err = "";
  try {
    if (!paystackConfigured()) throw new Error("Paystack isn't set up yet, so the account can't be added.");
    const org = await partnerById(id);
    if (!org) throw new Error("That organisation wasn't found.");
    const acct = str(f, "account", 10).replace(/\D/g, "");
    const sub = await createSubaccount({ businessName: org.name, bankCode: str(f, "bank", 20), accountNumber: acct, email: org.email });
    await savePayout(id, { code: sub.code, bankName: sub.bankName ?? str(f, "bank_name", 80), accountName: sub.accountName, last4: acct.slice(-4) });
  } catch (e) { err = (e as Error).message; }
  back(err ? `?payout=${id}&err=${encodeURIComponent(err)}` : `?paid=${id}`);
}
export async function networkSettingsAction(f: FormData) {
  await requireAdmin();
  let err = "";
  const n = (k: string) => Number(str(f, k, 10).replace(/[₦,\s]/g, ""));
  try { await saveNetworkSettings(n("base_fee"), n("min_margin"), n("max_price")); } catch (e) { err = (e as Error).message; }
  back(err ? `?err=${encodeURIComponent(err)}` : "?settings=1");
}
export async function partnerActiveAction(f: FormData) {
  await requireAdmin();
  await setPartnerActive(uuid(f, "id"), str(f, "active", 5) === "yes");
  revalidatePath(NET);
}

/* Prescriptions written in the admin, for any patient */
export async function createAdminRxAction(f: FormData) {
  const admin = await requireAdmin();
  let err = "", id = "";
  try {
    id = (await createAdminRx({
      patient_name: str(f, "patient_name", 120), patient_age: str(f, "patient_age", 30), patient_sex: str(f, "patient_sex", 10), patient_weight: str(f, "patient_weight", 20),
      patient_phone: str(f, "patient_phone", 30), patient_email: str(f, "patient_email", 120), patient_address: str(f, "patient_address", 200),
      diagnosis: str(f, "diagnosis", 1000), medicines: str(f, "medicines", 3000), advice: str(f, "advice", 2000), follow_up: str(f, "follow_up", 300), doctor_id: str(f, "doctor_id", 40),
    }, admin.email)).id;
  } catch (e) { err = (e as Error).message; }
  let mailed = "";
  const to = str(f, "patient_email", 120);
  if (!err && f.get("email_now") === "1" && to) {
    try { await emailAdminRx(id, to); mailed = "1"; } catch (e) { mailed = (e as Error).message; }
  }
  revalidatePath("/admin/prescriptions");
  redirect(`/admin/prescriptions${err ? `?err=${encodeURIComponent(err)}` : `?made=${id}${mailed ? `&mailed=${encodeURIComponent(mailed)}` : ""}`}`);
}
export async function emailAdminRxAction(f: FormData) {
  await requireAdmin();
  const id = uuid(f, "id");
  let res = "1";
  try { await emailAdminRx(id, str(f, "email", 120)); } catch (e) { res = (e as Error).message; }
  revalidatePath("/admin/prescriptions");
  redirect(`/admin/prescriptions?sent=${id}&mailed=${encodeURIComponent(res)}`);
}

/* Brain games */
export async function saveBrainGameAction(f: FormData) {
  await requireAdmin();
  const slug = str(f, "slug", 20);
  let err = "";
  try {
    if (!isGameSlug(slug)) throw new Error("Unknown game.");
    await saveGameSettings(slug, { active: f.get("active") === "1", price: Number(str(f, "price", 10) || 0) });
  } catch (e) { err = (e as Error).message; }
  revalidatePath("/admin/brain");
  redirect(`/admin/brain${err ? `?err=${encodeURIComponent(err)}` : "?saved=1"}`);
}

export async function saveBrainBundleAction(f: FormData) {
  await requireAdmin();
  let err = "";
  try { await saveBundleSettings({ active: f.get("active") === "1", price: Number(str(f, "price", 10) || 0) }); } catch (e) { err = (e as Error).message; }
  revalidatePath("/admin/brain");
  redirect(`/admin/brain${err ? `?err=${encodeURIComponent(err)}` : "?saved=1"}`);
}
