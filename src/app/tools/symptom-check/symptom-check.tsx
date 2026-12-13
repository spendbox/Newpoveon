"use client";
import { useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Button, ButtonLink } from "@/components/buttons";
import { Card, Chips, Choices, Hint, Progress, StepTitle } from "@/components/tools/ui";
import { usePerson } from "@/lib/tools/person-context";
import { ageNow, callName } from "@/lib/tools/people";
import { toolBySlug } from "@/lib/tools/registry";
import { whatsappShareLink } from "@/lib/whatsapp";
import Link from "next/link";
import {
  AGE_BANDS, CONDITIONS, LEVEL_TEXT, SCREEN, SYMPTOMS, bandFromAge, findSymptoms, liveAnswers, questionsFor, screenResult, summaryText, triage,
  type AgeBand, type Answers, type Condition, type Ctx, type Level, type Result, type Symptom,
} from "@/lib/tools/symptoms";

type Stage = "screen" | "pick" | "about" | "ask" | "result";

const TONE: Record<Level, { card: string; ink: string; icon: IconName }> = {
  emergency: { card: "!bg-act-bg", ink: "text-act-text", icon: "alert" },
  today: { card: "!bg-[#FFF0E2]", ink: "text-[#A14700]", icon: "warning" },
  soon: { card: "!bg-sun-soft", ink: "text-check-text", icon: "clock" },
  home: { card: "!bg-good-bg", ink: "text-good-text", icon: "check" },
};

export function SymptomCheck() {
  const ctx = usePerson();
  // A fresh start for every person.
  return <Flow key={ctx?.person.id ?? "me"} />;
}

function Flow() {
  const ctx = usePerson();
  const person = ctx?.person;
  const self = !person || person.id === "me";
  const name = person ? callName(person) : "you";
  const f = person?.facts ?? {};

  const [stage, setStage] = useState<Stage>("screen");
  const [flags, setFlags] = useState<string[]>([]);
  const [sym, setSym] = useState<Symptom | null>(null);
  const [text, setText] = useState("");
  const [answers, setAnswers] = useState<Answers>({});
  const [multi, setMulti] = useState<string[]>([]);

  // About this person: pre-filled from what Poveon already knows.
  const [band, setBand] = useState<AgeBand | null>(() => bandFromAge(ageNow(f)));
  const [sex, setSex] = useState<"female" | "male" | null>(f.sex ?? null);
  const [pregnant, setPregnant] = useState<boolean | null>(null);
  const [conds, setConds] = useState<Condition[]>(() => [
    ...(f.genotype === "SS" || f.genotype === "SC" ? ["sickle" as const] : []),
    ...(f.diabetes ? ["diabetes" as const] : []),
    ...(f.sbp && f.sbp >= 140 ? ["bp" as const] : []),
  ]);

  const asksPregnancy = sex === "female" && (band === "youth" || band === "adult");
  const aboutOk = !!band && !!sex && (!asksPregnancy || pregnant !== null);
  const c: Ctx | null = band ? { band, sex, pregnant: asksPregnancy && pregnant === true, conds } : null;

  const restart = () => { setStage("screen"); setFlags([]); setSym(null); setAnswers({}); setText(""); setMulti([]); window.scrollTo({ top: 0 }); };

  /* ---- 1. The emergency screen ---- */
  if (stage === "screen") {
    const hit = screenResult(flags);
    return (
      <div className="flex flex-col gap-5">
        <StepTitle step="First, a safety check" title={self ? "Right now, is any of this happening?" : `Right now, is any of this happening to ${name}?`} sub="Tap everything that applies. If none, tap Continue." />
        <Chips label="Emergency signs" values={flags} onToggle={(v) => setFlags((x) => (x.includes(v) ? x.filter((i) => i !== v) : [...x, v]))} options={SCREEN.map((s) => ({ value: s.id, label: s.label }))} />
        {hit
          ? <Button variant="primary" iconRight="arrowRight" onClick={() => setStage("result")}>See what to do now</Button>
          : <Button iconRight="arrowRight" onClick={() => setStage("pick")}>Continue, none of these</Button>}
        <p className="text-center text-[13px] leading-5 text-subtle">Everything here runs on fixed safety rules written by hand. There is no AI, and nothing you tap is sent anywhere.</p>
      </div>
    );
  }

  /* ---- Result ---- */
  const early = stage === "ask" && sym && c ? triage(sym, answers, c) : null;
  if (stage === "result" || (early && early.level === "emergency")) {
    const r: Result | null = stage === "result" && !sym ? screenResult(flags) : sym && c ? triage(sym, answers, c) : screenResult(flags);
    if (r) return <ResultView r={r} sym={sym} c={c} answers={answers} who={name} self={self} onAgain={restart} />;
  }

  /* ---- 2. Pick the main symptom ---- */
  if (stage === "pick") {
    const found = findSymptoms(text);
    const pick = (s: Symptom) => { setSym(s); setAnswers({}); setMulti([]); setStage(aboutOk ? "ask" : "about"); window.scrollTo({ top: 0 }); };
    return (
      <div className="flex flex-col gap-5">
        <StepTitle step="Step 1" title={self ? "What is bothering you most?" : `What is bothering ${name} most?`} sub="Tap one, or type it in your own words." />
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. belle pain, body hot, my head" aria-label="Describe the main problem"
          className="min-h-[52px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-4 text-[16px] outline-none focus:border-primary" />
        {text.trim().length >= 2 && (
          found.length
            ? <div className="flex flex-col gap-2"><p className="text-[13px] font-semibold text-muted">Did you mean:</p>{found.slice(0, 3).map((s) => <SymptomButton key={s.id} s={s} onPick={pick} />)}</div>
            : <p className="rounded-[var(--radius-lg)] bg-surface-2 p-4 text-[14px] text-muted">We couldn&apos;t match that. Pick the closest one below, or talk to our team.</p>
        )}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{SYMPTOMS.map((s) => <SymptomButton key={s.id} s={s} onPick={pick} />)}</div>
        <Link href="/doctor" className="flex min-h-[48px] items-center justify-center text-[15px] font-semibold text-primary underline">Something else? Talk to our team</Link>
      </div>
    );
  }

  /* ---- 3. A little about the person ---- */
  if (stage === "about") {
    return (
      <div className="flex flex-col gap-5">
        <StepTitle step="Step 2" title={self ? "A little about you" : `A little about ${name}`} sub="This changes the advice. Age and conditions matter a lot." />
        <div>
          <p className="mb-2 text-[15px] font-semibold">Age group</p>
          <Choices label="Age group" cols={2} value={band} onChange={setBand} options={AGE_BANDS} />
        </div>
        <div>
          <p className="mb-2 text-[15px] font-semibold">Sex</p>
          <Choices label="Sex" cols={2} value={sex} onChange={(v) => { setSex(v); if (v === "male") setPregnant(null); }} options={[{ value: "female", label: "Female", icon: "female" }, { value: "male", label: "Male", icon: "male" }]} />
        </div>
        {asksPregnancy && (
          <div>
            <p className="mb-2 text-[15px] font-semibold">{self ? "Could you be pregnant?" : `Could ${name} be pregnant?`}</p>
            <Choices label="Could be pregnant" cols={2} value={pregnant === null ? null : pregnant ? "y" : "n"} onChange={(v) => setPregnant(v === "y")} options={[{ value: "n", label: "No" }, { value: "y", label: "Yes, or not sure" }]} />
          </div>
        )}
        <div>
          <p className="mb-2 text-[15px] font-semibold">Any of these?</p>
          <Chips label="Long-term conditions" values={conds} onToggle={(v) => setConds((x) => (x.includes(v as Condition) ? x.filter((i) => i !== v) : [...x, v as Condition]))} options={CONDITIONS} />
          {conds.length > 0 && (f.genotype || f.diabetes || f.sbp) && <p className="mt-2 text-[13px] text-subtle">Some are filled in from what you saved. Tap to change.</p>}
        </div>
        <Button disabled={!aboutOk} iconRight="arrowRight" onClick={() => { setStage("ask"); window.scrollTo({ top: 0 }); }}>Start the questions</Button>
        <button type="button" onClick={() => setStage("pick")} className="flex min-h-[44px] items-center justify-center text-[15px] font-semibold text-muted">Back</button>
      </div>
    );
  }

  /* ---- 4. The questions ---- */
  if (!sym || !c) { return <Button onClick={restart}>Start again</Button>; }
  const live = liveAnswers(sym, answers, c);
  const qs = questionsFor(sym, live, c);
  const idx = qs.findIndex((q) => live[q.id] === undefined);
  if (idx === -1) {
    // All answered: show the result.
    return <ResultView r={triage(sym, answers, c)} sym={sym} c={c} answers={answers} who={name} self={self} onAgain={restart} />;
  }
  const q = qs[idx];
  const answer = (v: string) => { setAnswers({ ...live, [q.id]: v }); setMulti([]); window.scrollTo({ top: 0 }); };
  const back = () => {
    if (idx === 0) { setStage("about"); return; }
    const prev = qs[idx - 1];
    const { [prev.id]: _gone, ...rest } = live; void _gone;
    setAnswers(rest); setMulti([]);
  };
  return (
    <div className="flex flex-col gap-5">
      <div>
        <Progress value={idx / qs.length} label={`${sym.label}: question ${idx + 1} of about ${qs.length}`} />
      </div>
      <StepTitle title={q.text} sub={q.sub ?? (!self && idx === 0 ? `Answer for ${name}.` : undefined)} />
      {q.multi ? (
        <>
          <Chips label={q.text} values={multi} onToggle={(v) => setMulti((x) => (x.includes(v) ? x.filter((i) => i !== v) : [...x, v]))} options={q.options.map((o) => ({ value: o.v, label: o.label }))} />
          <Button iconRight="arrowRight" onClick={() => answer(multi.length ? multi.join(",") : "none")}>{multi.length ? "Next" : "None of these"}</Button>
        </>
      ) : (
        <Choices label={q.text} cols={q.options.length === 2 ? 2 : 1} value={null} onChange={answer} options={q.options.map((o) => ({ value: o.v, label: o.label }))} />
      )}
      <button type="button" onClick={back} className="flex min-h-[44px] items-center justify-center gap-1.5 text-[15px] font-semibold text-muted"><Icon name="arrowLeft" size={16} strokeWidth={2.4} />Back</button>
    </div>
  );
}

function SymptomButton({ s, onPick }: { s: Symptom; onPick: (s: Symptom) => void }) {
  return (
    <button type="button" onClick={() => onPick(s)} className="flex min-h-[56px] items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-surface px-4 py-3 text-left transition active:scale-[.98] hover:border-line-strong">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink"><Icon name={s.icon} size={18} strokeWidth={2} /></span>
      <span className="min-w-0 flex-1 text-[16px] leading-snug font-semibold">{s.label}</span>
      <Icon name="arrowRight" size={16} strokeWidth={2.4} className="shrink-0 text-subtle" />
    </button>
  );
}

function ResultView({ r, sym, c, answers, who, self, onAgain }: { r: Result; sym: Symptom | null; c: Ctx | null; answers: Answers; who: string; self: boolean; onAgain: () => void }) {
  const t = TONE[r.level];
  const [copied, setCopied] = useState(false);
  const summary = sym && c ? summaryText(sym, answers, c, r, self ? "me" : who) : null;
  const copy = async () => { if (!summary) return; try { await navigator.clipboard.writeText(summary); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ } };
  return (
    <div className="flex flex-col gap-5">
      <Card className={t.card}>
        <p className={`inline-flex items-center gap-1.5 text-[14px] font-bold ${t.ink}`}><Icon name={t.icon} size={16} strokeWidth={2.6} />{sym ? sym.label : "Emergency signs"}</p>
        <h2 className="mt-2 text-[26px] leading-tight font-bold">{LEVEL_TEXT[r.level].title}</h2>
        <p className="mt-2 text-[15px] leading-6 text-muted">{LEVEL_TEXT[r.level].sub}</p>
        {r.level === "emergency" && <a href="tel:112" className="mt-4 flex min-h-[54px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-ink text-[17px] font-semibold text-white"><Icon name="phone" size={20} strokeWidth={2.2} />Call 112</a>}
      </Card>

      {r.reasons.length > 0 && (
        <Card>
          <h3 className="text-[17px] font-bold">Why we say this</h3>
          <ul className="mt-3 flex flex-col gap-2.5">{r.reasons.map((x) => <li key={x} className="flex gap-2.5 text-[15px] leading-snug"><Icon name="info" size={18} strokeWidth={2.2} className="mt-0.5 shrink-0 text-primary" />{x}</li>)}</ul>
        </Card>
      )}

      <Card>
        <h3 className="text-[17px] font-bold">What to do now</h3>
        <ul className="mt-3 flex flex-col gap-2.5">{r.now.map((x) => <li key={x} className="flex gap-2.5 text-[15px] leading-snug"><Icon name="check" size={18} strokeWidth={2.4} className="mt-0.5 shrink-0 text-good-text" />{x}</li>)}</ul>
      </Card>

      {r.causes.length > 0 && (
        <Card>
          <h3 className="text-[17px] font-bold">Common causes to think about</h3>
          <p className="mt-1 text-[13px] text-subtle">These are possibilities, not a diagnosis. Only a doctor can tell which one it is.</p>
          <ul className="mt-3 flex flex-col gap-3">{r.causes.map((x) => <li key={x.name}><p className="text-[15px] font-semibold">{x.name}</p><p className="text-[14px] leading-6 text-muted">{x.plain}</p></li>)}</ul>
        </Card>
      )}

      {r.watch.length > 0 && (
        <Card tone="soft">
          <h3 className="text-[17px] font-bold">Get help sooner if</h3>
          <ul className="mt-3 flex flex-col gap-2">{r.watch.map((x) => <li key={x} className="flex gap-2.5 text-[15px] leading-snug"><Icon name="warning" size={18} strokeWidth={2.2} className="mt-0.5 shrink-0 text-[#A14700]" />{x}</li>)}</ul>
        </Card>
      )}

      <Card>
        <h3 className="text-[17px] font-bold">Tell the doctor</h3>
        <ul className="mt-3 flex flex-col gap-2">{r.tell.map((x) => <li key={x} className="flex gap-2.5 text-[15px] leading-snug"><Icon name="clipboard" size={18} strokeWidth={2} className="mt-0.5 shrink-0 text-primary" />{x}</li>)}</ul>
        {summary && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={copy} className="flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-md)] border border-line-strong bg-surface text-[15px] font-semibold"><Icon name={copied ? "check" : "clipboard"} size={18} strokeWidth={2} />{copied ? "Copied" : "Copy summary"}</button>
            <a href={whatsappShareLink(summary)} target="_blank" rel="noreferrer" className="flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-md)] border border-line-strong bg-surface text-[15px] font-semibold"><Icon name="whatsapp" size={18} strokeWidth={2} />Send</a>
          </div>
        )}
      </Card>

      <ButtonLink href="/doctor" variant={r.level === "home" ? "secondary" : "primary"} iconRight="arrowRight">{r.level === "home" ? "Ask a doctor anyway" : self ? "Talk to a doctor now" : `Get help for ${who}`}</ButtonLink>

      {r.tools.length > 0 && (
        <div>
          <h3 className="text-[13px] font-semibold tracking-[0.06em] text-muted uppercase">Poveon tools that can help</h3>
          <ul className="mt-3 flex flex-col gap-2">
            {r.tools.map((slug) => { const tl = toolBySlug(slug); return tl ? (
              <li key={slug}><Link href={`/tools/${slug}`} className="flex min-h-[56px] items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-3"><span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{tl.name}</span><span className="block truncate text-[13px] text-muted">{tl.tagline}</span></span><Icon name="arrowRight" size={16} strokeWidth={2.4} className="shrink-0 text-primary" /></Link></li>
            ) : null; })}
          </ul>
        </div>
      )}

      <Hint icon="shield" title="This is a guide, not a diagnosis">It follows fixed safety rules and can&apos;t examine {self ? "you" : who}. If you are worried, or it feels different from what is described here, trust that and see a doctor.</Hint>
      <button type="button" onClick={onAgain} className="flex min-h-[48px] items-center justify-center gap-2 text-[15px] font-semibold text-muted"><Icon name="refresh" size={16} strokeWidth={2.4} />Check something else</button>
    </div>
  );
}
