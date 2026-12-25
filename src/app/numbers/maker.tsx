"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { inputCls } from "@/components/ui";
import { bodyNumbers, cleanName, milestoneText, SLEEP_CHOICES, STAGES, STEPS, validDob, type StatKey, type Steps } from "@/lib/numbers";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LOOK: Record<StatKey, { bg: string; ink: string; icon: IconName }> = {
  walked: { bg: "bg-[#FFD166]", ink: "text-[#161B22]", icon: "walk" },
  sleep: { bg: "bg-[#1D2A4D]", ink: "text-white", icon: "moon" },
  breaths: { bg: "bg-[#8FD3BF]", ink: "text-[#161B22]", icon: "lungs" },
  blood: { bg: "bg-[#D9452B]", ink: "text-white", icon: "drop" },
  blinks: { bg: "bg-white ring-1 ring-[#161B22]/10", ink: "text-[#161B22]", icon: "eye" },
  moons: { bg: "bg-[#161B22]", ink: "text-white", icon: "sun" },
  meals: { bg: "bg-[#F4EFE6]", ink: "text-[#161B22]", icon: "veg" },
  days: { bg: "bg-[#E3F2EC]", ink: "text-[#161B22]", icon: "calendar" },
};
const dayFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

type Init = { dob: string; name: string; steps: Steps; sleep: number; height: string };
type Shown = { dob: string; name: string | null; steps: Steps; sleep: number; height: number | null };

/** The total, ticking up about 75 times a minute while the page is open. */
function LiveBeats({ base, perSecond }: { base: number; perSecond: number }) {
  const [n, setN] = useState(base);
  useEffect(() => {
    const start = Date.now();
    // Start from "now", not midnight: add the beats since midnight in Lagos.
    const sinceMidnight = ((Date.now() + 3_600_000) % 864e5) / 1000;
    const tick = () => setN(base + (sinceMidnight + (Date.now() - start) / 1000) * perSecond);
    tick();
    const id = setInterval(tick, 800);
    return () => clearInterval(id);
  }, [base, perSecond]);
  return <>{Math.floor(n).toLocaleString("en-NG")}</>;
}

export function NumbersMaker({ today, initial }: { today: string; initial: Init }) {
  const [y0, m0, d0] = initial.dob ? initial.dob.split("-") : ["", "", ""];
  const [day, setDay] = useState(d0 ? String(Number(d0)) : "");
  const [month, setMonth] = useState(m0 ? String(Number(m0)) : "");
  const [year, setYear] = useState(y0);
  const [steps, setSteps] = useState<Steps>(initial.steps);
  const [sleep, setSleep] = useState(initial.sleep);
  const [height, setHeight] = useState(initial.height);
  const [name, setName] = useState(initial.name);
  const [shown, setShown] = useState<Shown | null>(initial.dob ? { dob: initial.dob, name: cleanName(initial.name), steps: initial.steps, sleep: initial.sleep, height: initial.height ? Number(initial.height) : null } : null);
  const [shape, setShape] = useState<"story" | "feed">("story");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Once numbers are showing, the form folds into a one-line summary until they want to change something.
  const [editing, setEditing] = useState(!initial.dob);
  const results = useRef<HTMLDivElement>(null);

  const thisYear = Number(today.slice(0, 4));
  const dob = year && month && day ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}` : "";
  const n = useMemo(() => shown && bodyNumbers({ dob: shown.dob, steps: shown.steps, sleep: shown.sleep, heightCm: shown.height }, today), [shown, today]);

  const src = (f: "story" | "feed", extra = "") => {
    if (!shown) return "";
    const q = new URLSearchParams({ d: shown.dob, s: shown.steps, z: String(shown.sleep), f });
    if (shown.height) q.set("h", String(shown.height));
    if (shown.name) q.set("n", shown.name);
    return `/numbers/image?${q}${extra}`;
  };

  function make(e: React.FormEvent) {
    e.preventDefault();
    if (!validDob(dob, today)) { setError("Please check your date of birth."); return; }
    const h = Number(height);
    if (height && !(h >= 120 && h <= 220)) { setError("Height should be in centimetres, between 120 and 220."); return; }
    setError("");
    setShown({ dob, name: cleanName(name), steps, sleep, height: height ? h : null });
    setEditing(false);
    setTimeout(() => results.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  async function share() {
    setBusy(true);
    try {
      const res = await fetch(src(shape));
      const file = new File([await res.blob()], "poveon-my-numbers.png", { type: "image/png" });
      const text = `My body in numbers. What are yours? ${location.origin}/numbers`;
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text });
      else if (navigator.share) await navigator.share({ text, url: `${location.origin}/numbers` });
      else location.href = src(shape, "&download=1");
    } catch { /* closed the share sheet */ } finally { setBusy(false); }
  }

  const chip = (on: boolean) => `rounded-2xl px-4 py-3 text-left transition-colors ${on ? "bg-[#161B22] text-white" : "bg-[#161B22]/6 text-[#161B22] hover:bg-[#161B22]/10"}`;
  const wrap = "mx-auto w-full max-w-6xl px-5 md:px-8";

  return (
    <>
      <div className={`${wrap} -mt-16 md:-mt-20`}>
        {!editing && shown ? (
          <div className="flex flex-col gap-3 rounded-[28px] bg-white p-5 shadow-[0_20px_50px_rgba(16,34,29,0.14)] sm:flex-row sm:items-center sm:justify-between md:px-8">
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold text-muted">Your details</p>
              <p className="mt-0.5 text-[14px] font-semibold">
                {[`Born ${Number(shown.dob.slice(8))} ${MONTHS[Number(shown.dob.slice(5, 7)) - 1]} ${shown.dob.slice(0, 4)}`, `${shown.sleep === 9 ? "9+" : shown.sleep} h sleep`, `${STEPS[shown.steps].label} steps`, shown.height ? `${shown.height} cm` : null, shown.name].filter(Boolean).join(" · ")}
              </p>
            </div>
            <button type="button" onClick={() => setEditing(true)} aria-expanded={false}
              className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#161B22]/8 px-5 text-[14px] font-semibold whitespace-nowrap text-[#161B22]">
              <Icon name="edit" size={16} strokeWidth={2.2} /> Change my details
            </button>
          </div>
        ) : (
        <form onSubmit={make} className="grid gap-6 rounded-[28px] bg-white p-5 shadow-[0_20px_50px_rgba(16,34,29,0.14)] md:grid-cols-2 md:gap-x-10 md:p-8">
          <fieldset className="min-w-0">
            <legend className="text-[15.5px] font-semibold">1. Your date of birth</legend>
            <p className="text-[13px] text-muted">Your age is never shown on the card.</p>
            <div className="mt-3 grid grid-cols-[1fr_1.3fr_1.3fr] gap-2">
              <select aria-label="Day" value={day} onChange={(e) => setDay(e.target.value)} className={inputCls} required>
                <option value="">Day</option>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
              </select>
              <select aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)} className={inputCls} required>
                <option value="">Month</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
              <select aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)} className={inputCls} required>
                <option value="">Year</option>{Array.from({ length: 96 }, (_, i) => thisYear - 5 - i).map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </fieldset>

          <fieldset className="min-w-0">
            <legend className="text-[15.5px] font-semibold">2. Hours of sleep most nights</legend>
            <p className="text-[13px] text-muted">Childhood sleep is worked out for you.</p>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {SLEEP_CHOICES.map((h) => (
                <button key={h} type="button" aria-pressed={sleep === h} onClick={() => setSleep(h)} className={`${chip(sleep === h)} text-center! text-[15.5px] font-bold`}>{h === 9 ? "9+" : h}</button>
              ))}
            </div>
          </fieldset>

          <fieldset className="min-w-0 md:col-span-2">
            <legend className="text-[15.5px] font-semibold">3. Steps on a normal day</legend>
            <p className="text-[13px] text-muted">A phone or watch shows this. If not, pick what sounds most like you.</p>
            <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
              {(Object.keys(STEPS) as Steps[]).map((k) => (
                <button key={k} type="button" aria-pressed={steps === k} onClick={() => setSteps(k)} className={chip(steps === k)}>
                  <span className="block text-[14px] font-bold whitespace-nowrap">{STEPS[k].label}</span>
                  <span className={`block text-[12.5px] ${steps === k ? "text-white/70" : "text-muted"}`}>{STEPS[k].hint}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <label className="flex min-w-0 flex-col gap-1">
            <span className="font-semibold">Height in cm <span className="font-normal text-muted">(optional, for your stride)</span></span>
            <input value={height} onChange={(e) => setHeight(e.target.value.replace(/\D/g, "").slice(0, 3))} inputMode="numeric" placeholder="e.g. 170" className={inputCls} />
          </label>
          <label className="flex min-w-0 flex-col gap-1">
            <span className="font-semibold">First name <span className="font-normal text-muted">(optional, shown on the card)</span></span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} className={inputCls} autoComplete="given-name" />
          </label>

          <div className="flex flex-col gap-2 md:col-span-2 md:flex-row md:items-center md:justify-between">
            {error ? <p className="text-[14px] font-semibold text-act-text" role="alert">{error}</p> : <p className="text-[12.5px] text-subtle">Typical averages for each stage of life, for fun. Not a medical result.</p>}
            <button type="submit" className="flex h-13 shrink-0 items-center justify-center gap-2 rounded-full bg-[#161B22] px-8 py-3.5 text-[15px] font-bold whitespace-nowrap text-white">
              {shown ? "Update my numbers" : "Show my numbers"} <Icon name="arrowRight" size={18} strokeWidth={2.4} />
            </button>
          </div>
        </form>
        )}
      </div>

      <div ref={results} className="scroll-mt-4" aria-live="polite">
        {n && shown && (
          <>
            <section className={`${wrap} pt-12`} aria-labelledby="heart-total">
              <div className="relative overflow-hidden rounded-[28px] bg-[#161B22] p-6 text-white md:p-10">
                <span className="absolute -top-24 -right-16 h-72 w-72 rounded-full bg-[#D9452B]/35 blur-3xl" aria-hidden="true" />
                <p className="relative flex items-center gap-2 text-[14px] font-semibold text-[#8FD3BF]"><Icon name="heart" size={18} strokeWidth={2.4} className="text-[#D9452B] motion-safe:animate-pulse" /> {shown.name ? `${shown.name}, your` : "Your"} heart has beaten about</p>
                <p id="heart-total" className="relative mt-2 font-display text-[clamp(40px,9vw,88px)] leading-none font-bold tracking-[-0.03em] tabular-nums"><LiveBeats base={n.beats} perSecond={n.beatsPerSecond} /></p>
                <p className="relative mt-3 max-w-xl text-[15px] text-white/75">times, and it&apos;s still going while you read this. About 125 beats a minute as a baby, slowing to about 75 as an adult.</p>
                <div className="relative mt-6 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-white/10 px-4 py-3">
                  <Icon name="calendar" size={18} strokeWidth={2.2} className="text-[#FFD166]" />
                  <span className="text-[14px]">Your {milestoneText(n.next.beats)} heartbeat is around <b className="whitespace-nowrap">{dayFmt.format(new Date(`${n.next.on}T12:00:00Z`))}</b>.</span>
                </div>
              </div>
            </section>

            <section className={`${wrap} pt-10`} aria-labelledby="all-numbers">
              <h2 id="all-numbers" className="text-[26.5px] leading-tight font-bold tracking-[-0.02em] md:text-[34.5px]">Everything else your body has done</h2>
              <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {n.stats.map((s) => {
                  const l = LOOK[s.key];
                  return (
                    <li key={s.key} className={`flex min-w-0 flex-col rounded-[24px] p-4 md:p-5 ${l.bg} ${l.ink}`}>
                      <Icon name={l.icon} size={24} strokeWidth={2.2} />
                      <p className="mt-3 font-display text-[22.5px] leading-none font-bold md:text-[28.5px]">{s.big}</p>
                      <p className="mt-1 text-[13px] leading-snug font-semibold opacity-90 md:text-[14px]">{s.small}</p>
                      <p className="mt-2 text-[12px] leading-snug opacity-70 md:text-[12.5px]">{s.how}</p>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className={`${wrap} grid gap-8 pt-12 pb-16 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-start`} aria-labelledby="share-card">
              <div className="flex flex-col items-center gap-4 md:order-2">
                <div className="flex rounded-full bg-[#161B22]/8 p-1" role="group" aria-label="Card size">
                  {(["story", "feed"] as const).map((f) => (
                    <button key={f} type="button" aria-pressed={shape === f} onClick={() => setShape(f)}
                      className={`rounded-full px-4 py-2 text-[13px] font-semibold whitespace-nowrap ${shape === f ? "bg-white text-[#161B22] shadow-sm" : "text-[#161B22]/70"}`}>{f === "story" ? "For Status" : "For feed"}</button>
                  ))}
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- a generated PNG */}
                <img key={src(shape)} src={src(shape)} alt="Your body in numbers card" width={1080} height={shape === "story" ? 1920 : 1350}
                  className={`w-full rounded-[24px] bg-[#161B22] shadow-[0_20px_40px_rgba(16,34,29,0.25)] ${shape === "story" ? "max-w-[320px]" : "max-w-[400px]"}`} />
                <div className="flex w-full max-w-[400px] gap-2">
                  <button type="button" onClick={share} disabled={busy} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#161B22] text-[14px] font-bold whitespace-nowrap text-white disabled:opacity-60">
                    <Icon name="share" size={18} strokeWidth={2.2} /> Share my card
                  </button>
                  <a href={src(shape, "&download=1")} download="poveon-my-numbers.png" aria-label="Save as an image" title="Save as an image"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#161B22]/10 text-[#161B22]"><Icon name="download" size={18} strokeWidth={2.2} /></a>
                </div>
              </div>
              <div className="flex flex-col gap-4">
                <h2 id="share-card" className="text-[26.5px] leading-tight font-bold tracking-[-0.02em] md:text-[34.5px]">Share your card</h2>
                <p className="text-[15px] text-muted">Post it to your WhatsApp Status or Instagram and see how your friends compare. The card shows your numbers and first name only: never your age or anything about your health.</p>
                <div className="rounded-[24px] bg-[#161B22] p-6 text-white">
                  <p className="font-display text-[20.5px] leading-tight font-bold">Your heart does all this for free.</p>
                  <p className="mt-1 text-[14px] text-white/75">See how old it really is, and the small things that make its job easier. About 10 minutes, on your phone.</p>
                  <Link href="/check" className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#FFD166] text-[14px] font-bold whitespace-nowrap text-[#161B22]">
                    Check my heart age <Icon name="arrowRight" size={18} strokeWidth={2.4} />
                  </Link>
                </div>
                <details className="rounded-[24px] border border-line bg-surface p-5">
                  <summary className="cursor-pointer font-semibold">How we work it out</summary>
                  <p className="mt-2 text-[13px] text-muted">Each stage of life has its own typical rates. From 18, we use your own sleep and steps, and your height for your stride.</p>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-[12.5px] tabular-nums">
                      <thead><tr className="text-left text-muted"><th className="py-1 pr-2 font-semibold">Age</th><th className="pr-2 font-semibold">Heart</th><th className="pr-2 font-semibold">Breaths</th><th className="pr-2 font-semibold">Sleep</th><th className="font-semibold">Steps</th></tr></thead>
                      <tbody>
                        {STAGES.map((s) => (
                          <tr key={s.from} className="border-t border-line"><td className="py-1.5 pr-2 whitespace-nowrap">{s.from}–{s.to}</td><td className="pr-2">{s.bpm}/min</td><td className="pr-2">{s.breaths}/min</td><td className="pr-2">{s.sleep} h</td><td>{s.steps ? s.steps.toLocaleString("en-NG") : "–"}</td></tr>
                        ))}
                        <tr className="border-t border-line font-semibold"><td className="py-1.5 pr-2">18+</td><td className="pr-2">75/min</td><td className="pr-2">14/min</td><td className="pr-2">yours</td><td>yours</td></tr>
                      </tbody>
                    </table>
                  </div>
                </details>
              </div>
            </section>
          </>
        )}
      </div>
      {!shown && <div className="h-16" />}
    </>
  );
}
