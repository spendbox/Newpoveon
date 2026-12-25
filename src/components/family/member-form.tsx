"use client";
import { useState } from "react";
import Image from "next/image";
import { useRouter } from "@/lib/router";
import { Icon } from "@/components/icons";
import { Button, Notice, inputCls } from "@/components/ui";
import { DobInput } from "@/components/dob-input";
import { ageText, consentText, toolsFor, GENOTYPES, isChild, RELATION_LABEL, RELATIONS, type Member, type Relation, type Sex, type Genotype } from "@/lib/family/members";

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
            className={`min-h-[44px] rounded-full border px-4 text-[14px] font-medium whitespace-nowrap ${value === v ? "border-primary bg-primary-soft text-ink shadow-[0_0_0_1px_var(--color-primary)]" : "border-line-strong bg-surface hover:bg-surface-2"}`}>
            {l}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** A photo for each kind of family member, so the choice reads at a glance. */
const RELATION_PHOTO: Record<Relation, [src: string, pos: string]> = {
  mother: ["/photos/mama-blue.jpg", "50% 18%"],
  father: ["/photos/papa-hat.jpg", "50% 12%"],
  child: ["/photos/baby-hat.jpg", "62% 30%"],
  spouse: ["/photos/man-glasses.jpg", "50% 15%"],
  grandparent: ["/photos/elder-woman.jpg", "50% 20%"],
  sibling: ["/photos/women-flex.jpg", "50% 20%"],
  other: ["/photos/open-arms.jpg", "50% 12%"],
};

function RelationCards({ value, onChange, quiet = false }: { value: Relation | null; onChange: (r: Relation) => void; /** The step already asks the question. */ quiet?: boolean }) {
  return (
    <fieldset>
      <legend className={quiet ? "sr-only" : "mb-2 text-sm font-semibold"}>They are my</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="radiogroup">
        {RELATIONS.map((r) => {
          const on = value === r;
          const [src, pos] = RELATION_PHOTO[r];
          return (
            <button key={r} type="button" role="radio" aria-checked={on} onClick={() => onChange(r)}
              className={`group relative overflow-hidden ${r === "other" ? "col-span-2 aspect-[2/1] sm:aspect-auto" : "aspect-[4/5]"} rounded-[var(--radius-lg)] text-left transition focus-visible:outline-none ${on ? "ring-[3px] ring-primary ring-offset-2 ring-offset-surface" : "ring-1 ring-line hover:ring-2 hover:ring-primary/60"}`}>
              <Image src={src} alt="" fill sizes="(min-width: 640px) 180px, 45vw" className={`object-cover transition duration-300 group-hover:scale-[1.04] ${on ? "scale-[1.04]" : ""}`} style={{ objectPosition: pos }} />
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#161B22]/90 via-[#161B22]/25 to-transparent" />
              {on && <span className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-sun text-ink shadow-[var(--shadow-sm)]"><Icon name="check" size={16} strokeWidth={3} /></span>}
              <span className="absolute inset-x-3 bottom-3 text-[15.5px] leading-tight font-semibold text-white">{RELATION_LABEL[r]}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Add someone, or change their details. */
export function MemberForm({ member, onDone, onDraft, familyId }: {
  member?: Member; onDone?: () => void;
  /** Add the new person straight into this family. */
  familyId?: string;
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
  const [step, setStep] = useState(0);
  const clean = name.replace(/\s+/g, " ").trim();
  const child = dob ? isChild(dob) : relation === "child";
  const ready = clean && relation && dob && sex && (member || consent);

  async function save() {
    setError(null);
    if (onDraft && relation && dob && sex) return onDraft({ name: clean, relation, dob, sex, genotype });
    const body = { id: member?.id, name: clean, relation, dob, sex, genotype: genotype ?? undefined, consent, familyId };
    const r = await send(member ? "PATCH" : "POST", body);
    if (!r.ok) return setError(r.error ?? null);
    if (member) {
      onDone?.();
      router.refresh();
      return;
    }
    // New person: nothing is charged yet. Their page opens, a check is filled in, then the pay screen.
    // Several checks (a child, or a parent 60+): straight into the full check. Otherwise their page.
    router.push(dob && isChild(dob) && sex && toolsFor({ dob, sex }).length > 1 ? `/account/family/${r.id}/check` : `/account/family/${r.id}`);
    router.refresh();
  }

  if (!member) {
    // Adding someone: one question at a time. Mom and Dad skip the sex question.
    type Step = "relation" | "name" | "dob" | "sex" | "genotype" | "confirm";
    const order: Step[] = ["relation", "name", "dob", ...(relation === "mother" || relation === "father" ? [] : ["sex" as const]), "genotype", "confirm"];
    const at = order[Math.min(step, order.length - 1)];
    const next = () => setStep((n) => Math.min(n + 1, order.length - 1));
    const who = clean || "them";
    const title: Record<Step, string> = {
      relation: "They are my…",
      name: "What do you call them?",
      dob: `When was ${who} born?`,
      sex: `Is ${who} female or male?`,
      genotype: `Do you know ${clean ? `${clean}'s` : "their"} genotype?`,
      confirm: `Ready to add ${who}`,
    };
    const choose = (fn: () => void) => { fn(); setTimeout(next, 180); };
    return (
      <div className="flex flex-col gap-5">
        <div>
          <div className="flex items-center justify-between gap-3">
            {step > 0 ? (
              <button type="button" onClick={() => setStep(step - 1)} className="-ml-2 flex min-h-[44px] items-center gap-1.5 rounded-full px-2 text-[14px] font-semibold whitespace-nowrap text-muted hover:text-ink active:opacity-70">
                <Icon name="arrowLeft" size={16} strokeWidth={2.2} /> Back
              </button>
            ) : <span />}
            <span className="text-[12.5px] font-semibold whitespace-nowrap text-subtle">Step {step + 1} of {order.length}</span>
          </div>
          <div className="mt-2 flex gap-1.5" aria-hidden="true">
            {order.map((k, i) => <span key={k} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? "bg-primary" : "bg-line"}`} />)}
          </div>
          <h3 className="mt-5 text-[20.5px] leading-tight font-bold" aria-live="polite">{title[at]}</h3>
        </div>

        {at === "relation" && (
          <RelationCards quiet value={relation} onChange={(r) => choose(() => {
            setRelation(r);
            if (r === "mother") { setSex("female"); if (!clean || clean === "Dad") setName("Mom"); }
            if (r === "father") { setSex("male"); if (!clean || clean === "Mom") setName("Dad"); }
          })} />
        )}

        {at === "name" && (
          <form onSubmit={(e) => { e.preventDefault(); if (clean) next(); }} className="flex flex-col gap-4">
            <label htmlFor="fm-name" className="sr-only">Their name</label>
            <input id="fm-name" autoFocus maxLength={40} autoCapitalize="words" className={`${inputCls} text-lg`} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mom, Dad, Tolu" />
            <p className="-mt-2 text-xs text-subtle">This is how we&apos;ll call them across the app. A nickname is fine.</p>
            <Button type="submit" disabled={!clean} iconRight="arrowRight">Next</Button>
          </form>
        )}

        {at === "dob" && (
          <div className="flex flex-col gap-4">
            <DobInput key="new" idPrefix="fm-dob" value={dob} onChange={setDob} minAge={0} maxAge={110} describe={(iso) => `${clean || "They"}: ${ageText(iso)}.`} />
            <p className="-mt-2 text-xs text-subtle">Not sure of the exact day? Pick your best guess. 1 January is fine if only the year is known.</p>
            <Button disabled={!dob} onClick={next} iconRight="arrowRight">Next</Button>
          </div>
        )}

        {at === "sex" && <Pills label="Sex" options={[["female", "Female"], ["male", "Male"]]} value={sex} onChange={(v) => choose(() => setSex(v))} />}

        {at === "genotype" && (
          <div className="flex flex-col gap-3">
            <Pills label="Genotype" options={GENOTYPES.map((g) => [g, g === "unknown" ? "Not known" : g])} value={genotype} onChange={(v) => choose(() => setGenotype(v))} />
            <p className="text-xs text-subtle">Not sure? Choose &ldquo;Not known&rdquo;. You can add it later.</p>
          </div>
        )}

        {at === "confirm" && (
          <div className="flex flex-col gap-4">
            <dl className="divide-y divide-line rounded-[var(--radius-md)] border border-line">
              {([["They are my", relation ? RELATION_LABEL[relation] : "", 0], ["Name", clean, 1], ["Born", dob ? ageText(dob) : "", 2],
                ...(order.includes("sex") ? [["Sex", sex === "female" ? "Female" : sex === "male" ? "Male" : "", 3] as const] : []),
                ["Genotype", !genotype || genotype === "unknown" ? "Not known" : genotype, order.indexOf("genotype")]] as const).map(([k, v, i]) => (
                <div key={k} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[14px]">
                  <dt className="text-muted">{k}</dt>
                  <dd className="flex min-w-0 items-center gap-3"><span className="truncate font-semibold">{v}</span>
                    <button type="button" onClick={() => setStep(i)} className="min-h-[36px] shrink-0 rounded-full px-2 text-[13px] font-semibold text-primary hover:underline">Change</button></dd>
                </div>
              ))}
            </dl>
            <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-line bg-surface-2 p-4 text-[14px] leading-snug">
              <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>{consentText(clean || "This person", child)}</span>
            </label>
            {error && <Notice tone="warn">{error}</Notice>}
            <Button disabled={!ready} onClick={save} iconRight="arrowRight">{onDraft ? "Continue" : `Add ${clean || "them"}`}</Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="fm-name" className="text-sm font-semibold">What do you call them?</label>
        <input id="fm-name" maxLength={40} autoCapitalize="words" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mom, Dad, Tolu" />
      </div>
      <RelationCards value={relation} onChange={(r) => { setRelation(r); if (r === "mother") setSex("female"); if (r === "father") setSex("male"); }} />
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">Date of birth</legend>
        <DobInput key={member?.id ?? "new"} idPrefix="fm-dob" value={dob} onChange={setDob} minAge={0} maxAge={110} describe={(iso) => `${clean || "They"}: ${ageText(iso)}.`} />
        <p className="text-xs text-subtle">Not sure of the exact day? Pick your best guess. 1 January is fine if only the year is known.</p>
      </fieldset>
      <Pills label="Sex" options={[["female", "Female"], ["male", "Male"]]} value={sex} onChange={setSex} />
      <Pills label="Genotype (if known)" options={GENOTYPES.map((g) => [g, g === "unknown" ? "Not known" : g])} value={genotype} onChange={setGenotype} />
      {!member && (
        <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-line bg-surface-2 p-4 text-[14px] leading-snug">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>{consentText(clean || "This person", child)}</span>
        </label>
      )}
      {error && <Notice tone="warn">{error}</Notice>}
      <Button disabled={!ready} onClick={save} iconRight={member ? "check" : "arrowRight"}>{member ? "Save changes" : onDraft ? "Continue" : `Add ${clean || "them"}`}</Button>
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
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-[44px] w-full items-center justify-between text-left text-[14px] font-semibold">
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
                <p className="text-[14px]">This deletes {member.name} and every check saved for them. It can&apos;t be undone.</p>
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
