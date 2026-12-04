import Link from "next/link";
import type { ReactNode } from "react";
import { consultsOn, HELP, perkText } from "@/lib/help";
import { EXTENDED_MIN_AGE, features, site } from "@/config/site";
import { Icon, type IconName } from "@/components/icons";
import { BodyMap } from "@/components/body-map";
import { Mannequin } from "@/components/mannequin";
import { ScoreTile, WellbeingHero } from "@/components/score-widgets";
import { TrendLine } from "@/components/trend-line";
import { ButtonLink, Notice, ResultCard } from "@/components/ui";
import { formatWhen } from "@/lib/email";
import { displayValue, type ResultCard as ResultCardData, type Results, type Status } from "@/lib/scoring/results";

export type Row = { id: string; created_at: string; heart_age: number | null; risk_percent: number | null; results: Results; answers: Record<string, unknown>; consent_text?: string | null };
export type Booking = { id: string; slot_starts_at: string | null; status: string; consult_type_name?: string | null };

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: site.timeZone });
const short = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: site.timeZone });
const card = (r: Results, id: ResultCardData["id"]) => r.cards.find((c) => c.id === id);

/** Page heading used on every dashboard page. */
export function PageHead({ eyebrow, title, sub, action }: { eyebrow?: string; title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && <p className="text-[13px] font-semibold tracking-[0.06em] text-primary uppercase">{eyebrow}</p>}
        <h1 className="mt-1 text-[30px] leading-[1.05] font-bold md:text-4xl">{title}</h1>
        {sub && <p className="mt-1 text-[15px] text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function NoChecksYet() {
  return (
    <section className="grid items-center gap-6 rounded-[var(--radius-xl)] border border-line bg-surface p-6 md:grid-cols-[1fr_200px] md:p-10">
      <div>
        <h2 className="text-3xl font-semibold">Let&apos;s get your first scores</h2>
        <p className="mt-2 text-[17px] text-muted">Take the 10-minute check. Your wellbeing, heart age, diabetes risk and more will live here, so you can watch them improve.</p>
        <ButtonLink href="/check" className="mt-6" iconRight="arrowRight">Start my check</ButtonLink>
      </div>
      <div className="mx-auto w-[180px]"><Mannequin crop="upper" className="h-auto w-full" /></div>
    </section>
  );
}

/* ------------------------------------------------------------------ Overview */

export type PlanSummary = { active: boolean; pct?: number; week?: number; perk?: string; until?: string | null } | null;

export function OverviewPanel({ history, plan = null }: { history: Row[]; plan?: PlanSummary }) {
  const latest = history[0];
  if (!latest) return <NoChecksYet />;
  const r = latest.results;
  const chrono = [...history].reverse();
  const wb = chrono.filter((h) => h.results.wellbeing).map((h) => h.results.wellbeing!.score);
  const focus = r.cards.filter((c) => c.status !== "good").sort((a, b) => (b.status === "act" ? 1 : 0) - (a.status === "act" ? 1 : 0)).slice(0, 3);
  const due = r.reminders.filter((x) => !x.done).length;

  const tiles: { id: ResultCardData["id"]; icon: IconName; label: string; value: string; note?: string; tone: Status | "neutral" }[] = [];
  const h = card(r, "heart");
  tiles.push(r.heart
    ? { id: "heart", icon: "heart", label: "Heart age", value: `${r.heart.heartAge.kind === "below" ? "Under " : r.heart.heartAge.kind === "above" ? "Over " : ""}${r.heart.heartAge.value} years`, note: `${r.heart.riskPercent}% 10-year risk`, tone: h?.status ?? "neutral" }
    : { id: "heart", icon: "heart", label: "Heart age", value: r.age < EXTENDED_MIN_AGE ? `From ${EXTENDED_MIN_AGE}` : h?.value ?? "Not yet", note: r.age < EXTENDED_MIN_AGE ? "Not calculated under 30" : undefined, tone: h?.status ?? "neutral" });
  for (const [id, icon, label] of [["diabetes", "drop", "Diabetes risk"], ["bp", "gauge", "Blood pressure"]] as const) {
    const c = card(r, id);
    if (c) tiles.push({ id, icon, label, value: c.value, tone: c.status });
  }

  // The next full check is due when the plan ends; without an active plan, it's due now (it renews the plan).
  const nextDue = plan?.active && plan.until ? new Date(`${plan.until}T12:00:00Z`) : new Date(0);
  // eslint-disable-next-line react-hooks/purity -- server render, fresh each request
  const isDue = nextDue.getTime() <= Date.now();
  const ended = !plan?.active;
  return (
    <div className="flex flex-col gap-8">
      <section className={`flex flex-col gap-3 rounded-[var(--radius-xl)] border p-5 sm:flex-row sm:items-center sm:justify-between ${isDue ? "border-sun bg-sun-soft" : "border-line bg-surface"}`} aria-label="Your next check">
        <div className="flex items-center gap-3">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] ${isDue ? "bg-sun text-ink" : "bg-primary-soft text-primary"}`}><Icon name="calendar" size={20} strokeWidth={2} /></span>
          <div>
            <p className="font-semibold">{ended ? "Renew your plan" : isDue ? "It's time for your re-check" : `Plan active until ${dateFmt.format(nextDue)}`}</p>
            <p className="text-sm text-muted">{ended ? "Take a new check to keep your check-ins, daily cards and member perks. Your last answers are filled in." : "Your last answers are filled in, so a re-check only takes a few minutes."}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:items-end">
          <ButtonLink href="/account/retake" icon="clipboard" variant={isDue ? "primary" : "secondary"}>{ended ? "Renew my plan" : "Retake the check"}</ButtonLink>
          {!ended && <Link href="/account/checkin" className="text-center text-sm font-semibold text-primary hover:underline">Or just do a check-in</Link>}
        </div>
      </section>

      {r.wellbeing ? (
        <WellbeingHero w={r.wellbeing} date={short.format(new Date(latest.created_at))}>
          {wb.length >= 2 && <p className="mt-3 text-sm text-white/70">{wb.at(-1)! - wb.at(-2)! >= 0 ? "Up" : "Down"} {Math.abs(wb.at(-1)! - wb.at(-2)!)} points since your last check.</p>}
        </WellbeingHero>
      ) : (
        <section className="flex flex-col gap-4 rounded-[var(--radius-xl)] bg-ink p-6 text-white md:flex-row md:items-center md:justify-between md:p-8">
          <div>
            <p className="text-[13px] font-semibold tracking-[0.08em] text-white/65 uppercase">New: wellbeing (last 2 weeks)</p>
            <p className="mt-1 font-display text-2xl font-semibold text-white">Add it in 1 minute</p>
            <p className="mt-1 text-[15px] text-white/75">Five quick questions about the last two weeks.</p>
          </div>
          <ButtonLink href="/account/retake" variant="secondary" icon="sun" className="shrink-0">Add it now</ButtonLink>
        </section>
      )}

      {(features.planGoals || !plan?.active) && <Link href="/account/plan" className="group flex items-center gap-4 rounded-[var(--radius-xl)] border border-primary/30 bg-primary-soft p-5 transition-shadow hover:shadow-[var(--shadow-md)]">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary text-white"><Icon name="target" size={24} strokeWidth={2} /></span>
        <span className="min-w-0 flex-1">
          {plan?.active ? (
            <><span className="block font-semibold">My plan · week {plan.week}</span><span className="block text-sm text-ink/70">{plan.pct}% done this week. Tap to tick off today.</span></>
          ) : (
            <><span className="block font-semibold">Turn your results into a plan</span><span className="block text-sm text-ink/70">{features.planGoals ? "Moving, sleep, weight or eating, with a daily check-off and a weekly review" : "Three cards picked for you every morning, from your own check"}{plan?.perk ? `. Plus ${perkText(plan.perk)}.` : "."}</span></>
          )}
        </span>
        <Icon name="arrowRight" size={18} strokeWidth={2} className="shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
      </Link>}

      <section aria-labelledby="scores">
        <div className="flex items-center justify-between">
          <h2 id="scores" className="text-xl font-semibold">Key scores</h2>
          <Link href="/account/results" className="text-sm font-semibold text-primary hover:underline">All results</Link>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
          {tiles.map((t) => <ScoreTile key={t.id} href={`/learn/${t.id}`} icon={t.icon} label={t.label} value={t.value} note={t.note} tone={t.tone} />)}
        </div>
      </section>

      <section aria-labelledby="focus">
        <h2 id="focus" className="text-xl font-semibold">Where to focus</h2>
        {focus.length === 0 ? (
          <div className="mt-3"><Notice tone="good">Everything is looking good. Check again in a few months to keep it that way.</Notice></div>
        ) : (
          <div className="mt-3 grid gap-3 md:grid-cols-3">{focus.map((c) => <ResultCard key={c.id} card={c} />)}</div>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Shortcuts">
        <Shortcut href="/account/progress" icon="gauge" title="My progress" text={`${history.length} check${history.length === 1 ? "" : "s"} so far`} />
        <Shortcut href="/account/checkups" icon="shield" title="Check-ups" text={due ? `${due} due` : "All up to date"} />
        <Shortcut href="/doctor" icon={HELP.icon} title={HELP.label} text={consultsOn ? "Private, from your phone" : "Questions about your results"} />
      </section>
    </div>
  );
}

function Shortcut({ href, icon, title, text }: { href: string; icon: IconName; title: string; text: string }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-4 transition-shadow hover:shadow-[var(--shadow-md)]">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft text-primary"><Icon name={icon} size={20} strokeWidth={2} /></span>
      <span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="block text-sm text-muted">{text}</span></span>
      <Icon name="arrowRight" size={16} strokeWidth={2} className="text-subtle transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

/* ------------------------------------------------------------------ Results */

export function ResultsPanel({ history }: { history: Row[] }) {
  const latest = history[0];
  if (!latest) return <NoChecksYet />;
  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-5 md:p-8" aria-labelledby="map">
        <h2 id="map" className="text-xl font-semibold">Body map</h2>
        <p className="mt-1 text-[15px] text-muted">Tap a point to see your result there and how to improve it.</p>
        <div className="mt-6"><BodyMap mode="results" results={Object.fromEntries(latest.results.cards.map((c) => [c.id, { status: c.status, value: displayValue(c), summary: c.summary }]))} /></div>
      </section>
      <section aria-labelledby="all">
        <h2 id="all" className="text-xl font-semibold">Every result</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">{latest.results.cards.map((c) => <ResultCard key={c.id} card={c} />)}</div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ Progress */

type Series = { key: string; title: string; sub: string; unit: string; min: number; max: number; better: "up" | "down"; checkin: string | null; points: { date: string; value: number }[] };

function seriesFor(history: Row[]): Series[] {
  const chrono = [...history].reverse();
  const at = (h: Row) => short.format(new Date(h.created_at));
  const pts = (f: (h: Row) => number | null | undefined) => chrono.flatMap((h) => { const v = f(h); return typeof v === "number" && Number.isFinite(v) ? [{ date: at(h), value: v }] : []; });
  const bp = (h: Row) => { const a = h.answers as Record<string, unknown>; const v = a.bp as { sbp?: number } | undefined; return a.bp_known === "yes" ? v?.sbp : null; };
  const kg = pts((h) => { const w = (h.answers as Record<string, unknown>).weight; return typeof w === "number" ? w : null; });
  const span = (xs: number[], pad: number) => [Math.floor(Math.min(...xs) - pad), Math.ceil(Math.max(...xs) + pad)];
  const [kmin, kmax] = kg.length ? span(kg.map((p) => p.value), 5) : [0, 100];
  return [
    { key: "wellbeing", title: "Wellbeing (last 2 weeks)", sub: "Out of 100. Higher is better.", unit: "", min: 0, max: 100, better: "up", checkin: "wellbeing", points: pts((h) => h.results.wellbeing?.score) },
    { key: "bp", title: "Blood pressure (top number)", sub: "In mmHg. Below 120 is ideal; 140 or more is high.", unit: "", min: 90, max: 180, better: "down", checkin: "bp", points: pts(bp) },
    { key: "weight", title: "Weight", sub: "In kg.", unit: " kg", min: kmin, max: kmax, better: "down", checkin: "weight", points: kg },
    { key: "heart", title: "Heart age", sub: "In years. Lower is better.", unit: "", min: 20, max: 100, better: "down", checkin: null, points: pts((h) => h.heart_age) },
  ];
}

const KIND_OF_ENTRY: Record<string, string> = { wellbeing: "Check-in: wellbeing", bp: "Check-in: blood pressure", weight: "Check-in: weight", mood: "Check-in: mood and worry" };
const entryLabel = (consent?: string | null) => {
  const m = consent?.match(/\[check-in:(\w+)\]/);
  if (m) return KIND_OF_ENTRY[m[1]] ?? "Check-in";
  return consent?.includes("(updated from account)") ? "Updated answers" : "Full check";
};

export function ProgressPanel({ history, saved = null }: { history: Row[]; saved?: string | null }) {
  if (!history.length) return <NoChecksYet />;
  const all = seriesFor(history);
  // The section just answered goes first, so people see their new point straight away.
  const series = [...all.filter((x) => x.key === saved), ...all.filter((x) => x.key !== saved)].filter((x) => x.points.length || x.checkin);
  return (
    <div className="flex flex-col gap-8">
      {saved && <Notice tone="good">Saved. Your scores have been recalculated, and your new answer is on the chart below.</Notice>}
      <div className="grid gap-3 md:grid-cols-2">
        {series.map((x) => {
          const last = x.points.at(-1), prev = x.points.at(-2);
          const diff = last && prev ? Math.round((last.value - prev.value) * 10) / 10 : null;
          const good = diff === null || diff === 0 ? null : (diff > 0) === (x.better === "up");
          return (
            <section key={x.key} className={`flex flex-col rounded-[var(--radius-xl)] border bg-surface p-5 ${x.key === saved ? "border-primary ring-2 ring-primary/20" : "border-line"}`} aria-labelledby={`tr-${x.key}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 id={`tr-${x.key}`} className="font-semibold">{x.title}</h3>
                  <p className="text-[13px] text-muted">{x.sub}</p>
                </div>
                {last && <p className="font-display text-2xl font-bold whitespace-nowrap tabular">{last.value}{x.unit}</p>}
              </div>
              {diff !== null && diff !== 0 && (
                <p className={`mt-1 text-sm font-semibold ${good ? "text-good-text" : "text-act-text"}`}>{diff > 0 ? "Up" : "Down"} {Math.abs(diff)}{x.unit} since last time</p>
              )}
              {diff === 0 && <p className="mt-1 text-sm font-semibold text-muted">Same as last time</p>}
              <div className="mt-3 flex-1">
                {x.points.length >= 2 ? <TrendLine points={x.points} label={`${x.title} over time`} min={x.min} max={x.max} unit={x.unit} />
                  : <p className="rounded-[var(--radius-md)] bg-ground px-3 py-3 text-sm text-muted">{last ? "Your trend line starts with your next check-in." : "No reading yet. Add one to start your trend."}</p>}
              </div>
              {x.checkin && <Link href={`/account/checkin/${x.checkin}`} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Add a new reading <Icon name="arrowRight" size={14} /></Link>}
            </section>
          );
        })}
      </div>
      <section aria-labelledby="history">
        <h2 id="history" className="text-xl font-semibold">Your history</h2>
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[var(--radius-xl)] border border-line bg-surface">
          {history.map((h) => (
            <li key={h.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-4">
              <span><span className="block font-semibold">{dateFmt.format(new Date(h.created_at))}</span><span className="block text-[13px] text-muted">{entryLabel(h.consent_text)}</span></span>
              <span className="flex flex-wrap gap-1.5 text-[13px]">
                {h.results.wellbeing && <span className="rounded-full bg-primary-soft px-2.5 py-1 font-semibold text-primary">Wellbeing {h.results.wellbeing.score}</span>}
                {h.heart_age && <span className="rounded-full bg-coral-soft px-2.5 py-1 font-semibold text-act-text">Heart age {h.heart_age}</span>}
                {card(h.results, "diabetes") && <span className="rounded-full bg-lavender-soft px-2.5 py-1 font-semibold text-lavender">Diabetes {card(h.results, "diabetes")!.value.toLowerCase()}</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ Check-ups */

export function CheckupsPanel({ history }: { history: Row[] }) {
  const latest = history[0];
  if (!latest) return <NoChecksYet />;
  const due = latest.results.reminders.filter((r) => !r.done);
  const done = latest.results.reminders.filter((r) => r.done);
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="due">
        <h2 id="due" className="text-xl font-semibold">Due now</h2>
        {due.length === 0 ? <div className="mt-3"><Notice tone="good">You&apos;re up to date with every check-up we track.</Notice></div> : (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {due.map((r) => (
              <li key={r.id} className="rounded-[var(--radius-lg)] border border-line bg-surface p-4">
                <p className="font-semibold">{r.title}</p>
                <p className="mt-0.5 text-sm text-muted">{r.detail}</p>
                <p className="mt-1 text-xs text-subtle">Source: {r.source}</p>
                {r.testCode && <Link href={`/home-tests?test=${r.testCode}`} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Arrange it <Icon name="arrowRight" size={14} /></Link>}
              </li>
            ))}
          </ul>
        )}
      </section>
      {done.length > 0 && (
        <section aria-labelledby="done">
          <h2 id="done" className="text-xl font-semibold">Done</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {done.map((r) => <li key={r.id} className="flex items-center gap-2 text-[15px]"><Icon name="check" size={18} strokeWidth={2.4} className="text-primary" />{r.title}</li>)}
          </ul>
        </section>
      )}
      <p className="text-sm text-muted">Had one of these since your last check? <Link href="/account/edit" className="font-semibold text-primary hover:underline">Update your answers</Link> and we&apos;ll tick it off.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ Bookings */

export function BookingsPanel({ bookings }: { bookings: Booking[] }) {
  if (!bookings.length) {
    return (
      <div className="rounded-[var(--radius-xl)] border border-line bg-surface p-6">
        <p className="text-lg font-semibold">No doctor bookings yet</p>
        <p className="mt-1 text-muted">When you book a consult, it will show here.</p>
        <ButtonLink href="/doctor" className="mt-4" icon="stethoscope">Talk to a doctor</ButtonLink>
      </div>
    );
  }
  const label: Record<string, string> = { pending_payment: "Not paid", paid: "Booked", completed: "Done", cancelled: "Cancelled" };
  return (
    <ul className="flex flex-col gap-2">
      {bookings.map((b) => (
        <li key={b.id} className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft text-primary"><Icon name="stethoscope" size={20} strokeWidth={2} /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{b.consult_type_name ?? "Doctor consult"}</span>
            <span className="block text-sm text-muted">{b.slot_starts_at ? formatWhen(b.slot_starts_at) : "Time to be agreed"}</span>
          </span>
          <span className="shrink-0 rounded-full bg-ground px-2.5 py-1 text-xs font-semibold text-muted">{label[b.status] ?? b.status}</span>
        </li>
      ))}
    </ul>
  );
}
