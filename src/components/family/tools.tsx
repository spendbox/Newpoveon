"use client";
import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "@/lib/router";
import { Button, Notice, inputCls } from "@/components/ui";
import { habitsFor, sleepRange } from "@/lib/family/habits";
import { AREA_LABEL, checkpointFor, CHECKPOINTS, type MilestoneAnswer } from "@/lib/family/milestones";
import type { EntryKind, EntryMode, Member } from "@/lib/family/members";
import { PSC_ITEMS, PSC_OPTIONS } from "@/lib/family/psc17";
import { vaccineStatus } from "@/lib/family/vaccines";
import type { Answers } from "@/lib/questions";
import type { Results } from "@/lib/scoring/results";
import { AdultRunner } from "./adult-runner";
import { Icon } from "@/components/icons";
import { ChatSection } from "@/components/chat/chat-section";
import { useVoice } from "@/components/chat/voice";
import { elderFromAnswers, elderPrefill, elderQuestions } from "@/lib/family/elder-chat";
import { Paywall, type Wall } from "./pay-box";

/** Instead of saving to the account: hand the answers back (used before someone has an account). Returns an error, or null. */
export type Submit = (data: unknown, mode: EntryMode) => Promise<string | null>;

/** Save an entry, then show it on the tool page. */
function useSave(member: Member, kind: EntryKind, submit?: Submit) {
  const router = useRouter();
  const memberId = member.id;
  const [error, setError] = useState<string | null>(null);
  const [wall, setWall] = useState<(Wall & { name: string; memberId: string; back: () => void }) | null>(null);
  async function save(data: unknown, mode: EntryMode = "proxy") {
    setError(null);
    if (submit) {
      const e = await submit(data, mode);
      setError(e);
      return !e;
    }
    const r = await fetch("/api/family/entry", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ memberId, kind, mode, data }) }).catch(() => null);
    if (r?.ok) {
      router.push(`/account/family/${memberId}/${kind}?saved=1`);
      router.refresh();
      return true;
    }
    const j = await r?.json().catch(() => null);
    if (r?.status === 402 && j?.paywall) {
      setWall({ price: j.price, renew: !!j.renew, entries: [{ kind, mode, data }], name: member.name, memberId, back: () => setWall(null) });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return false;
    }
    setError(j?.error ?? "Couldn't save. Please check your connection and try again.");
    return false;
  }
  return { save, error, wall };
}

function Q({ title, help, children }: { title: string; help?: string; children: ReactNode }) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-line bg-surface p-4">
      <h3 className="text-[15px] leading-snug font-semibold">{title}</h3>
      {help && <p className="mt-0.5 text-sm text-muted">{help}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Seg<T extends string | number>({ options, value, onChange, label }: { options: readonly { value: T; label: string }[]; value: T | undefined; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={`min-h-[44px] rounded-full border px-4 text-[14px] font-medium whitespace-nowrap ${value === o.value ? "border-primary bg-primary-soft shadow-[0_0_0_1px_var(--color-primary)]" : "border-line-strong bg-surface hover:bg-surface-2"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

const YES_NO = [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] as const;
type YN = "yes" | "no";

type WallState = ReturnType<typeof useSave>["wall"];

function Footer({ error, disabled, onSave, label = "Save", wall }: { error: string | null; disabled: boolean; onSave: () => Promise<unknown>; label?: string; wall?: WallState }) {
  if (wall) return <div className="fixed inset-0 z-50 overflow-y-auto bg-[#161B22]/60 p-4 backdrop-blur-sm"><div className="mx-auto mt-[8vh] max-w-lg"><Paywall memberId={wall.memberId} name={wall.name} wall={wall} onBack={wall.back} /></div></div>;
  return (
    <div className="flex flex-col gap-3">
      {error && <Notice tone="warn">{error}</Notice>}
      <Button disabled={disabled} onClick={onSave} iconRight="check">{label}</Button>
    </div>
  );
}

/* ---------------------------------------------------------------- Elder */

/** What the health check already asked, so this part doesn't ask it again. */
export type ElderKnown = { mode?: EntryMode; weight?: number; illnesses?: string[] };

const ASK = "flex min-h-[56px] items-center justify-center rounded-[var(--radius-md)] border border-line-strong px-4 py-3 text-center text-[15px] leading-snug font-semibold hover:bg-ground";

export function ElderForm({ member, submit, saveLabel, known = {} }: { member: Member; submit?: Submit; saveLabel?: string; known?: ElderKnown }) {
  const { save, error, wall } = useSave(member, "elder", submit);
  const voice = useVoice();
  const [mode, setMode] = useState<EntryMode | null>(known.mode ?? null);
  const [answers, setAnswers] = useState<Answers>(() => elderPrefill(known));
  const [phase, setPhase] = useState<"ask" | "chat" | "save">("ask");
  const n = member.name;
  const questions = useMemo(() => (mode ? elderQuestions(mode, n, known) : []), [mode, n, known]);
  // Answers that no longer fit the questions (after a change of who is answering) are simply ignored by the chat.
  const ready = questions.length > 0 && questions.every((q) => answers[q.id] !== undefined && !(Array.isArray(answers[q.id]) && (answers[q.id] as unknown[]).length === 0));

  if (phase === "ask") {
    const start = (m: EntryMode, audio: boolean | null) => {
      if (audio !== null) voice.choose(audio);
      setMode(m);
      setPhase("chat");
    };
    return (
      <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-5">
        <h2 className="text-xl font-semibold">A few questions with Pove</h2>
        <p className="mt-1 text-[14px] text-muted">About strength, balance, medicines, eyes and ears. It takes about 5 minutes. Who is answering?</p>
        <div className="mt-4 flex flex-col gap-2">
          {known.mode !== "proxy" && <>
            <button type="button" onClick={() => start("together", true)} className="flex min-h-[56px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-4 py-3 text-center text-[15px] leading-snug font-semibold text-white hover:bg-primary-hover"><Icon name="sound" size={18} strokeWidth={2.2} />{n} and me, together, with Pove reading aloud</button>
            <button type="button" onClick={() => start("together", false)} className={ASK}>{n} and me, together, no voice</button>
          </>}
          {known.mode !== "together" && <button type="button" onClick={() => start("proxy", null)} className={ASK}>Me, for {n}</button>}
        </div>
        <p className="mt-3 text-[12.5px] text-subtle">With the voice, Pove speaks to {n} directly and reads each question. A screening only, not a diagnosis.</p>
      </section>
    );
  }
  if (phase === "save") {
    return (
      <div className="flex flex-col gap-4 pb-10">
        <Notice tone="good">All answered. Check them in the chat, or save to see the results.</Notice>
        <Button variant="secondary" onClick={() => setPhase("chat")} icon="arrowLeft">Back to the chat</Button>
        <Footer error={error} wall={wall} disabled={!ready} label={saveLabel ?? "Save and see results"} onSave={() => save(elderFromAnswers(answers), mode ?? "proxy")} />
      </div>
    );
  }
  return (
    <div className="pb-6">
      <ChatSection key={mode} questions={questions} answers={answers} onAnswer={(id, v) => setAnswers((a) => ({ ...a, [id]: v }))}
        title="Strength and steadiness" name={mode === "together" ? n : undefined} other={mode === "proxy" ? n : undefined} voiceOn={mode === "together"}
        onDone={() => setPhase("save")} onLater={() => setPhase("ask")} doneLabel="Finish"
        left={<button type="button" onClick={() => setPhase("ask")} aria-label="Back" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5"><Icon name="arrowLeft" size={20} strokeWidth={2} /></button>} />
    </div>
  );
}

/* ---------------------------------------------------------------- Growth */

export function GrowthForm({ member, today, submit, saveLabel }: { member: Member; today: string; submit?: Submit; saveLabel?: string }) {
  const { save, error, wall } = useSave(member, "growth", submit);
  const [date, setDate] = useState(today);
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const under2 = (Date.parse(date) - Date.parse(member.dob)) / 86_400_000 < 730;
  const w = Number(weight), h = Number(height);
  const okW = weight === "" || (w >= 1 && w <= 150);
  const okH = height === "" || (h >= 40 && h <= 210);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm font-semibold">Date measured<input type="date" max={today} min={member.dob} className={`${inputCls} mt-1`} value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="text-sm font-semibold">Weight (kg)<input inputMode="decimal" className={`${inputCls} mt-1 tabular`} value={weight} onChange={(e) => setWeight(e.target.value.replace(/[^\d.]/g, ""))} placeholder="e.g. 9.6" /></label>
        <label className="text-sm font-semibold">{under2 ? "Length" : "Height"} (cm)<input inputMode="decimal" className={`${inputCls} mt-1 tabular`} value={height} onChange={(e) => setHeight(e.target.value.replace(/[^\d.]/g, ""))} placeholder={under2 ? "e.g. 75" : "e.g. 110"} /></label>
      </div>
      <p className="text-xs text-subtle">{under2 ? "Under 2 years, measure length lying down." : "Measure standing, without shoes."} The clinic card&apos;s numbers work well.</p>
      {(!okW || !okH) && <Notice tone="warn">Please check the numbers: weight 1 to 150 kg, height 40 to 210 cm.</Notice>}
      <Footer error={error} wall={wall} disabled={!date || (!weight && !height) || !okW || !okH} label={saveLabel ?? "Add to chart"} onSave={() => save({ date, weight: weight || undefined, height: height || undefined })} />
    </div>
  );
}

/* ---------------------------------------------------------------- Vaccines */

export function VaccineForm({ member, given, today, submit, saveLabel }: { member: Member; given: string[]; today: string; submit?: Submit; saveLabel?: string }) {
  const { save, error, wall } = useSave(member, "vaccines", submit);
  const [have, setHave] = useState<string[]>(given);
  const rows = vaccineStatus(member.dob, member.sex, have, today);
  const STATE = { done: ["Done", "bg-good-bg text-good-text"], due: ["Due now", "bg-check-bg text-check-text"], overdue: ["Catch up", "bg-act-bg text-act-text"], later: ["Later", "bg-surface-2 text-muted"] } as const;
  const fmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" });
  return (
    <div className="flex flex-col gap-3 pb-10">
      <p className="text-[14px] text-muted">Tick each vaccine on {member.name}&apos;s card. The card is the final word: some states add or move vaccines.</p>
      {rows.map(({ visit, state, dueDate }) => (
        <section key={visit.id} className="rounded-[var(--radius-lg)] border border-line bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[15px] font-semibold">{visit.label} <span className="text-sm font-normal text-muted">· {fmt.format(new Date(dueDate))}</span></h3>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${STATE[state][1]}`}>{STATE[state][0]}</span>
          </div>
          <div className="mt-3 flex flex-col gap-1">
            {visit.doses.map((d) => (
              <label key={d.id} className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-[var(--radius-sm)] px-1 hover:bg-surface-2">
                <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--color-primary)]" checked={have.includes(d.id)} onChange={(e) => setHave(e.target.checked ? [...have, d.id] : have.filter((x) => x !== d.id))} />
                <span className="text-[14px]"><span className="font-semibold">{d.name}</span> <span className="text-muted">· {d.what}</span></span>
              </label>
            ))}
          </div>
        </section>
      ))}
      <Footer error={error} wall={wall} disabled={false} label={saveLabel ?? "Save vaccine card"} onSave={() => save({ given: have })} />
    </div>
  );
}

/* ---------------------------------------------------------------- Milestones */

export function MilestoneForm({ member, months, submit, saveLabel }: { member: Member; months: number; submit?: Submit; saveLabel?: string }) {
  const { save, error, wall } = useSave(member, "milestones", submit);
  const [early, setEarly] = useState("0");
  const cp = checkpointFor(months, Number(early)) ?? CHECKPOINTS[0];
  const [answers, setAnswers] = useState<Record<string, MilestoneAnswer>>({});
  const [lost, setLost] = useState<YN>();
  const ready = cp.items.every((i) => answers[i.id]) && lost;
  const areas = [...new Set(cp.items.map((i) => i.area))];
  return (
    <div className="flex flex-col gap-4 pb-10">
      {months < 24 && (
        <Q title={`Was ${member.name} born early?`} help="Babies born 3 or more weeks early use their corrected age until 2 years.">
          <Seg label="Born early" options={[{ value: "0", label: "On time" }, { value: "3", label: "3 to 5 weeks early" }, { value: "6", label: "6 to 9 weeks early" }, { value: "10", label: "10+ weeks early" }]} value={early} onChange={(v) => { setEarly(v); setAnswers({}); }} />
        </Q>
      )}
      <Notice>Checklist for {cp.label}. Most children can do these by this age. Think about what {member.name} does now.</Notice>
      {areas.map((a) => (
        <div key={a} className="flex flex-col gap-3">
          <h2 className="mt-2 text-xl font-semibold">{AREA_LABEL[a]}</h2>
          {cp.items.filter((i) => i.area === a).map((i) => (
            <Q key={i.id} title={i.text}>
              <Seg label={i.text} options={[{ value: "yes", label: "Yes" }, { value: "unsure", label: "Not sure" }, { value: "not_yet", label: "Not yet" }]} value={answers[i.id]} onChange={(v) => setAnswers({ ...answers, [i.id]: v as MilestoneAnswer })} />
            </Q>
          ))}
        </div>
      ))}
      <Q title={`Has ${member.name} lost any skills they once had, like words they used to say?`}>
        <Seg label="Lost skills" options={YES_NO} value={lost} onChange={setLost} />
      </Q>
      <Footer error={error} wall={wall} disabled={!ready} label={saveLabel ?? "Save and see results"} onSave={() => save({ checkpoint: cp.months, answers, lostSkills: lost === "yes", weeksEarly: Number(early) })} />
    </div>
  );
}

/* ---------------------------------------------------------------- PSC-17 */

export function PscForm({ member, submit, saveLabel }: { member: Member; submit?: Submit; saveLabel?: string }) {
  const { save, error, wall } = useSave(member, "psc", submit);
  const [a, setA] = useState<Record<string, number>>({});
  return (
    <div className="flex flex-col gap-3 pb-10">
      <Notice>For each one, choose how often it describes {member.name} lately.</Notice>
      {PSC_ITEMS.map((i, k) => (
        <Q key={i.id} title={`${k + 1}. ${i.text}`}>
          <Seg label={i.text} options={PSC_OPTIONS} value={a[i.id]} onChange={(v) => setA({ ...a, [i.id]: v })} />
        </Q>
      ))}
      <Footer error={error} wall={wall} disabled={PSC_ITEMS.some((i) => a[i.id] === undefined)} label={saveLabel ?? "Save and see results"} onSave={() => save({ answers: a })} />
    </div>
  );
}

/* ---------------------------------------------------------------- Habits */

export function HabitsForm({ member, months, submit, saveLabel }: { member: Member; months: number; submit?: Submit; saveLabel?: string }) {
  const { save, error, wall } = useSave(member, "habits", submit);
  const list = habitsFor(months);
  const range = sleepRange(months);
  const [a, setA] = useState<Record<string, YN>>({});
  const [sleep, setSleep] = useState("");
  const s = Number(sleep);
  const ready = list.every((h) => a[h.id]) && (!range || (sleep !== "" && s >= 3 && s <= 20));
  return (
    <div className="flex flex-col gap-3 pb-10">
      {range && (
        <Q title={`How many hours does ${member.name} sleep in 24 hours${months < 72 ? ", naps included" : ""}?`}>
          <div className="flex max-w-[200px] items-center gap-2">
            <input inputMode="decimal" aria-label="Hours of sleep" className={`${inputCls} tabular`} value={sleep} onChange={(e) => setSleep(e.target.value.replace(/[^\d.]/g, ""))} placeholder="e.g. 10" />
            <span className="font-semibold">hours</span>
          </div>
        </Q>
      )}
      {list.map((h) => (
        <Q key={h.id} title={h.question}>
          <Seg label={h.question} options={YES_NO} value={a[h.id]} onChange={(v) => setA({ ...a, [h.id]: v })} />
        </Q>
      ))}
      <Footer error={error} wall={wall} disabled={!ready} label={saveLabel ?? "Save and see results"} onSave={() => save({ answers: a, sleep: range ? s : undefined })} />
    </div>
  );
}

/* ---------------------------------------------------------------- Adult check (owner side) */

/** Choose how to do the adult check: together, by link, or answering for them. */
export function AdultCheck({ member, paid = true }: { member: Member; paid?: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<EntryMode | null>(null);
  const [wall, setWall] = useState<Wall | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const n = member.name;
  async function makeLink() {
    setError(null);
    const r = await fetch("/api/family/invite", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ memberId: member.id }) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    if (r?.ok && j?.url) setLink(j.url);
    else setError(j?.error ?? "Couldn't make a link. Please try again.");
  }
  if (wall) return <Paywall memberId={member.id} name={n} wall={wall} />;
  if (mode && mode !== "link") {
    const submit = async (answers: Answers) => {
      const r = await fetch("/api/family/entry", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ memberId: member.id, kind: "adult", mode, data: answers }) }).catch(() => null);
      const j = await r?.json().catch(() => null);
      if (r?.status === 402 && j?.paywall) {
        setWall({ price: j.price, renew: !!j.renew, entries: [{ kind: "adult", mode, data: answers }] });
        window.scrollTo({ top: 0 });
        return {};
      }
      if (!r?.ok) return { error: j?.error ?? "Couldn't save. Please check your connection and try again." };
      return { result: j.result as Results };
    };
    return <AdultRunner member={member} mode={mode} submit={submit} submitLabel="Save and see results" done={{ label: `Back to ${n}`, onClick: () => { router.push(`/account/family/${member.id}`); router.refresh(); } }} />;
  }
  if (mode === "link") {
    const text = `Hi ${n}, I've set up a quick health check for you on Poveon. It takes about 6 minutes and shows your heart, blood pressure, sugar and more. Your answers come back to me so I can help you look after your health. ${link ?? ""}`;
    return (
      <div className="flex flex-col gap-4">
        <p className="text-[14px] text-muted">Send {n} a private link. {n} answers on their own phone, and the results are saved here. The link works once and lasts 14 days.</p>
        {!link ? <Button onClick={makeLink} icon="link">Make the link</Button> : (
          <>
            <input readOnly aria-label="Private link" className={`${inputCls} text-sm`} value={link} onFocus={(e) => e.target.select()} />
            <div className="flex flex-wrap gap-2">
              <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[#25D366] px-5 font-semibold whitespace-nowrap text-white">Send on WhatsApp</a>
              <Button variant="secondary" icon="share" onClick={() => navigator.clipboard?.writeText(link)}>Copy link</Button>
            </div>
          </>
        )}
        {error && <Notice tone="warn">{error}</Notice>}
        <button type="button" onClick={() => setMode(null)} className="min-h-[44px] self-start text-sm font-semibold text-muted hover:text-ink">Choose another way</button>
      </div>
    );
  }
  const OPTIONS: { m: EntryMode; title: string; text: string }[] = [
    { m: "together", title: `Do it with ${n}`, text: `Sit together and go through it on this phone. Best for an honest answer on feelings, which ${n} answers.` },
    { m: "link", title: `Send ${n} a link`, text: `${n} answers on their own phone. Results come back here.` },
    { m: "proxy", title: `Answer for ${n}`, text: `You answer what you know. Questions about feelings are left out, since only ${n} can answer those.` },
  ];
  // A link can't be sent until the month is paid, since the answers would have nowhere to go.
  const choices = paid ? OPTIONS : OPTIONS.filter((o) => o.m !== "link");
  return (
    <div className="grid gap-3">
      {choices.map((o) => (
        <button key={o.m} type="button" onClick={() => setMode(o.m)} className="flex flex-col gap-1 rounded-[var(--radius-lg)] border border-line bg-surface p-4 text-left hover:border-primary hover:shadow-[var(--shadow-sm)]">
          <span className="text-[15.5px] font-semibold">{o.title}</span>
          <span className="text-[14px] text-muted">{o.text}</span>
        </button>
      ))}
    </div>
  );
}
