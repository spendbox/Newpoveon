import { Icon } from "@/components/icons";
import { BIO_AGE_PREP, BIO_AGE_TESTS, differenceText, kidneyForResult, MARKER_BY_KEY, phenoAge } from "@/lib/bioage/phenoage";
import type { BioAgeRow } from "@/lib/bioage/server";

const dayFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const day = (d: string) => new Date(`${d}T12:00:00Z`);

export function Latest({ row }: { row: BioAgeRow }) {
  const r = phenoAge(row.age_years, row.markers);
  const diff = row.pheno_age - row.age_years;
  const helping = r.drivers.filter((d) => d.years <= -0.5).slice(0, 3);
  const adding = r.drivers.filter((d) => d.years >= 0.5).slice(0, 3);
  return (
    <>
      <section className="relative overflow-hidden rounded-[var(--radius-xl)] bg-ink p-6 text-white md:p-8" aria-label="Your latest biological age">
        <span className="absolute -top-20 -right-16 h-56 w-56 rounded-full bg-primary/40 blur-3xl" aria-hidden="true" />
        <p className="relative text-[12.5px] font-semibold tracking-[0.08em] text-white/65 uppercase">Your biological age</p>
        <p className="relative mt-1 font-display text-[62.5px] leading-none font-bold">{Math.round(row.pheno_age)}</p>
        <p className={`relative mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold ${diff <= -0.5 ? "bg-good-bg text-good-text" : diff >= 0.5 ? "bg-sun text-ink" : "bg-white/15 text-white"}`}>
          {diff <= -0.5 ? <Icon name="check" size={14} strokeWidth={3} /> : null}{differenceText(diff)}
        </p>
        <p className="relative mt-3 text-[13px] text-white/70">Real age {Math.floor(row.age_years)} · blood taken {dayFmt.format(day(row.sample_date))}</p>
      </section>

      <KidneyFunction row={row} />

      {row.notes && (
        <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-5">
          <p className="flex items-center gap-2 font-semibold"><Icon name="stethoscope" size={18} strokeWidth={2} className="text-primary" /> A note from our team</p>
          <p className="mt-1 text-[14px] whitespace-pre-line text-muted">{row.notes}</p>
        </section>
      )}

      {(helping.length > 0 || adding.length > 0) && (
        <section aria-labelledby="drivers">
          <h2 id="drivers" className="text-xl font-semibold">What&apos;s shaping it</h2>
          <p className="text-[13px] text-muted">Compared with a typical healthy result. Rough years, to show what matters most.</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <DriverList title="Taking years off" tone="good" items={helping} values={row.markers} />
            <DriverList title="Adding years" tone="warn" items={adding} values={row.markers} />
          </div>
        </section>
      )}
    </>
  );
}

function DriverList({ title, tone, items, values }: { title: string; tone: "good" | "warn"; items: { key: keyof typeof MARKER_BY_KEY; years: number }[]; values: Record<string, number> }) {
  return (
    <div className="rounded-[var(--radius-xl)] border border-line bg-surface p-5">
      <p className={`text-[12.5px] font-semibold tracking-[0.06em] uppercase ${tone === "good" ? "text-good-text" : "text-check-text"}`}>{title}</p>
      {items.length === 0 ? <p className="mt-2 text-[14px] text-muted">{tone === "good" ? "Nothing stood out this time." : "Nothing is adding years. Great work."}</p> : (
        <ul className="mt-2 flex flex-col gap-3">
          {items.map((d) => {
            const m = MARKER_BY_KEY[d.key];
            return (
              <li key={d.key} className="flex gap-3">
                <span className={`mt-0.5 flex h-9 min-w-[52px] shrink-0 items-center justify-center rounded-full px-2 text-[12.5px] font-bold ${tone === "good" ? "bg-good-bg text-good-text" : "bg-check-bg text-check-text"}`}>{d.years > 0 ? "+" : "−"}{Math.abs(d.years).toFixed(1)}y</span>
                <span>
                  <span className="block font-semibold">{m.name} <span className="font-normal text-muted">· {Math.round(values[d.key] * 10) / 10} {m.units[0].label}</span></span>
                  <span className="block text-[13px] leading-snug text-muted">{m.about}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function Intro() {
  return (
    <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-5 md:p-7">
      <span className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft text-primary"><Icon name="dna" size={24} strokeWidth={2} /></span>
      <h2 className="mt-4 text-2xl font-semibold">Are you a <span className="whitespace-nowrap">30-year-old</span> in a <span className="whitespace-nowrap">50-year-old&apos;s</span> body?</h2>
      <p className="mt-1 text-[15px] text-muted">We send a trained health worker to your home to take a small blood sample. The lab runs nine routine tests, and we turn them into your biological age, show what&apos;s adding or taking away years, and track it here each time you re-test.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <p className="text-[12.5px] font-semibold tracking-[0.06em] text-primary uppercase">What&apos;s tested</p>
          <ul className="mt-2 flex flex-col gap-1.5 text-[14px]">
            {BIO_AGE_TESTS.map((t) => <li key={t} className="flex gap-2"><Icon name="check" size={16} strokeWidth={2.4} className="mt-1 shrink-0 text-primary" />{t}</li>)}
          </ul>
        </div>
        <div>
          <p className="text-[12.5px] font-semibold tracking-[0.06em] text-primary uppercase">Before the test</p>
          <ul className="mt-2 flex flex-col gap-1.5 text-[14px]">
            {BIO_AGE_PREP.map((t) => <li key={t} className="flex gap-2"><Icon name="clock" size={16} strokeWidth={2.2} className="mt-1 shrink-0 text-primary" />{t}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

const KIDNEY_TONE = { good: "bg-good-bg text-good-text", check: "bg-check-bg text-check-text", act: "bg-act-bg text-act-text" } as const;

/** Kidney function (eGFR) from the creatinine in the same blood test. */
function KidneyFunction({ row }: { row: BioAgeRow }) {
  const k = kidneyForResult(row);
  if (!k) return null;
  return (
    <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-5" aria-labelledby="kidney-fn">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-coral-soft text-act-text"><Icon name="drop" size={22} strokeWidth={2} /></span>
        <div className="min-w-0 flex-1">
          <h2 id="kidney-fn" className="font-semibold">Kidney function, from the same blood test</h2>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className="font-display text-3xl font-bold">{k.egfr}</span>
            <span className="text-[13px] text-muted">eGFR</span>
            <span className={`rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold ${KIDNEY_TONE[k.status]}`}>{k.label}</span>
          </p>
          <p className="mt-1 text-[14px] leading-snug text-muted">{k.meaning}</p>
          <p className="mt-2 text-[12px] text-subtle">How well your kidneys filter your blood, worked out from your creatinine (CKD-EPI 2021). 90 or above is normal. A urine test (albumin) completes the picture.</p>
        </div>
      </div>
    </section>
  );
}
