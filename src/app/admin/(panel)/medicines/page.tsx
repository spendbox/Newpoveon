export const dynamic = "force-dynamic";
import { SubmitButton } from "@/components/buttons";
import { CONDITIONS, FORMULARY, MED_CLASSES, NO_MED_SETTINGS } from "@/lib/meds/formulary";
import { medSettings, recentPlans } from "@/lib/meds/server";
import { saveMedSettingsAction } from "../../actions";
import { aBtn, aInput, Badge, Card, H1 } from "../../ui";

const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
const ageRange = (from: number, to?: number) => {
  const f = (m: number) => (m < 24 ? `${m} mo` : `${m / 12} y`);
  return to == null ? `${f(from)}+` : `${f(from)} to ${f(to)}`;
};

/**
 * Dr. Pove's medicines: the over-the-counter list he may suggest, the safety rules each one carries,
 * and the plans he sent (with what the checks left out), so a pharmacist can keep improving it.
 */
export default async function MedicinesAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [sp, settings, plans] = await Promise.all([searchParams, medSettings().catch(() => NO_MED_SETTINGS), recentPlans().catch(() => [])]);
  const blocked = new Map<string, number>();
  for (const p of plans) for (const l of p.plan.left_out ?? []) blocked.set(l.name, (blocked.get(l.name) ?? 0) + 1);
  return (
    <>
      <H1 sub="The over-the-counter medicines Dr. Pove may suggest, and the plans he sent. Every plan is checked by the app's safety rules before a patient sees it.">Dr. Pove medicines</H1>
      {typeof sp.err === "string" && <p role="alert" className="mb-3 rounded-lg bg-act-bg px-3 py-2 text-sm font-semibold text-act-text">{sp.err}</p>}
      {sp.saved === "1" && <p className="mb-3 rounded-lg bg-good-bg px-3 py-2 text-sm font-semibold text-good-text">Saved. Dr. Pove uses this from his next call.</p>}
      <p className="mb-4 rounded-lg bg-check-bg px-3 py-2 text-sm text-check-text"><b>Before patients use this:</b> have a licensed Nigerian pharmacist check every medicine, dose and rule below, and a lawyer check that suggesting over-the-counter medicines this way is allowed (PCN and NAFDAC rules).</p>

      <form action={saveMedSettingsAction} className="flex flex-col gap-5">
        <Card>
          <h2 className="mb-1 text-base font-semibold">Extra rules for Dr. Pove</h2>
          <p className="mb-3 text-sm text-muted">Plain sentences from your pharmacist or doctors. Dr. Pove follows these over the list below, from his next call. For example: &quot;Always suggest the syrup for children under 12.&quot; The app&apos;s own safety checks still run after.</p>
          <textarea name="rules" rows={5} maxLength={6000} defaultValue={settings.rules} placeholder="For example: Don't suggest loperamide to anyone who has been to a farm or eaten street food in the last 3 days." className={`${aInput} !w-full`} />
        </Card>

        <Card>
          <h2 className="mb-1 text-base font-semibold">The medicine list ({FORMULARY.length})</h2>
          <p className="mb-3 text-sm text-muted">Untick a medicine to stop Dr. Pove suggesting it. A note is shown to patients on the plan, and Dr. Pove reads it. Doses and rules are written in the app; ask the developer to change those.</p>
          <ul className="divide-y divide-line">
            {FORMULARY.map((m) => (
              <li key={m.slug} className="py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <label className="flex items-start gap-3">
                    <input type="checkbox" name={`on_${m.slug}`} defaultChecked={!settings.off.includes(m.slug)} className="mt-1 h-5 w-5 accent-[#136F58]" />
                    <span><b className="text-[15px]">{m.name}</b> <span className="text-sm text-muted">· {m.group}</span><span className="block text-sm text-muted">{m.use}. Sold as {m.brands.join(", ")}.</span></span>
                  </label>
                  <span className="flex flex-wrap gap-1.5">
                    {m.pregnancy === "avoid" && <Badge tone="warn">Not in pregnancy</Badge>}
                    {m.breastfeeding === "avoid" && <Badge tone="warn">Not breastfeeding</Badge>}
                    <Badge>{m.maxDays} day{m.maxDays === 1 ? "" : "s"} max</Badge>
                  </span>
                </div>
                <details className="mt-2 ml-8 text-sm">
                  <summary className="cursor-pointer font-semibold text-accent">Doses and rules</summary>
                  <ul className="mt-2 flex flex-col gap-1 text-muted">{m.doses.map((d) => <li key={d.from}><b className="text-ink">{ageRange(d.from, d.to)}:</b> {d.text}</li>)}</ul>
                  {m.avoidIf.length > 0 && <p className="mt-2 text-muted"><b className="text-ink">Not with:</b> {m.avoidIf.map((c) => CONDITIONS[c]).join("; ")}</p>}
                  {m.avoidWith.length > 0 && <p className="mt-1 text-muted"><b className="text-ink">Not for people taking:</b> {m.avoidWith.map((c) => MED_CLASSES[c]).join(", ")}</p>}
                  {m.notIf.length > 0 && <p className="mt-1 text-muted"><b className="text-ink">Also not if:</b> {m.notIf.join("; ")}</p>}
                </details>
                <input name={`note_${m.slug}`} defaultValue={settings.notes[m.slug] ?? ""} maxLength={600} placeholder="Pharmacist's note (optional)" className={`${aInput} mt-2 ml-8 !w-[calc(100%-2rem)]`} />
              </li>
            ))}
          </ul>
        </Card>
        <SubmitButton className={`${aBtn} self-start`}>Save medicines</SubmitButton>
      </form>

      <Card className="mt-5">
        <h2 className="mb-1 text-base font-semibold">Plans Dr. Pove sent ({plans.length})</h2>
        <p className="mb-3 text-sm text-muted">Read these to see if he picks well. &quot;Left out&quot; means the safety checks stopped a medicine he suggested: often a sign to add a rule above.</p>
        {blocked.size > 0 && <p className="mb-3 text-sm"><b>Most often left out:</b> {[...blocked].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, c]) => `${n} (${c})`).join(", ")}</p>}
        {plans.length ? (
          <ul className="divide-y divide-line">
            {plans.map((p) => (
              <li key={p.id} className="py-3 text-sm">
                <p className="flex flex-wrap items-center gap-2"><b>{when.format(new Date(p.created_at))}</b>{p.person && <Badge>for {p.person}</Badge>}{p.opened_at ? <Badge tone="good">Opened</Badge> : <Badge>Not opened</Badge>}</p>
                <p className="mt-1">{p.plan.items?.length ? p.plan.items.map((i) => i.name).join(", ") : <span className="text-muted">Nothing passed the checks</span>}</p>
                {(p.plan.left_out?.length ?? 0) > 0 && <p className="mt-1 text-muted">Left out: {p.plan.left_out.map((l) => `${l.name} (${l.why[0]})`).join("; ")}</p>}
                {(p.plan.checked?.length ?? 0) > 0 && <p className="mt-1 text-xs text-subtle">{p.plan.checked.join(" · ")}</p>}
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">None yet.</p>}
      </Card>
    </>
  );
}
