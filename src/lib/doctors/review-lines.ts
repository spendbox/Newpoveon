import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { asSummary } from "@/lib/pove-call/util";
import type { RxLine } from "./rx";

/** "Dr. Ada Obi": doctors are shown with the title once. */
export const drName = (name: string) => (/^dr\.?\s/i.test(name.trim()) ? name.trim().replace(/^dr\.?\s*/i, "Dr. ") : `Dr. ${name.trim()}`);

/** "MDCN 12345", whether the admin typed the letters or not. */
export const mdcnText = (n: string) => (n.trim() ? (/^mdcn/i.test(n.trim()) ? n.trim().replace(/^mdcn[\s:/-]*/i, "MDCN ") : `MDCN ${n.trim()}`) : "");

const db = () => supabaseAdmin();

/** Doctor reviews of a patient's calls, for Dr. Pove (his facts and memory). Newest first. */
export async function reviewLines(userId: string): Promise<{ text: string; key: string }> {
  const { data, error } = await db().from("call_reviews").select("id, call_id, agree, notes, rx, reviewed_at, doctor_id, edits").eq("user_id", userId).eq("status", "reviewed").order("reviewed_at", { ascending: false }).limit(8);
  if (error || !data?.length) return { text: "", key: "" };
  const { data: calls } = await db().from("dr_pove_calls").select("id, created_at, summary").in("id", data.map((d) => d.call_id));
  const { data: docs } = await db().from("review_doctors").select("id, name").in("id", data.map((d) => d.doctor_id).filter(Boolean));
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
  const lines = data.map((d) => {
    const c = calls?.find((x) => x.id === d.call_id);
    const doc = docs?.find((x) => x.id === d.doctor_id);
    const rx = (Array.isArray(d.rx) ? (d.rx as RxLine[]) : []).map((l) => l.plain);
    return `${c ? day.format(new Date(c.created_at)) : ""} call "${asSummary(c?.summary)?.headline ?? ""}": reviewed by ${doc ? drName(doc.name) : "a Poveon doctor"}. ${d.agree ? "Agreed with your plan." : "Did NOT fully agree with your plan."}${d.notes ? ` Their note: ${d.notes.replace(/\s+/g, " ").slice(0, 600)}` : ""}${rx.length ? ` Prescribed: ${rx.join("; ")}.` : ""}`;
  });
  return {
    text: `\nDOCTOR REVIEWS OF YOUR CALLS (a licensed doctor checked your advice; where they differ, the doctor's word is final and overrides yours. Follow their advice, remind the patient of it, and ask how the prescribed treatment is going. Never change, stop or add to a prescription: send any question back to the doctor):\n- ${lines.join("\n- ")}`,
    key: data.map((d) => `${d.id}:${d.edits}`).join(","),
  };
}
