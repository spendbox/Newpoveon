"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Notice, inputCls } from "@/components/ui";
import { DobInput } from "@/components/dob-input";
import { payForMember } from "./pay-box";
import { ageText, consentText, GENOTYPES, isChild, RELATION_LABEL, RELATIONS, type Member, type Relation, type Sex, type Genotype } from "@/lib/family/members";

async function send(method: "POST" | "PATCH" | "DELETE", body: unknown): Promise<{ ok: boolean; id?: string; error?: string }> {
  const r = await fetch("/api/family", { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const j = await r?.json().catch(() => null);
  return r?.ok ? { ok: true, id: j?.id } : { ok: false, error: j?.error ?? "Couldn't save. Please check your connection and try again." };
}

function Pills<T extends string>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T | null; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup">
        {options.map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
            className={`min-h-[44px] rounded-full border px-4 text-[15px] font-medium whitespace-nowrap ${value === v ? "border-primary bg-primary-soft text-ink shadow-[0_0_0_1px_var(--color-primary)]" : "border-line-strong bg-surface hover:bg-surface-2"}`}>
            {l}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Add someone, or change their details. */
export function MemberForm({ member, onDone, price, onDraft }: {
  member?: Member; onDone?: () => void; price?: number;
  /** Before having an account: hand the details back instead of saving them. */
  onDraft?: (m: Omit<Member, "id">) => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(member?.name ?? "");
  const [relation, setRelation] = useState<Relation | null>(member?.relation ?? null);
  const [dob, setDob] = useState<string | undefined>(member?.dob);
  const [sex, setSex] = useState<Sex | null>(member?.sex ?? null);
  const [genotype, setGenotype] = useState<Genotype | null>(member?.genotype ?? null);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clean = name.replace(/\s+/g, " ").trim();
  const child = dob ? isChild(dob) : relation === "child";
  const ready = clean && relation && dob && sex && (member || consent);

  async function save() {
    setError(null);
    if (onDraft && relation && dob && sex) return onDraft({ name: clean, relation, dob, sex, genotype });
    const body = { id: member?.id, name: clean, relation, dob, sex, genotype: genotype ?? undefined, consent };
    const r = await send(member ? "PATCH" : "POST", body);
    if (!r.ok) return setError(r.error ?? null);
    if (member) {
      onDone?.();
      router.refresh();
      return;
    }
    // New person: straight on to paying for their first month. If payments are off, show their page.
    const payError = r.id ? await payForMember(r.id) : "x";
    if (payError) router.push(`/account/family/${r.id}`);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="fm-name" className="text-sm font-semibold">What do you call them?</label>
        <input id="fm-name" maxLength={40} autoCapitalize="words" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mama, Papa, Tolu" />
      </div>
      <Pills label="They are my" options={RELATIONS.map((r) => [r, RELATION_LABEL[r]])} value={relation} onChange={setRelation} />
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">Date of birth</legend>
        <DobInput key={member?.id ?? "new"} idPrefix="fm-dob" value={dob} onChange={setDob} minAge={0} maxAge={110} describe={(iso) => `${clean || "They"}: ${ageText(iso)}.`} />
        <p className="text-xs text-subtle">Not sure of the exact day? Pick your best guess. 1 January is fine if only the year is known.</p>
      </fieldset>
      <Pills label="Sex" options={[["female", "Female"], ["male", "Male"]]} value={sex} onChange={setSex} />
      <Pills label="Genotype (if known)" options={GENOTYPES.map((g) => [g, g === "unknown" ? "Not known" : g])} value={genotype} onChange={setGenotype} />
      {!member && (
        <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-line bg-surface-2 p-4 text-[15px] leading-snug">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>{consentText(clean || "This person", child)}</span>
        </label>
      )}
      {error && <Notice tone="warn">{error}</Notice>}
      <Button disabled={!ready} onClick={save} iconRight={member ? "check" : "arrowRight"}>{member ? "Save changes" : onDraft ? "Continue" : `Add ${clean || "them"}${price ? ` · ₦${price.toLocaleString("en-NG")} a month` : ""}`}</Button>
    </div>
  );
}

/** Edit and remove, folded away under the member's page. */
export function MemberSettings({ member }: { member: Member }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function remove() {
    const r = await send("DELETE", { id: member.id });
    if (!r.ok) return setError(r.error ?? null);
    router.push("/account/family");
    router.refresh();
  }
  return (
    <section className="mt-10 rounded-[var(--radius-lg)] border border-line bg-surface p-4">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-[44px] w-full items-center justify-between text-left text-[15px] font-semibold">
        Change {member.name}&apos;s details <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="mt-4">
          <MemberForm member={member} onDone={() => setOpen(false)} />
          <div className="mt-8 border-t border-line pt-5">
            {!confirm ? (
              <Button variant="quiet" icon="trash" onClick={() => setConfirm(true)}>Remove {member.name}</Button>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-[15px]">This deletes {member.name} and every check saved for them. It can&apos;t be undone.</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={remove} icon="trash">Yes, remove</Button>
                  <Button variant="quiet" onClick={() => setConfirm(false)}>Keep</Button>
                </div>
              </div>
            )}
            {error && <div className="mt-3"><Notice tone="warn">{error}</Notice></div>}
          </div>
        </div>
      )}
    </section>
  );
}
