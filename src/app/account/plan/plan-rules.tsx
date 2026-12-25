"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { GOAL_ORDER, GOALS, hasPrefs, KEEP_ORDER, KEEPS, MAX_GOALS, whyLabel, WHYS, type GoalKey, type Keep, type Prefs, type WhyKey } from "@/lib/rules";

const chip = (on: boolean) =>
  `inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-left text-[14px] font-semibold transition-colors ${on ? "border-[#161B22] bg-[#161B22] text-white" : "border-[#161B22]/15 bg-white text-[#161B22] hover:border-[#161B22]/40"}`;

/**
 * "Your plan, your rules". People pick what they're keeping (we never ask them to give it up)
 * and their own reason for looking after their health, which we show back to them.
 */
export function PlanRules({ prefs, suggested = [] }: { prefs: Prefs | null; /** Goals that match their check. */ suggested?: GoalKey[] }) {
  const router = useRouter();
  const set = hasPrefs(prefs);
  const [editing, setEditing] = useState(!set);
  const [goals, setGoals] = useState<GoalKey[]>(prefs?.goals.length ? prefs.goals : suggested.slice(0, MAX_GOALS));
  const [keep, setKeep] = useState<Keep[]>(prefs?.keep ?? []);
  const [why, setWhy] = useState<Prefs["why"]>(prefs?.why ?? null);
  const [own, setOwn] = useState(prefs?.whyText ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid = goals.length > 0 && why !== null && (why !== "own" || own.trim().length > 1);

  async function save() {
    setBusy(true);
    setError(null);
    const r = await fetch("/api/prefs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ goals, keep, why, whyText: why === "own" ? own : null }) }).catch(() => null);
    setBusy(false);
    if (!r?.ok) { setError((await r?.json().catch(() => null))?.error ?? "That didn't save. Please try again."); return; }
    setEditing(false);
    router.refresh();
  }

  if (!editing && set) {
    const reason = whyLabel(prefs);
    return (
      <section aria-labelledby="your-rules" className="mb-8 rounded-[28px] bg-[#161B22] p-5 text-white sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <p id="your-rules" className="text-[12px] font-bold tracking-[0.08em] text-[#FFD166] uppercase">Your plan, your rules</p>
          <button type="button" onClick={() => setEditing(true)} className="-mt-1 shrink-0 rounded-full bg-white/10 px-3.5 py-1.5 text-[12.5px] font-semibold whitespace-nowrap hover:bg-white/20">Change</button>
        </div>
        {reason && (
          <>
            <p className="mt-2 text-[13px] text-white/60">You&apos;re doing this to</p>
            <p className="font-display text-[24.5px] leading-tight font-bold">{reason}</p>
          </>
        )}
        {prefs!.goals.length > 0 && (
          <div className="mt-4">
            <p className="text-[13px] text-white/70">Working on</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {prefs!.goals.map((g) => <li key={g} className="flex items-center gap-1.5 rounded-full bg-[#FFD166] px-3 py-1.5 text-[13px] font-bold text-[#161B22]"><Icon name={GOALS[g].icon} size={15} strokeWidth={2.4} />{GOALS[g].label}</li>)}
            </ul>
          </div>
        )}
        {prefs!.keep.length > 0 ? (
          <div className="mt-4">
            <p className="text-[13px] text-white/70">You&apos;re keeping these, and we&apos;ll never ask you to give them up:</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {prefs!.keep.map((k) => <li key={k} className="rounded-full bg-white/10 px-3 py-1.5 text-[13px] font-semibold">{KEEPS[k].label}</li>)}
            </ul>
          </div>
        ) : (
          <p className="mt-4 text-[13px] text-white/70">You&apos;re open to trying anything. We&apos;ll still keep every step small.</p>
        )}
      </section>
    );
  }

  return (
    <section aria-labelledby="your-rules" className="mb-8 rounded-[28px] bg-[#F4EFE6] p-5 text-[#161B22] sm:p-7">
      <p id="your-rules" className="text-[12px] font-bold tracking-[0.08em] text-[#D9452B] uppercase">Your plan, your rules</p>
      <h2 className="mt-2 font-display text-[26.5px] leading-[1.1] font-bold">Keep the life you enjoy.</h2>
      <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-[#161B22]/80">Nobody wants a plan that takes the fun out of life. Pick what you want to work on, tell us what you&apos;re keeping, and we&apos;ll never ask you to give it up. We&apos;ll find small swaps around it instead.</p>

      <h3 className="mt-6 text-[15.5px] font-bold">1. What do you want to work on?</h3>
      <p className="text-[13px] text-[#161B22]/65">Pick up to {MAX_GOALS}. Your daily cards will come from these.</p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Your goals">
        {GOAL_ORDER.map((g) => {
          const on = goals.includes(g), full = !on && goals.length >= MAX_GOALS;
          return (
            <button key={g} type="button" aria-pressed={on} disabled={full} onClick={() => setGoals(on ? goals.filter((x) => x !== g) : [...goals, g])} className={`${chip(on)} disabled:opacity-40`}>
              <Icon name={on ? "check" : GOALS[g].icon} size={15} strokeWidth={on ? 3 : 2.2} />{GOALS[g].label}
              {suggested.includes(g) && <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${on ? "bg-[#FFD166] text-[#161B22]" : "bg-[#D9452B]/10 text-[#D9452B]"}`}>From your check</span>}
            </button>
          );
        })}
      </div>

      <h3 className="mt-7 text-[15.5px] font-bold">2. What are you keeping?</h3>
      <p className="text-[13px] text-[#161B22]/65">Tap any. You can change this later.</p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="What you're keeping">
        {KEEP_ORDER.map((k) => {
          const on = keep.includes(k);
          return (
            <button key={k} type="button" aria-pressed={on} onClick={() => setKeep(on ? keep.filter((x) => x !== k) : [...keep, k])} className={chip(on)}>
              {on && <Icon name="check" size={15} strokeWidth={3} />}{KEEPS[k].label}
            </button>
          );
        })}
      </div>

      <h3 className="mt-7 text-[15.5px] font-bold">3. What do you want to be around for?</h3>
      <p className="text-[13px] text-[#161B22]/65">Pick the one that matters most. We&apos;ll keep it in front of you.</p>
      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Your reason">
        {(Object.keys(WHYS) as WhyKey[]).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={why === k} onClick={() => setWhy(k)} className={chip(why === k)}>
            {why === k && <Icon name="check" size={15} strokeWidth={3} />}{WHYS[k]}
          </button>
        ))}
        <button type="button" role="radio" aria-checked={why === "own"} onClick={() => setWhy("own")} className={chip(why === "own")}>
          {why === "own" && <Icon name="check" size={15} strokeWidth={3} />}Something else
        </button>
      </div>
      {why === "own" && (
        <label className="mt-3 block max-w-md">
          <span className="text-[13px] font-semibold">In a few words</span>
          <input value={own} onChange={(e) => setOwn(e.target.value.slice(0, 60))} maxLength={60} placeholder="e.g. Dance at my daughter's wedding" autoFocus
            className="mt-1 min-h-[48px] w-full rounded-2xl border border-[#161B22]/20 bg-white px-4 text-base focus:border-[#161B22] focus:outline-none" />
        </label>
      )}

      {error && <p className="mt-4 text-[13px] font-semibold text-[#D9452B]" role="alert">{error}</p>}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={!valid || busy}
          className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#161B22] px-6 text-[15px] font-bold whitespace-nowrap text-white disabled:opacity-40">
          {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" /> : <Icon name="check" size={18} strokeWidth={3} />}
          Save my rules
        </button>
        {set && <button type="button" onClick={() => setEditing(false)} className="h-12 rounded-full px-4 text-[14px] font-semibold whitespace-nowrap text-[#161B22]/70 hover:text-[#161B22]">Cancel</button>}
      </div>
    </section>
  );
}
