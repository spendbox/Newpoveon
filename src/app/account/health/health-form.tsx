"use client";
import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { SubmitButton } from "@/components/buttons";
import { CONDITIONS, CONDITION_KEYS, type Condition } from "@/lib/meds/formulary";
import { saveHealthAction } from "./actions";

type Profile = {
  allergies: string[]; no_allergies: boolean; conditions: Condition[]; other_conditions: string; no_conditions: boolean;
  medicines: string[]; no_medicines: boolean; pregnant: "yes" | "no" | "maybe" | null; breastfeeding: boolean | null;
};

const ALLERGY_PICKS = ["Penicillin", "Sulfa drugs", "Aspirin", "Ibuprofen", "Paracetamol", "Chloroquine"];
const chip = "inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] font-medium transition";

function Card({ icon, tone, title, sub, children }: { icon: IconName; tone: string; title: string; sub: string; children: ReactNode }) {
  return (
    <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${tone}`}><Icon name={icon} size={20} strokeWidth={2} /></span>
        <div className="min-w-0"><h2 className="text-[15.5px] font-bold">{title}</h2><p className="text-[13px] text-muted">{sub}</p></div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** A list someone types into: chips with a remove button, a box to add more, and quick picks. */
function ListInput({ items, setItems, placeholder, picks = [], label }: { items: string[]; setItems: (x: string[]) => void; placeholder: string; picks?: string[]; label: string }) {
  const [text, setText] = useState("");
  const add = (v: string) => {
    const t = v.replace(/\s+/g, " ").trim().slice(0, 60);
    if (t.length > 1 && !items.some((i) => i.toLowerCase() === t.toLowerCase()) && items.length < 20) setItems([...items, t]);
    setText("");
  };
  const left = picks.filter((p) => !items.some((i) => i.toLowerCase() === p.toLowerCase()));
  return (
    <div>
      {items.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">{items.map((i) => (
          <li key={i}><button type="button" onClick={() => setItems(items.filter((x) => x !== i))} className={`${chip} border-[#136F58] bg-[#EAF4EF] text-[#0F5A48]`} aria-label={`Remove ${i}`}>{i}<Icon name="close" size={14} strokeWidth={2.4} /></button></li>
        ))}</ul>
      )}
      <div className="flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(text); } }} placeholder={placeholder} aria-label={label} maxLength={60}
          className="min-h-[48px] min-w-0 flex-1 rounded-[var(--radius-md)] border border-line-strong bg-white px-3.5 text-[15px]" />
        <button type="button" onClick={() => add(text)} disabled={text.trim().length < 2} className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-full bg-ink px-5 text-[14px] font-semibold text-white disabled:opacity-40"><Icon name="plus" size={16} strokeWidth={2.4} /> Add</button>
      </div>
      {left.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{left.map((p) => <button key={p} type="button" onClick={() => add(p)} className={`${chip} border-line-strong bg-white text-muted hover:text-ink`}><Icon name="plus" size={13} strokeWidth={2.4} />{p}</button>)}</div>}
    </div>
  );
}

function NoneBox({ on, set, disabled, children }: { on: boolean; set: (v: boolean) => void; disabled: boolean; children: ReactNode }) {
  return (
    <label className={`mt-4 flex min-h-[44px] items-center gap-3 rounded-[var(--radius-md)] bg-surface-2 px-3.5 text-[14px] ${disabled ? "opacity-50" : "cursor-pointer"}`}>
      <input type="checkbox" checked={on && !disabled} disabled={disabled} onChange={(e) => set(e.target.checked)} className="h-5 w-5 accent-[#136F58]" />{children}
    </label>
  );
}

function Choice<T extends string | boolean>({ value, set, options, label }: { value: T | null; set: (v: T) => void; options: [T, string][]; label: string }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[14px] font-semibold">{label}</legend>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>{options.map(([v, l]) => (
        <button key={String(v)} type="button" onClick={() => set(v)} aria-pressed={value === v}
          className={`min-h-[48px] rounded-[var(--radius-md)] border text-center text-[14px] font-semibold ${value === v ? "border-[#136F58] bg-[#EAF4EF] text-[#0F5A48]" : "border-line-strong bg-white"}`}>{l}</button>
      ))}</div>
    </fieldset>
  );
}

export function HealthForm({ initial, woman, action = saveHealthAction, hidden = {}, name }: { initial: Profile; woman: "yes" | "no" | "unknown"; action?: (f: FormData) => Promise<void>; hidden?: Record<string, string>; name?: string }) {
  const their = name ? `${name}'s` : "my";
  const [p, setP] = useState<Profile>(initial);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }));
  const toggle = (c: Condition) => set("conditions", p.conditions.includes(c) ? p.conditions.filter((x) => x !== c) : [...p.conditions, c]);
  return (
    <form action={action} className="flex max-w-2xl flex-col gap-4">
      <input type="hidden" name="data" value={JSON.stringify(p)} />
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <Card icon="alert" tone="bg-act-bg text-act-text" title="Medicine allergies" sub={`Any medicine that gave ${name ? "them" : "you"} a rash, swelling or trouble breathing.`}>
        <ListInput label="Add an allergy" items={p.allergies} setItems={(x) => set("allergies", x)} placeholder="For example penicillin" picks={ALLERGY_PICKS} />
        <NoneBox on={p.no_allergies} set={(v) => set("no_allergies", v)} disabled={p.allergies.length > 0}>{name ? `${name} has no known medicine allergies` : "I have no known medicine allergies"}</NoneBox>
      </Card>

      <Card icon="heart" tone="bg-[#EAF4EF] text-[#136F58]" title="Long-term conditions" sub={`Tap any a doctor has told ${name ? "them" : "you"} about.`}>
        <div className="flex flex-wrap gap-2">{CONDITION_KEYS.map((c) => {
          const on = p.conditions.includes(c);
          return <button key={c} type="button" onClick={() => toggle(c)} aria-pressed={on} className={`${chip} ${on ? "border-[#136F58] bg-[#EAF4EF] text-[#0F5A48]" : "border-line-strong bg-white"}`}>{on && <Icon name="check" size={14} strokeWidth={2.6} />}{CONDITIONS[c]}</button>;
        })}</div>
        <label className="mt-4 block text-[14px] font-semibold">Anything else<input value={p.other_conditions} onChange={(e) => set("other_conditions", e.target.value.slice(0, 300))} placeholder="For example thyroid problem" className="mt-1.5 block min-h-[48px] w-full rounded-[var(--radius-md)] border border-line-strong bg-white px-3.5 text-[15px] font-normal" /></label>
        <NoneBox on={p.no_conditions} set={(v) => set("no_conditions", v)} disabled={p.conditions.length > 0 || !!p.other_conditions.trim()}>{name ? `${name} has none of these` : "I have none of these"}</NoneBox>
      </Card>

      <Card icon="pill" tone="bg-sun-soft text-[#6b4700]" title={name ? `Medicines ${name} takes` : "Medicines I take"} sub={`Everything ${name ? "they take" : "you take"} regularly, including herbal remedies and supplements.`}>
        <ListInput label="Add a medicine" items={p.medicines} setItems={(x) => set("medicines", x)} placeholder="For example amlodipine 5 mg" />
        <NoneBox on={p.no_medicines} set={(v) => set("no_medicines", v)} disabled={p.medicines.length > 0}>{name ? `${name} doesn't take any medicines` : "I don't take any medicines"}</NoneBox>
      </Card>

      {woman !== "no" && (
        <Card icon="female" tone="bg-[#FCE8EF] text-[#B4235A]" title="Pregnancy" sub={woman === "unknown" ? "For women only. Many medicines aren't safe in pregnancy." : "Many medicines aren't safe in pregnancy or when breastfeeding."}>
          <div className="flex flex-col gap-4">
            <Choice label={name ? `Is ${name} pregnant?` : "Are you pregnant?"} value={p.pregnant} set={(v) => set("pregnant", v)} options={[["no", "No"], ["yes", "Yes"], ["maybe", "Not sure"]]} />
            <Choice label={name ? `Is ${name} breastfeeding?` : "Are you breastfeeding?"} value={p.breastfeeding} set={(v) => set("breastfeeding", v)} options={[[false, "No"], [true, "Yes"]]} />
          </div>
          <p className="mt-3 text-[12.5px] text-muted">We ask again after a month, as this changes.</p>
        </Card>
      )}

      <div>
        <SubmitButton pendingText="Saving…" className="flex min-h-[52px] w-full items-center justify-center rounded-full bg-[#136F58] px-8 text-[15px] font-bold text-white md:w-auto">Save {their} health details</SubmitButton>
      </div>
    </form>
  );
}
