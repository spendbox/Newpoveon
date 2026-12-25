import Link from "next/link";
import { Icon } from "@/components/icons";
import { SubmitButton } from "@/components/buttons";
import { addDays, cycleView, daysBetween, type Period } from "@/lib/meds/cycle";
import { PageHead } from "../panels";
import { logPeriodAction, removePeriodAction } from "./actions";

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const fmtLong = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const d = (s: string) => fmt.format(new Date(`${s}T00:00:00Z`));
const dl = (s: string) => fmtLong.format(new Date(`${s}T00:00:00Z`));

function Stat({ label, value, sub, tone = "" }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className={`rounded-[var(--radius-lg)] border border-line bg-surface p-4 ${tone}`}>
      <p className="text-[12.5px] font-semibold text-muted">{label}</p>
      <p className="mt-1 text-[18.5px] leading-tight font-bold">{value}</p>
      {sub && <p className="mt-0.5 text-[12.5px] text-muted">{sub}</p>}
    </div>
  );
}

/** Log periods; see the cycle length, next period, fertile window and a late period. Estimates only. */
export function CycleScreen({ periods, today, err }: { periods: Period[]; today: string; err: string }) {
  const v = cycleView(periods, today);
  const len = v ? Math.max(v.avgLength, v.cycleDay) : 28;
  const periodDays = v?.periodLength ?? 5;
  const pct = (day: string) => `${Math.min(100, Math.max(0, (daysBetween(v!.lmp, day) / len) * 100))}%`;

  return (
    <>
      <PageHead eyebrow="My health" title="Cycle tracker" />
      <p className="-mt-2 mb-5 max-w-2xl text-[14.5px] text-muted">Log the first day of each period. We work out your cycle, your next period and your most fertile days. Pove uses this before suggesting any medicine.</p>
      {err && <p role="alert" className="mb-4 max-w-2xl rounded-[var(--radius-md)] bg-act-bg px-4 py-3 text-[14px] font-semibold text-act-text">{err}</p>}

      {v && (
        <section className="mb-5 max-w-2xl rounded-[var(--radius-xl)] bg-[#2A1420] p-5 text-white">
          <p className="text-[13px] font-semibold text-white/70">Today</p>
          <p className="mt-0.5 text-[28.5px] leading-tight font-bold">{v.lateBy ? `${v.lateBy} day${v.lateBy === 1 ? "" : "s"} late` : `Day ${v.cycleDay}`}<span className="text-[15.5px] font-semibold text-white/60"> {v.lateBy ? `· day ${v.cycleDay}` : `of about ${v.avgLength}`}</span></p>
          {/* This cycle at a glance: period, fertile days, ovulation and today. */}
          <div className="relative mt-5 h-3 rounded-full bg-white/15" aria-hidden>
            <span className="absolute inset-y-0 left-0 rounded-full bg-[#F06292]" style={{ width: pct(addDays(v.lmp, periodDays)) }} />
            <span className="absolute inset-y-0 rounded-full bg-[#7FD8B8]" style={{ left: pct(v.fertileFrom), width: `calc(${pct(addDays(v.fertileTo, 1))} - ${pct(v.fertileFrom)})` }} />
            <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#2A1420] bg-[#F5C518]" style={{ left: pct(v.ovulation) }} />
            <span className="absolute -top-1.5 h-6 w-1 -translate-x-1/2 rounded-full bg-white" style={{ left: pct(today) }} />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-white/75">
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#F06292]" />Period</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#7FD8B8]" />Fertile days</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#F5C518]" />Ovulation</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-1 rounded-full bg-white" />Today</span>
          </div>
        </section>
      )}

      {v?.missed && (
        <div className="mb-4 flex max-w-2xl gap-3 rounded-[var(--radius-lg)] border border-[#F3C9D6] bg-[#FCE8EF] p-4 text-[14px] text-[#7A1E43]">
          <Icon name="info" size={20} strokeWidth={2.2} className="mt-0.5 shrink-0" />
          <span>Your period is more than a week late. If there&apos;s any chance you could be pregnant, do a pregnancy test, and avoid medicines that aren&apos;t safe in pregnancy until you know. Late periods also happen with stress, illness or weight change. <Link href="/account/dr-pove" className="font-semibold underline">Talk to Pove</Link></span>
        </div>
      )}

      {v && (
        <div className="mb-5 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Last period" value={d(v.lmp)} sub={v.periodLength ? `lasts about ${v.periodLength} days` : undefined} />
          <Stat label="Cycle length" value={`${v.avgLength} days`} sub={v.fromHistory ? (v.shortest !== v.longest ? `${v.shortest} to ${v.longest} days` : "from your dates") : "assumed until you log another"} />
          <Stat label="Next period" value={d(v.nextPeriod)} sub={v.lateBy ? "expected" : `in ${daysBetween(today, v.nextPeriod)} days`} />
          <Stat label="Fertile days" value={`${d(v.fertileFrom)} – ${d(v.fertileTo)}`} sub={v.fertileNow ? "now" : `ovulation about ${d(v.ovulation)}`} tone={v.fertileNow ? "!border-[#7FD8B8] !bg-[#EAF7F1]" : ""} />
        </div>
      )}
      {v?.irregular && <p className="mb-4 max-w-2xl rounded-[var(--radius-md)] bg-sun-soft px-4 py-3 text-[13.5px] text-[#6b4700]">Your cycles vary quite a lot, so these dates are rough. Cycles shorter than 21 days, longer than 35, or that change a lot are worth mentioning to a doctor.</p>}

      <section className="max-w-2xl rounded-[var(--radius-xl)] border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-[15.5px] font-bold">{v ? "Log a new period" : "Log your last period"}</h2>
        <form action={logPeriodAction} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="text-[13px] font-semibold">First day<input type="date" name="start" required max={today} defaultValue={today} className="mt-1 block min-h-[48px] w-full rounded-[var(--radius-md)] border border-line-strong bg-white px-3 text-[15px]" /></label>
          <label className="text-[13px] font-semibold">Last day <span className="font-normal text-muted">(if it has ended)</span><input type="date" name="end" max={today} className="mt-1 block min-h-[48px] w-full rounded-[var(--radius-md)] border border-line-strong bg-white px-3 text-[15px]" /></label>
          <SubmitButton pendingText="Saving…" className="min-h-[48px] rounded-full bg-[#B4235A] px-6 text-[14px] font-bold text-white">Save</SubmitButton>
        </form>
        {periods.length > 0 && (
          <>
            <h3 className="mt-5 text-[13px] font-semibold text-muted">Your periods</h3>
            <ul className="mt-1 divide-y divide-line">{periods.map((p, i) => (
              <li key={p.start} className="flex min-h-[52px] items-center justify-between gap-3">
                <span className="text-[14px]"><b className="font-semibold">{dl(p.start)}</b>{p.end ? <span className="text-muted"> to {d(p.end)}</span> : null}{periods[i + 1] ? <span className="ml-2 text-[12.5px] text-muted">{daysBetween(periods[i + 1].start, p.start)}-day cycle</span> : null}</span>
                <form action={removePeriodAction}><input type="hidden" name="start" value={p.start} /><button className="inline-flex min-h-[40px] items-center rounded-full px-3 text-[13px] font-semibold text-muted hover:bg-surface-2 hover:text-ink" aria-label={`Remove the period on ${dl(p.start)}`}><Icon name="trash" size={16} strokeWidth={2} /></button></form>
              </li>
            ))}</ul>
          </>
        )}
      </section>
      <p className="mt-4 max-w-2xl text-[12px] text-subtle">These are estimates from the dates you log. They can&apos;t be used as birth control and don&apos;t replace a pregnancy test.</p>
    </>
  );
}
