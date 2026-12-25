"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { Button, ButtonLink } from "@/components/buttons";
import { Card, Choices, Hint, SavedHere, Slider, StepTitle, Stepper } from "@/components/tools/ui";
import { useToolState } from "@/lib/tools/store";
import { usePerson } from "@/lib/tools/person-context";
import { ageNow, callName } from "@/lib/tools/people";
import { heartAge, type HeartAge, type Sex } from "@/lib/scoring/who-cvd";
import { EXTENDED_MIN_AGE, HEART_AGE_REFERENCE } from "@/config/site";

interface Me { age: number | null; sex: Sex | null; sbp: number | null; weight: number | null; height: number | null; smoker: boolean | null }

const ha = (age: number, sex: Sex, sbp: number, bmi: number, smoker: boolean) => heartAge({ age, sex, sbp, bmi, smoker }, HEART_AGE_REFERENCE, undefined, EXTENDED_MIN_AGE);
const show = (h: HeartAge | null) => (h ? (h.kind === "below" ? `${h.value}` : h.kind === "above" ? `${h.value}+` : `${h.value}`) : "–");

export function HeartRewind() {
  const ctx = usePerson();
  const person = ctx?.person;
  const f = person?.facts ?? {};
  const [saved, setSaved, ready, reset] = useToolState<Me>("heart-rewind", { age: null, sex: null, sbp: null, weight: null, height: null, smoker: null });
  // What we already know about this person (their check, family record, other tools) comes first.
  const known: Me = {
    age: ageNow(f) ?? saved.age, sex: f.sex ?? saved.sex, sbp: f.sbp ?? saved.sbp,
    weight: f.weight ?? saved.weight, height: f.height ?? saved.height, smoker: f.smoker ?? saved.smoker,
  };
  const [draft, setDraft] = useState<Me | null>(null);
  const me = draft ?? known;
  const setMe = (m: Me) => setDraft(m);
  const fromDob = !!f.dob;
  const complete = (m: Me) => !!(m.age && m.sex && m.sbp && m.weight && m.height && m.smoker !== null);
  const self = !person || person.id === "me";
  const name = person ? callName(person) : "you";
  if (!ready) return <div className="h-60 animate-pulse rounded-[var(--radius-xl)] bg-surface-2" />;

  function done() {
    if (!complete(me)) return;
    setSaved(me);
    ctx?.saveFacts({ sex: me.sex!, sbp: me.sbp!, weight: me.weight!, height: me.height!, smoker: me.smoker!, ...(fromDob ? {} : { age: me.age! }) });
    setDraft(null);
  }

  if (!complete(known) || draft) {
    const prefilled = Object.values(known).filter((v) => v !== null).length;
    return (
      <div className="flex flex-col gap-5">
        <StepTitle title={self ? "A few numbers about you" : `A few numbers about ${name}`} sub="Use the latest blood pressure reading. No reading? Get one free at most pharmacies." />
        {prefilled > 0 && !draft && <Hint title="Filled in for you">We used what we already know{self ? "" : ` about ${name}`}. Check it&apos;s still right, then add what&apos;s missing.</Hint>}
        <Choices label="Sex" cols={2} value={me.sex} onChange={(sex) => setMe({ ...me, sex })} options={[{ value: "female", label: "Woman", icon: "female" }, { value: "male", label: "Man", icon: "male" }]} />
        {fromDob
          ? <p className="rounded-[var(--radius-lg)] bg-surface-2 px-4 py-3 text-[14px]"><span className="text-muted">Age</span> <span className="font-semibold">{me.age} years</span> <span className="text-subtle">(from date of birth)</span></p>
          : <Stepper id="age" label="Age" value={me.age} onChange={(age) => setMe({ ...me, age })} min={30} max={79} unit="years" />}
        <Stepper id="sbp" label="Blood pressure, top number" value={me.sbp} onChange={(sbp) => setMe({ ...me, sbp })} min={90} max={220} unit="mmHg" />
        <div className="grid grid-cols-2 gap-3">
          <Stepper id="w" label="Weight" value={me.weight} onChange={(weight) => setMe({ ...me, weight })} min={35} max={200} unit="kg" />
          <Stepper id="h" label="Height" value={me.height} onChange={(height) => setMe({ ...me, height })} min={130} max={210} unit="cm" />
        </div>
        <Choices label={self ? "Do you smoke?" : "Do they smoke?"} cols={2} value={me.smoker === null ? null : me.smoker ? "y" : "n"} onChange={(v) => setMe({ ...me, smoker: v === "y" })}
          options={self ? [{ value: "n", label: "I don't smoke" }, { value: "y", label: "I smoke" }] : [{ value: "n", label: "Doesn't smoke" }, { value: "y", label: "Smokes" }]} />
        <Button disabled={!complete(me) || (me.age ?? 0) < 30 || (me.age ?? 0) > 79} iconRight="arrowRight" onClick={done}>{self ? "See my heart age" : `See ${name}'s heart age`}</Button>
        {(me.age ?? 0) > 0 && ((me.age ?? 0) < 30 || (me.age ?? 0) > 79) && <Hint title="For ages 30 to 79">Heart age is worked out for adults 30 to 79.</Hint>}
        {draft && complete(known) && <button type="button" onClick={() => setDraft(null)} className="min-h-[44px] text-[14px] font-semibold text-muted underline">Cancel</button>}
      </div>
    );
  }

  return <Rewind me={known as Required<{ [K in keyof Me]: NonNullable<Me[K]> }>} self={self} name={name} onEdit={() => setDraft(known)} onReset={reset} />;
}

function Rewind({ me, self, name, onEdit, onReset }: { me: { age: number; sex: Sex; sbp: number; weight: number; height: number; smoker: boolean }; self: boolean; name: string; onEdit: () => void; onReset: () => void }) {
  const bmiNow = me.weight / (me.height / 100) ** 2;
  const [sbp, setSbp] = useState(me.sbp);
  const [kg, setKg] = useState(me.weight);
  const [quit, setQuit] = useState(false);
  const now = ha(me.age, me.sex, me.sbp, bmiNow, me.smoker);
  const then = ha(me.age, me.sex, sbp, kg / (me.height / 100) ** 2, me.smoker && !quit);
  const gap = now && then ? now.value - then.value : 0;
  const older = now ? now.value - me.age : 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[var(--radius-xl)] bg-coral-soft p-4"><p className="text-[12.5px] font-semibold text-act-text">Heart age now</p><p className="tabular mt-1 font-display text-[46.5px] leading-none font-bold">{show(now)}</p><p className="mt-1 text-[12.5px] text-muted">{older > 0 ? `${older} years older than ${self ? "you" : name}` : older < 0 ? `${-older} years younger than ${self ? "you" : name}` : "Same as your age"}</p></div>
        <div className={`rounded-[var(--radius-xl)] p-4 transition-colors ${gap > 0 ? "bg-primary text-white" : "bg-surface-2"}`}><p className={`text-[12.5px] font-semibold ${gap > 0 ? "text-white/80" : "text-muted"}`}>Could be</p><p className="tabular mt-1 font-display text-[46.5px] leading-none font-bold">{show(then)}</p><p className={`mt-1 text-[12.5px] ${gap > 0 ? "text-white/85" : "text-muted"}`}>{gap > 0 ? `${gap} years younger` : "Move the sliders"}</p></div>
      </div>

      <Card>
        <h3 className="text-[16.5px] font-bold">{self ? "What if you…" : `What if ${name}…`}</h3>
        <div className="mt-4 flex flex-col gap-6">
          <div>
            <Slider id="s-sbp" label={self ? "Lowered your blood pressure to" : "Lowered their blood pressure to"} value={sbp} onChange={setSbp} min={Math.min(110, me.sbp)} max={me.sbp} format={(v) => `${v}`} />
            <p className="mt-1 text-[12.5px] text-muted">Less salt and seasoning cubes alone can take off 5 to 6 points.</p>
          </div>
          <div>
            <Slider id="s-kg" label="Weighed" value={kg} onChange={setKg} min={Math.max(40, Math.round(me.weight - 20))} max={me.weight} format={(v) => `${v} kg`} />
            <p className="mt-1 text-[12.5px] text-muted">{kg < me.weight ? `That's ${me.weight - kg} kg less.` : "Losing 5 kg makes a real difference."}</p>
          </div>
          {me.smoker && (
            <button type="button" aria-pressed={quit} onClick={() => setQuit(!quit)} className={`flex min-h-[56px] items-center gap-3 rounded-[var(--radius-lg)] border px-4 text-left ${quit ? "border-primary bg-primary-soft" : "border-line-strong"}`}>
              <span className={`flex h-6 w-6 items-center justify-center rounded-[6px] border-2 ${quit ? "border-primary bg-primary text-white" : "border-line-strong"}`}>{quit && <Icon name="check" size={14} strokeWidth={3} />}</span>
              <span className="text-[15px] font-semibold whitespace-nowrap">Stopped smoking</span>
              <span className="ml-auto text-[12.5px] text-muted">biggest change</span>
            </button>
          )}
        </div>
      </Card>

      {gap > 0 && <ButtonLink href={me.smoker && quit ? "/tools/quit-coach" : sbp < me.sbp ? "/tools/bp-week" : "/doctor"} iconRight="arrowRight">{me.smoker && quit ? "Start Quit Coach" : sbp < me.sbp ? "Know your true BP first" : "Get help with weight"}</ButtonLink>}
      <button type="button" onClick={onEdit} className="min-h-[44px] text-[14px] font-semibold text-primary underline">{self ? "Change my numbers" : `Change ${name}'s numbers`}</button>
      <p className="text-[12px] leading-5 text-subtle">Heart age compares your 10-year risk of heart attack or stroke with someone with healthy numbers (BP 120, BMI 22, no smoking). Below 40, it is an estimate.</p>
      <SavedHere onClear={onReset} />
    </div>
  );
}
