"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { inputCls } from "@/components/ui";
import { cleanName, validDob, type Activity } from "@/lib/numbers";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ACTIVITY: [Activity, string][] = [["low", "Not much"], ["some", "A fair bit"], ["lots", "On my feet all day"]];
type Init = { dob: string; name: string; activity: Activity; personality: string };

export function NumbersMaker({ today, initial }: { today: string; initial: Init }) {
  const [y0, m0, d0] = initial.dob ? initial.dob.split("-") : ["", "", ""];
  const [day, setDay] = useState(d0 ? String(Number(d0)) : "");
  const [month, setMonth] = useState(m0 ? String(Number(m0)) : "");
  const [year, setYear] = useState(y0);
  const [name, setName] = useState(initial.name);
  const [activity, setActivity] = useState<Activity>(initial.activity);
  type Shown = { dob: string; name: string | null; activity: Activity };
  const [shown, setShown] = useState<Shown | null>(initial.dob ? { dob: initial.dob, name: cleanName(initial.name), activity: initial.activity } : null);
  const [shape, setShape] = useState<"story" | "square">("story");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const thisYear = Number(today.slice(0, 4));
  const dob = year && month && day ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}` : "";
  const src = (s: "story" | "square", extra = "") => {
    const q = new URLSearchParams({ d: shown?.dob ?? "", a: shown?.activity ?? "some", f: s });
    if (shown?.name) q.set("n", shown.name);
    if (initial.personality) q.set("p", initial.personality);
    return `/numbers/image?${q}${extra}`;
  };

  function make(e: React.FormEvent) {
    e.preventDefault();
    if (!validDob(dob, today)) { setError("Please check your date of birth."); return; }
    setError("");
    setShown({ dob, name: cleanName(name), activity });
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

  const sel = `${inputCls} appearance-none`;
  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,420px)] md:items-start">
      <form onSubmit={make} className="flex flex-col gap-5 rounded-[var(--radius-xl)] border border-line bg-surface p-5 md:p-7">
        <fieldset>
          <legend className="font-semibold">Your date of birth</legend>
          <p className="text-[14px] text-muted">Only used to work out your numbers. Your age is never shown on the card.</p>
          <div className="mt-2 grid grid-cols-[1fr_1.3fr_1.3fr] gap-2">
            <select aria-label="Day" value={day} onChange={(e) => setDay(e.target.value)} className={sel} required>
              <option value="">Day</option>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
            <select aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)} className={sel} required>
              <option value="">Month</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
            <select aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)} className={sel} required>
              <option value="">Year</option>{Array.from({ length: 96 }, (_, i) => thisYear - 5 - i).map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </fieldset>
        <fieldset>
          <legend className="font-semibold">How much do you walk most days?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {ACTIVITY.map(([v, label]) => (
              <button key={v} type="button" aria-pressed={activity === v} onClick={() => setActivity(v)}
                className={`rounded-full px-4 py-2.5 text-[15px] font-semibold whitespace-nowrap ${activity === v ? "bg-[#10221D] text-white" : "bg-[#10221D]/8 text-[#10221D]"}`}>{label}</button>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-1">
          <span className="font-semibold">First name <span className="font-normal text-muted">(optional, shown on the card)</span></span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} className={inputCls} autoComplete="given-name" />
        </label>
        {error && <p className="text-[15px] font-semibold text-act-text" role="alert">{error}</p>}
        <button type="submit" className="flex h-13 items-center justify-center gap-2 rounded-full bg-[#10221D] px-6 py-3.5 text-[16px] font-bold whitespace-nowrap text-white">
          {shown ? "Update my card" : "Show my numbers"} <Icon name="arrowRight" size={18} strokeWidth={2.4} />
        </button>
        <p className="text-[13px] text-subtle">Rough numbers from typical averages, for fun. Not a medical result.</p>
      </form>

      <div className="flex flex-col items-center gap-4" aria-live="polite">
        {shown ? (
          <>
            <div className="flex rounded-full bg-[#10221D]/8 p-1" role="group" aria-label="Card size">
              {(["story", "square"] as const).map((s) => (
                <button key={s} type="button" aria-pressed={shape === s} onClick={() => setShape(s)}
                  className={`rounded-full px-4 py-2 text-[14px] font-semibold whitespace-nowrap ${shape === s ? "bg-white text-[#10221D] shadow-sm" : "text-[#10221D]/70"}`}>{s === "story" ? "For Status" : "Square"}</button>
              ))}
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element -- a generated PNG */}
            <img key={src(shape)} src={src(shape)} alt="Your body in numbers card" width={1080} height={shape === "story" ? 1920 : 1080}
              className={`w-full rounded-[24px] bg-[#0E2A24] shadow-[0_20px_40px_rgba(16,34,29,0.25)] ${shape === "story" ? "max-w-[340px]" : "max-w-[420px]"}`} />
            <div className="flex w-full max-w-[420px] gap-2">
              <button type="button" onClick={share} disabled={busy} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#10221D] text-[15px] font-bold whitespace-nowrap text-white disabled:opacity-60">
                <Icon name="share" size={18} strokeWidth={2.2} /> Share my card
              </button>
              <a href={src(shape, "&download=1")} download="poveon-my-numbers.png" aria-label="Save as an image" title="Save as an image"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#10221D]/10 text-[#10221D]"><Icon name="download" size={18} strokeWidth={2.2} /></a>
            </div>
            <div className="mt-2 w-full max-w-[420px] rounded-[22px] bg-[#0E2A24] p-5 text-white">
              <p className="font-display text-[20px] leading-tight font-bold">Your heart does all this for free.</p>
              <p className="mt-1 text-[15px] text-white/75">See how old it really is, and the small things that make its job easier. About 10 minutes, on your phone.</p>
              <Link href="/check" className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#FFD166] text-[15px] font-bold whitespace-nowrap text-[#10221D]">
                Check my heart age <Icon name="arrowRight" size={18} strokeWidth={2.4} />
              </Link>
            </div>
          </>
        ) : (
          <div className="flex aspect-[9/16] w-full max-w-[340px] flex-col items-center justify-center gap-3 rounded-[24px] border-2 border-dashed border-line p-8 text-center text-muted">
            <Icon name="heart" size={40} strokeWidth={2} className="text-[#D9452B]" />
            <p className="font-semibold text-ink">Your card appears here</p>
            <p className="text-[14px]">Pick your date of birth and tap Show my numbers.</p>
          </div>
        )}
      </div>
    </div>
  );
}
