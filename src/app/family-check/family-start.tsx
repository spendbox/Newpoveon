"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button, Notice, ResultCard, StatusLabel, inputCls } from "@/components/ui";
import { Icon } from "@/components/icons";
import { MemberForm } from "@/components/family/member-form";
import { AdultRunner } from "@/components/family/adult-runner";
import { ChildSteps, type ChildEntry } from "@/components/family/child-steps";
import { ElderForm, GrowthForm, HabitsForm, MilestoneForm, PscForm, VaccineForm } from "@/components/family/tools";
import { scoreAdult } from "@/lib/family/adult";
import { computeEntry } from "@/lib/family/entries";
import { ageInMonths, ageText, toolsFor, TOOLS, type EntryKind, type EntryMode, type Member } from "@/lib/family/members";
import type { Answers } from "@/lib/questions";

type Draft = Omit<Member, "id">;
type Step = "who" | "tool" | "mode" | "answer" | "save";
const ngn = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const STATUS_WORD = { good: "Looking good", check: "Worth a look", act: "Needs action" } as const;

/**
 * Check on a family member without an account:
 * who they are → which check → answers → a locked preview → email and pay → saved to a new account.
 */
export function FamilyStart({ price, signedInEmail, today }: { price: number; signedInEmail: string | null; today: string }) {
  const [step, setStep] = useState<Step>("who");
  const [member, setMember] = useState<Draft | null>(null);
  const [kind, setKind] = useState<EntryKind | null>(null);
  const [mode, setMode] = useState<EntryMode>("proxy");
  const [data, setData] = useState<unknown>(null);
  const [more, setMore] = useState<ChildEntry[]>([]);
  const [email, setEmail] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const m = member ? { ...member, id: "" } : null;
  const n = member?.name ?? "";
  // Several checks fit (a child, or a parent 60+): every section in one stepped check, paid for once.
  const kid = !!member && toolsFor(member).length > 1;

  function go(s: Step) {
    setStep(s);
    setError(null);
    window.scrollTo({ top: 0 });
  }
  async function answered(d: unknown, md: EntryMode) {
    setData(d);
    setMode(md);
    go("save");
    return null;
  }
  async function pay() {
    setError(null);
    const r = await fetch("/api/family/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ draft: { member, kind, mode, data, ...(more.length ? { more } : {}) }, email, consent: agree }) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    if (r?.ok && j?.authorizationUrl) return window.location.assign(j.authorizationUrl);
    setError(j?.error ?? "We couldn't start the payment. Please try again.");
  }

  const back = (to: Step, label = "Back") => (
    <button type="button" onClick={() => go(to)} className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> {label}</button>
  );

  if (step === "who" || !member || !m) {
    return (
      <>
        <div className="pv-photo mb-6 aspect-[16/9] md:aspect-[2/1]">
          <Image src="/photos/baby-hat.jpg" alt="A smiling baby in a pink knitted hat" fill priority sizes="(min-width: 768px) 672px, 100vw" className="object-cover object-[62%_35%]" />
        </div>
        <p className="text-[12.5px] font-semibold tracking-[0.06em] text-muted uppercase">For the people you love</p>
        <h1 className="mt-2 text-[32.5px] leading-[1.05] font-bold md:text-[42.5px]">Check on someone you love</h1>
        <p className="mt-3 text-[15.5px] text-muted">Mom, Dad, your partner or your child. Answer together or for them. Start now, no account needed.</p>
        <ul className="mt-5 grid gap-2 text-[14px] sm:grid-cols-3">
          {[
            ["/photos/open-arms.jpg", "50% 20%", "A smiling young man holding his arms out", "Grown-ups", "Heart, blood pressure, sugar and more"],
            ["/photos/papa-hat.jpg", "50% 15%", "An older man in a hat, smiling", "Parents 60+", "Strength, falls, medicines, eyes and ears"],
            ["/photos/baby-sleeping.jpg", "35% 50%", "A newborn baby sleeping, wrapped in a blanket", "Children", "Growth, vaccines, milestones, habits"],
          ].map(([src, pos, alt, t, d]) => (
            <li key={t} className="flex items-center gap-3 overflow-hidden rounded-[20px] border border-white bg-surface/80 p-2.5 shadow-[var(--shadow-sm)] sm:flex-col sm:items-stretch sm:p-0">
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius-md)] sm:aspect-[4/3] sm:h-auto sm:w-full sm:rounded-none">
                <Image src={src} alt={alt} fill sizes="(min-width: 640px) 220px, 64px" className="object-cover" style={{ objectPosition: pos }} />
              </span>
              <span className="min-w-0 sm:px-3.5 sm:pb-3.5"><span className="block font-semibold">{t}</span><span className="block text-sm text-muted">{d}</span></span>
            </li>
          ))}
        </ul>
        <section className="mt-6 rounded-[28px] border border-white bg-surface/80 p-5 shadow-[var(--shadow-sm)] md:p-6">
          <h2 className="mb-5 text-2xl font-semibold">Who are you checking on?</h2>
          <MemberForm onDraft={(d) => { setMember(d); setKind(null); setData(null); setMore([]); go(toolsFor(d).length > 1 ? "answer" : "tool"); }} />
        </section>
        <p className="mt-6 text-center text-sm text-muted">Checking on yourself? <Link href="/check" className="font-semibold text-primary hover:underline">Take your own check</Link></p>
      </>
    );
  }

  if (kid && step === "answer") {
    return (
      <>
        {back("who", `Change ${n}'s details`)}
        <h1 className="mb-1 text-[28.5px] leading-[1.1] font-bold">{n}&apos;s check</h1>
        <p className="mb-5 text-[14px] text-muted">{n} is {ageText(member.dob)}. Go through each section in turn. You pay once, at the end.</p>
        <ChildSteps member={m} kinds={toolsFor(member)} months={ageInMonths(member.dob)} today={today} finishLabel="See results"
          onFinish={async (entries) => { const [first, ...rest] = entries; setKind(first.kind); setMode(first.mode); setData(first.data); setMore(rest); go("save"); return null; }} />
      </>
    );
  }

  if (step === "tool" || !kind) {
    const tools = toolsFor(member);
    return (
      <>
        {back("who", `Change ${n}'s details`)}
        <h1 className="text-[28.5px] leading-[1.1] font-bold">What would you like to check for {n}?</h1>
        <p className="mt-2 text-[14px] text-muted">{n} is {ageText(member.dob)}. These checks fit that age. Pick one to start: once saved, you can do the others any time this month.</p>
        <div className="mt-5 grid gap-3">
          {tools.map((k) => (
            <button key={k} type="button" onClick={() => { setKind(k); go(k === "adult" ? "mode" : "answer"); }}
              className="flex items-center gap-4 rounded-[22px] border border-line bg-surface p-4 text-left transition hover:border-line-strong hover:shadow-[var(--shadow-sm)] active:scale-[.99]">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink"><Icon name={TOOLS[k].icon} size={22} strokeWidth={2} /></span>
              <span className="min-w-0 flex-1"><span className="block text-[15.5px] font-semibold">{TOOLS[k].title}</span><span className="block text-sm text-muted">{TOOLS[k].blurb} · about {TOOLS[k].minutes} min</span></span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-white"><Icon name="arrowRight" size={16} strokeWidth={2.4} /></span>
            </button>
          ))}
        </div>
      </>
    );
  }

  if (step === "mode") {
    return (
      <>
        {back("tool")}
        <h1 className="text-[28.5px] leading-[1.1] font-bold">Who is answering?</h1>
        <div className="mt-5 grid gap-3">
          {([["together", `${n} and me, together`, `Sit with ${n} and go through it on this phone. ${n} answers the questions about feelings too.`], ["proxy", `Me, for ${n}`, `You answer what you know. Questions about feelings are left out, since only ${n} can answer those.`]] as const).map(([md, t, d]) => (
            <button key={md} type="button" onClick={() => { setMode(md); go("answer"); }} className="flex items-center gap-4 rounded-[22px] border border-line bg-surface p-4 text-left transition hover:border-line-strong hover:shadow-[var(--shadow-sm)] active:scale-[.99]">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink"><Icon name={md === "together" ? "family" : "user"} size={22} strokeWidth={2} /></span>
              <span className="min-w-0 flex-1"><span className="block text-[15.5px] font-semibold">{t}</span><span className="mt-0.5 block text-[14px] leading-snug text-muted">{d}</span></span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-white"><Icon name="arrowRight" size={16} strokeWidth={2.4} /></span>
            </button>
          ))}
        </div>
      </>
    );
  }

  if (step === "answer") {
    const months = ageInMonths(member.dob);
    const label = "See results";
    return (
      <>
        {back(kind === "adult" ? "mode" : "tool")}
        <p className="text-[12.5px] font-semibold tracking-[0.06em] text-muted uppercase">{n}</p>
        <h1 className="mt-1 mb-5 text-[28.5px] leading-[1.1] font-bold">{TOOLS[kind].title}</h1>
        {kind === "adult" && <AdultRunner member={member} mode={mode} submitLabel={label} submit={async (a: Answers) => { await answered(a, mode); return {}; }} />}
        {kind === "elder" && <ElderForm member={m} submit={answered} saveLabel={label} />}
        {kind === "growth" && <GrowthForm member={m} today={today} submit={answered} saveLabel={label} />}
        {kind === "vaccines" && <VaccineForm member={m} today={today} given={[]} submit={answered} saveLabel={label} />}
        {kind === "milestones" && <MilestoneForm member={m} months={months} submit={answered} saveLabel={label} />}
        {kind === "psc" && <PscForm member={m} submit={answered} saveLabel={label} />}
        {kind === "habits" && <HabitsForm member={m} months={months} submit={answered} saveLabel={label} />}
      </>
    );
  }

  // step === "save": a locked preview, then email and pay.
  const adult = kind === "adult" ? scoreAdult(data, member, mode) : null;
  type Item = { title: string; status: "good" | "check" | "act" };
  const items: Item[] = [{ kind, mode, data }, ...more].flatMap((e): Item[] => {
    if (e.kind === "adult") return scoreAdult(e.data, member, e.mode)?.savedResults.cards.map((x) => ({ title: x.topic, status: x.status })) ?? [];
    const r = computeEntry(e.kind, e.data, { ...member, id: "draft" }, e.mode);
    if (e.kind === "elder" && r?.result) return (r.result.parts as Item[]).map((p) => ({ title: p.title, status: p.status }));
    return r?.status ? [{ title: TOOLS[e.kind].title, status: r.status }] : [];
  });
  // Feelings results are never saved, so they're shown here, free, to the person who answered them.
  const feelings = adult ? adult.results.cards.filter((x) => x.id === "wellbeing" || x.id === "mood" || x.id === "anxiety") : [];
  return (
    <>
      {back("answer", "Change answers")}
      <section className="rounded-[28px] border border-white bg-primary-soft px-6 pt-6 pb-7 text-center">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-[12.5px] font-semibold whitespace-nowrap text-white"><Icon name="check" size={14} strokeWidth={3} /> Hard part done</p>
        <h1 className="mt-4 text-[26.5px] leading-tight font-bold">{n}&apos;s results are ready</h1>
        <p className="mt-2 text-[14px] text-muted">Save them to see everything, with what to do next.</p>
      </section>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        {items.map((x) => (
          <div key={x.title} className="relative rounded-[20px] border border-line bg-surface p-3.5">
            <p className="pr-5 text-[12.5px] font-medium text-muted">{x.title}</p>
            <p className="mt-1 h-5 w-20 rounded-md bg-gradient-to-r from-line via-surface-2 to-line blur-[3px]" aria-label="Locked" />
            <p className="mt-2"><StatusLabel status={x.status} /></p>
            <span className="absolute top-3 right-3 text-subtle" aria-hidden="true"><Icon name="lock" size={16} strokeWidth={2.2} /></span>
            <span className="sr-only">{STATUS_WORD[x.status]}</span>
          </div>
        ))}
      </div>
      {feelings.length > 0 && (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">How {n} has been feeling</h2>
          <p className="mb-3 text-sm text-muted">Shown only now, on this phone. Feelings answers are never saved.</p>
          <div className="grid gap-3">{feelings.map((x) => <ResultCard key={x.id} card={x} />)}</div>
        </section>
      )}
      <section className="mt-6 rounded-[28px] border border-white bg-surface/80 p-5 shadow-[var(--shadow-sm)]">
        <h2 className="text-xl font-semibold">Save {n}&apos;s results</h2>
        <p className="mt-1 text-[14px] text-muted">{price ? <>{ngn(price)} covers {n} for a month: these results in full, plus every other check that fits {n}&apos;s age, as often as you like. Nothing renews automatically.</> : <>Free. See these results in full, and run every other check that fits {n}&apos;s age, as often as you like.</>}</p>
        <div className="mt-4 flex flex-col gap-3">
          {signedInEmail ? (
            <p className="text-[14px]">Saving to your account: <b className="break-all">{signedInEmail}</b></p>
          ) : (
            <label className="text-sm font-semibold">Your email<input type="email" autoComplete="email" inputMode="email" className={`${inputCls} mt-1`} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              <span className="mt-1 block text-xs font-normal text-subtle">We make your account with this email, so you can log in and see {n}&apos;s results any time.</span>
            </label>
          )}
          <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-snug">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>I agree to the <Link href="/terms" className="underline" target="_blank">terms</Link> and <Link href="/privacy" className="underline" target="_blank">privacy notice</Link>, and to {n}&apos;s answers being kept in my account.</span>
          </label>
          {error && <Notice tone="warn">{error}</Notice>}
          <Button disabled={!agree || (!signedInEmail && !/^\S+@\S+\.\S{2,}$/.test(email))} onClick={pay} iconRight="arrowRight">{price ? `Save for ${ngn(price)}` : `Save ${n}'s results`}</Button>
          {price > 0 && <p className="flex items-center justify-center gap-1.5 text-xs text-subtle"><Icon name="shield" size={14} strokeWidth={2} /> Paid securely with Paystack</p>}
        </div>
      </section>
    </>
  );
}
