export const dynamic = "force-dynamic";
import { SubmitButton } from "@/components/buttons";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { callSettings, recentCalls } from "@/lib/pove-call/server";
import { CHAT_MAX_MESSAGES, SEE_DOCTOR } from "@/lib/pove-call/util";
import { giftMinutesAction, saveCallSettingsAction, savePoveKnowledgeAction } from "../../actions";
import { adminNotes } from "@/lib/pove-call/knowledge";
import { supabaseAdmin } from "@/lib/supabase/server";
import { aBtn, aInput, Badge, Card, H1 } from "../../ui";
import { ImpactTiles } from "../../impact-card";

const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Pove: what a call costs, and every call as text so a clinician can check the quality. */
export default async function DrPoveAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const [{ price, minutes, chatMinutes }, calls, notes] = await Promise.all([callSettings(), recentCalls().catch(() => []), adminNotes().catch(() => "")]);
  // Calls where the phone couldn't play Pove's voice (after SQL 36).
  const issues = new Map<string, number>();
  if (calls.length) {
    const { data } = await supabaseAdmin().from("dr_pove_calls").select("id, voice_issues").in("id", calls.map((c) => c.id)).gt("voice_issues", 0).then((r) => r, () => ({ data: null }));
    for (const r of (data ?? []) as { id: string; voice_issues: number }[]) issues.set(r.id, r.voice_issues);
  }
  return (
    <>
      <H1 sub="The AI health assistant patients talk to. Set the price here and read the calls to check them.">Pove</H1>
      <div className="mb-5"><ImpactTiles /></div>
      {typeof sp.err === "string" && <p role="alert" className="mb-3 rounded-lg bg-act-bg px-3 py-2 text-sm font-semibold text-act-text">{sp.err}</p>}
      {sp.saved === "1" && <p className="mb-3 rounded-lg bg-good-bg px-3 py-2 text-sm font-semibold text-good-text">Saved.</p>}
      <p className="mb-4 rounded-lg bg-check-bg px-3 py-2 text-sm text-check-text"><b>Before charging real patients:</b> have a licensed Nigerian doctor read some calls and the rules Pove follows, and a lawyer check the wording patients see.</p>
      {typeof sp.gift === "string" && <p className="mb-3 rounded-lg bg-good-bg px-3 py-2 text-sm font-semibold text-good-text">{sp.gift}</p>}
      <Card className="mb-5">
        <h2 className="mb-1 text-base font-semibold">Price of calls</h2>
        <p className="mb-3 text-sm text-muted">Patients add minutes with a slider (5 to 60 at a time) and pay per minute. Calls use them minute by minute; unused minutes stay for their next call. Set the price to 0 to make calls free ({minutes} minutes each).</p>
        <form action={saveCallSettingsAction} className="flex flex-wrap items-end gap-3">
          <label className="text-sm font-semibold">Price per minute (₦)<input name="price" inputMode="numeric" defaultValue={price} className={`${aInput} mt-1`} /></label>
          <label className="text-sm font-semibold">Minutes per text chat<input name="chat" inputMode="numeric" defaultValue={chatMinutes} className={`${aInput} mt-1 !w-24`} /></label>
          <SubmitButton className={aBtn}>Save</SubmitButton>
        </form>
        <p className="mt-2 text-xs text-muted">At ₦{price.toLocaleString("en-NG")} a minute, a usual 5 to 10 minute consultation costs ₦{(price * 5).toLocaleString("en-NG")} to ₦{(price * 10).toLocaleString("en-NG")}. A text chat uses {chatMinutes} minute{chatMinutes === 1 ? "" : "s"} (₦{(price * chatMinutes).toLocaleString("en-NG")}), however long it lasts, up to {CHAT_MAX_MESSAGES} messages. Set it to 0 to make chats free.</p>
        <h3 className="mt-5 mb-1 text-sm font-semibold">Give free minutes</h3>
        <form action={giftMinutesAction} className="flex flex-wrap items-end gap-3">
          <label className="text-sm font-semibold">Patient&apos;s email<input name="email" type="email" required placeholder="name@example.com" className={`${aInput} mt-1`} /></label>
          <label className="text-sm font-semibold">Minutes<input name="minutes" inputMode="numeric" required defaultValue={10} className={`${aInput} mt-1 !w-24`} /></label>
          <SubmitButton className={aBtn}>Give minutes</SubmitButton>
        </form>
        <Link href="/admin/revenue?source=dr_pove" className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-ground px-4 py-3 text-sm font-semibold hover:bg-line">
          <span>Money from minutes, minutes given free and minutes used are all on the Revenue page.</span>
          <Icon name="arrowRight" size={18} strokeWidth={2.2} className="shrink-0" />
        </Link>
      </Card>
      <Card className="mb-5">
        <h2 className="mb-1 text-base font-semibold">What&apos;s new at Poveon</h2>
        <p className="mb-3 text-sm text-muted">Pove already knows the app (pages, tools, tests, check-ins, family) and updates that by himself when the app changes. Add news he should know here: new tests or labs, prices, offers, opening hours, anything patients may ask. Plain sentences. He reads it at the start of every call.</p>
        <form action={savePoveKnowledgeAction} className="flex flex-col gap-3">
          <textarea name="notes" rows={6} maxLength={6000} defaultValue={notes} placeholder="For example: From January, home sample collection is available in Abuja as well as Lagos." className={`${aInput} !w-full`} />
          <SubmitButton className={`${aBtn} self-start`}>Save</SubmitButton>
        </form>
      </Card>
      <Card>
        <h2 className="mb-3 text-base font-semibold">Recent calls ({calls.length})</h2>
        <ul className="divide-y divide-line">
          {calls.map((c) => (
            <li key={c.id} id={`call-${c.id}`} className="scroll-mt-24 py-3">
              <details open={sp.call === c.id}>
                <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                  <b className="min-w-0 flex-1 truncate">{c.summary?.headline || "No summary"}</b>
                  {c.urgent && <Badge tone="warn">Emergency flagged</Badge>}
                  {issues.get(c.id) ? <Badge tone="warn">Voice trouble ×{issues.get(c.id)}</Badge> : null}
                  {c.see_doctor && <Badge tone={c.see_doctor === "not_needed" ? "good" : "warn"}>{SEE_DOCTOR[c.see_doctor].label.split(":")[0]}</Badge>}
                  <span className="text-xs text-muted">{c.email} · {when.format(new Date(c.created_at))}</span>
                </summary>
                <ol className="mt-2 flex flex-col gap-1.5 text-sm">
                  {c.transcript.map((t, i) => <li key={i}><b>{t.role === "user" ? "Patient" : "Pove"}:</b> {t.text}</li>)}
                </ol>
                {c.summary && <p className="mt-2 rounded bg-surface-2 p-2 text-sm"><b>Summary says:</b> may fit {c.summary.may_be.join("; ") || "nothing stated"}. {c.summary.see_doctor_reason}</p>}
              </details>
            </li>
          ))}
          {!calls.length && <li className="py-3 text-sm text-muted">No calls yet.</li>}
        </ul>
      </Card>
    </>
  );
}
