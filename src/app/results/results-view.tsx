"use client";
import { monthsText } from "@/lib/plan/perks";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { EXTENDED_MIN_AGE } from "@/config/site";
import { CONSENT_TEXT } from "@/lib/consent";
import { Icon } from "@/components/icons";
import { IllustrationCard } from "@/components/illustrations";
import { LinkIcon } from "@/components/buttons";
import { Button, ButtonLink, Field, inputCls, Notice, ResultCard, STATUS_STYLE, StatusLabel } from "@/components/ui";
import { SupportScreen } from "@/components/support-screen";
import { BodyMap } from "@/components/body-map";
import { WellbeingHero } from "@/components/score-widgets";
import { NumbersShare } from "@/components/numbers-share";
import { SummaryVideo } from "@/components/video/summary-video";
import { Paywall } from "./paywall";
import { trackCheck } from "@/lib/track";
import { consultsOn, HELP, perkText } from "@/lib/help";
import { LoginForm } from "@/app/login/login-form";
import type { Discount } from "@/lib/plan/perks";
import { Steps } from "@/components/steps";
import { isComplete } from "@/lib/questions";
import { sectionStates } from "@/lib/sections";
import { CHAPTERS } from "@/lib/chapters";
import { computeResults, displayValue, type Results } from "@/lib/scoring/results";
import { loadMe, loadPrefill, loadProgress, loadSaved, rememberMe, saveSaved, type Progress, type SavedScreening } from "@/lib/storage";

export type Offer = { price: number; months: number; perk: string; discount: Discount | null; consult: number | null; bioAge?: number | null };

export function ResultsView({ offer, signedInEmail = null }: { offer: Offer; signedInEmail?: string | null }) {
  const [progress, setProgress] = useState<Progress | null | undefined>(undefined);
  const [saved, setSaved] = useState<SavedScreening | null>(null);
  const [emailed, setEmailed] = useState(false);
  /** No database or payments in this copy of the site: show results without saving or paying. */
  const [offline, setOffline] = useState(false);
  const [confirming, setConfirming] = useState(false);
  /** Tapped "Unlock" on the locked preview: now ask for their email and agreement. */
  const [gate, setGate] = useState(false);
  const [autoPay, setAutoPay] = useState(false);

  useEffect(() => {
    const p = loadProgress();
    const s = loadSaved();
    /* eslint-disable react-hooks/set-state-in-effect -- reading browser storage after mount */
    setProgress(p);
    setSaved(s);
    const current = !!(p && s && s.savedAt >= p.startedAt);
    if (current) setEmailed(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (!current || s!.paid) return;
    // Back from Paystack (?reference=…), or check whether it's already been paid (e.g. the webhook got there first).
    const ref = new URLSearchParams(location.search).get("reference");
    setConfirming(true);
    fetch("/api/check/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(ref ? { reference: ref } : { screeningId: s!.screeningId, ownerToken: s!.ownerToken }) })
      .then((r) => r.json()).catch(() => ({}))
      .then((d: { paid?: boolean; screeningId?: string | null; accountCreated?: boolean; covered?: boolean }) => {
        if (d.paid && (!d.screeningId || d.screeningId === s!.screeningId)) {
          const next = { ...s!, paid: true, covered: !!d.covered || s!.covered, accountNew: !!d.accountCreated || s!.accountNew };
          saveSaved(next);
          setSaved(next);
        }
        if (ref) history.replaceState(null, "", "/results");
        setConfirming(false);
      });
  }, []);

  const results = useMemo(() => (progress && isComplete(progress.answers) ? computeResults(progress.answers) : null), [progress]);

  // Anonymous drop-off report: which step of the results this attempt reached.
  const sid = progress?.sessionId;
  const stage = !progress || !results ? null : !emailed && !offline ? null : !offline && saved && !saved.paid ? "paywall" : "unlocked";
  useEffect(() => {
    if (sid && emailed) trackCheck(sid, "emailed");
  }, [sid, emailed]);
  useEffect(() => {
    if (sid && stage) trackCheck(sid, stage);
  }, [sid, stage]);

  if (progress === undefined) return <div className="min-h-[70vh]" aria-busy="true" />;
  if (!progress || !results) {
    return (
      <div className="mx-auto w-full max-w-[430px] px-6 pt-10">
        <IllustrationCard name="checklist" />
        <h1 className="mt-5 text-[27px]">Let&apos;s finish your check first</h1>
        <p className="mt-2 text-muted">{progress ? `${sectionStates(progress.answers).filter((x) => x.done).length} of ${CHAPTERS.length} sections done. Answer the rest, one at a time, and your results will appear here.` : "Answer the questions and your results will appear here."}</p>
        <ButtonLink href="/check" className="mt-6 w-full" iconRight="arrowRight">{progress ? "Carry on" : "Let's start"}</ButtonLink>
      </div>
    );
  }

  if (!emailed && !offline) {
    // Locked results first. Email and agreement come only once they choose to unlock.
    if (!signedInEmail && !gate) {
      return <Paywall results={results} answers={progress.answers} saved={null} offer={offer} confirming={false} onOffline={() => setOffline(true)}
        onSaved={() => {}} onUnlock={() => { setGate(true); window.scrollTo({ top: 0 }); }} />;
    }
    return (
      <EmailGate
        progress={progress}
        signedInEmail={signedInEmail}
        onBack={() => { setGate(false); window.scrollTo({ top: 0 }); }}
        onDone={(s) => {
          if (s) {
            saveSaved(s);
            setSaved(s);
            setEmailed(true);
            if (!signedInEmail) setAutoPay(true);
          } else setOffline(true);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }
  if (!offline && saved && !saved.paid) {
    return <Paywall results={results} answers={progress.answers} saved={saved} offer={offer} confirming={confirming} autoPay={autoPay} onOffline={() => setOffline(true)}
      onSaved={(s) => { saveSaved(s); setSaved(s); window.scrollTo({ top: 0 }); }} />;
  }
  return <Reveal results={results} answers={progress.answers} name={progress.name ?? ""} saved={offline ? null : saved} offer={offer} signedIn={!!signedInEmail} />;
}

/* ------------------------------------------------------------------ Email + consent */

/**
 * Where to send the results. Logged-in people aren't asked again: their results go straight to their
 * account email (they agreed to the privacy notice when they made the account).
 */
function EmailGate({ progress, onDone, onBack, signedInEmail }: { progress: Progress; onDone: (s: SavedScreening | null) => void; onBack: () => void; signedInEmail: string | null }) {
  const prior = typeof window !== "undefined" ? loadSaved() : null;
  const pre = typeof window !== "undefined" ? loadPrefill() : null;
  const me = typeof window !== "undefined" ? loadMe() : null;
  const [email, setEmail] = useState(pre?.email ?? prior?.email ?? me?.email ?? "");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  async function submit(to = email.trim(), agreed = consent) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to) || !agreed) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/results", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: to, consent: true, answers: progress.answers }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.screeningId) {
        rememberMe({ email: to });
        onDone({
          screeningId: data.screeningId, ownerToken: data.ownerToken, email: to, savedAt: new Date().toISOString(),
          ...(data.paid ? { paid: true, covered: !!data.covered, accountNew: !!data.accountNew } : data.memberUntil ? { memberUntil: data.memberUntil as string, hasPassword: !!data.hasPassword } : {}),
        });
      } else if (res.status === 503) {
        // Backend not connected yet (e.g. a preview): still show results, nothing stored.
        onDone(null);
      } else {
        setError(data.error || "We couldn't save your results just now. You can still see them.");
        setBusy(false);
      }
    } catch {
      setError("You seem to be offline. You can still see your results, and we'll email them next time.");
      setBusy(false);
    }
  }

  // Logged in: save straight to the account, no questions.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- start saving once, for logged-in people
    if (signedInEmail) submit(signedInEmail, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once
  }, [signedInEmail]);
  if (signedInEmail) {
    return (
      <div className="mx-auto flex min-h-[60vh] w-full max-w-[460px] flex-col items-center justify-center px-5 text-center">
        {!error ? (
          <>
            <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-primary border-t-transparent" aria-hidden="true" />
            <p className="mt-4 text-[17px] font-semibold">Saving to your account…</p>
            <p className="mt-1 text-[15px] text-muted">Your results will be sent to {signedInEmail}.</p>
          </>
        ) : (
          <>
            <p className="text-[17px] font-semibold">{error}</p>
            <Button className="mt-5 w-full" onClick={() => submit(signedInEmail, true)}>Try again</Button>
            <Button variant="secondary" className="mt-3 w-full" onClick={() => onDone(null)}>Just show my results</Button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[460px] px-5 pt-4">
      <button type="button" onClick={onBack} className="-ml-2 flex h-10 items-center gap-1.5 rounded-full px-2 text-sm font-semibold whitespace-nowrap text-muted hover:text-ink">
        <Icon name="arrowLeft" size={16} strokeWidth={2.2} /> Back to my results
      </button>
      <IllustrationCard name="checklist" compact />
      <h1 className="mt-5 text-[26px] leading-[1.15] font-semibold">Where should we send your results?</h1>
      <p className="mt-2 text-[15px] text-muted">We&apos;ll email you a copy to keep and save them to your account. Then it&apos;s on to secure payment with Paystack.</p>
      <Steps
        className="mt-5"
        busy={busy}
        error={error}
        submitLabel="Continue to payment"
        onSubmit={() => submit()}
        steps={[
          {
            key: "email", title: "Your email", valid: emailOk,
            content: <Field id="email" label="Email address"><input id="email" type="email" autoComplete="email" autoFocus className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-invalid={email !== "" && !emailOk} /></Field>,
          },
          {
            key: "consent", title: "Your privacy", valid: consent,
            content: (
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 accent-primary" />
                <span className="text-sm leading-5">
                  {CONSENT_TEXT}{" "}
                  <Link href="/privacy" target="_blank" className="underline">Privacy notice</Link>
                </span>
              </label>
            ),
          },
        ]}
      />
      {error && <Button variant="secondary" className="mt-3 w-full" onClick={() => onDone(null)}>Just show my results</Button>}
    </div>
  );
}

/* ------------------------------------------------------------------ The reveal */

function Reveal({ results, answers, name, saved, offer, signedIn }: { results: Results; answers: Progress["answers"]; name: string; saved: SavedScreening | null; offer: Offer; signedIn: boolean }) {
  const reduce = useReducedMotion();
  const [support, setSupport] = useState(results.selfHarmFlag);
  const heart = results.heart;
  const target = heart ? heart.heartAge.value : 0;
  const [n, setN] = useState(reduce || !heart ? target : Math.max(18, target - 20));

  useEffect(() => {
    if (reduce || !heart) return;
    const c = animate(Math.max(18, target - 20), target, { duration: 1.4, delay: 0.5, ease: "easeOut", onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [reduce, heart, target]);

  const diff = heart && heart.heartAge.kind === "exact" ? heart.heartAge.value - results.age : 0;
  const testCard = results.cards.find((c) => c.next.kind === "test");
  const cardDelay = (i: number) => (reduce ? 0 : 1.6 + i * 0.15);
  const counts = { good: 0, check: 0, act: 0 };
  results.cards.forEach((c) => counts[c.status]++);

  return (
    <div className="mx-auto w-full max-w-[460px] px-5 pt-1 md:max-w-3xl">
      {support && <SupportScreen onClose={() => setSupport(false)} />}
      <ResultsMenu results={results} signedIn={signedIn} paidNotSignedIn={!!saved?.paid && !signedIn} />

      {saved?.paid && signedIn && (
        <section className="mt-4 flex flex-col gap-3 rounded-[var(--radius-xl)] bg-[#FFD166] p-5 text-[#161B22]" aria-label="Your plan">
          <p className="flex items-center gap-2 text-[13px] font-bold tracking-[0.06em] uppercase"><Icon name="check" size={16} strokeWidth={3} /> {saved.covered ? "Free with your plan" : "Payment received"}</p>
          <h2 className="font-display text-[24px] leading-tight font-bold">{saved.covered ? "Your results are saved" : "Next: set up your plan"}</h2>
          <p className="text-[15px] text-[#161B22]/80">{saved.covered
            ? "Your plan is still running, so this check cost nothing. Have a look at your results, then see today's cards."
            : <>Pick what you want to work on and what you&apos;re keeping, and we&apos;ll make your daily cards around it{offer.perk ? `. You also get ${perkText(offer.perk)} while it's active` : ""}.</>}</p>
          <ButtonLink href="/account/plan" icon="target">{saved.covered ? "Open my plan" : "Choose my goals"}</ButtonLink>
        </section>
      )}
      {saved?.paid && !signedIn && (
        <section className="mt-4 rounded-[var(--radius-xl)] border border-primary/30 bg-primary-soft p-5" aria-labelledby="setup-login">
          <p className="flex items-center gap-2 text-[13px] font-semibold tracking-[0.06em] text-primary uppercase"><Icon name="check" size={16} strokeWidth={3} /> Payment received</p>
          <h2 id="setup-login" className="mt-1 text-[22px] leading-tight font-semibold">Set up your login</h2>
          <p className="mt-1 text-[15px] text-ink/80">
            Your results and {offer.months}-month plan are saved to your account{offer.perk ? `, with ${perkText(offer.perk)}` : ""}. We&apos;ll email you a code, then you choose a password. Next, you&apos;ll choose your goals.
          </p>
          <div className="-mt-2"><LoginForm next="/account/plan" presetEmail={saved.email} /></div>
        </section>
      )}

      {/* A short narrated video of these results, drawn live from them */}
      <SummaryVideo results={results} className="mt-4" />

      {/* Headline: wellbeing (WHO-5), valid at every age */}
      {results.wellbeing && <div className="mt-4"><WellbeingHero w={results.wellbeing} /></div>}

      {/* Hero: heart age */}
      <motion.section
        initial={reduce ? false : { opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
        className="relative mt-4 flex flex-col items-center overflow-hidden rounded-[var(--radius-xl)] bg-ink px-5 pt-6 pb-6 text-white shadow-[var(--shadow-lg)]"
        aria-labelledby="heart-title"
      >
        {!reduce && (
          <>
            <span className="drift absolute top-[120px] left-[34px] h-2.5 w-2.5 rounded-[3px] bg-sun" />
            <span className="drift absolute top-[90px] right-[40px] h-2 w-2 rounded-full bg-lavender [animation-delay:.8s]" />
            <span className="drift absolute top-[60px] left-[70px] h-[7px] w-[7px] rounded-full bg-[#2FB67C] [animation-delay:1.5s]" />
            <span className="drift absolute top-[150px] right-[66px] h-[9px] w-[9px] rounded-[3px] bg-coral [animation-delay:.4s]" />
          </>
        )}
        {heart ? (
          <>
            <h1 id="heart-title" className="font-body text-[13px] font-semibold tracking-[0.08em] text-white/65 uppercase">Your heart age</h1>
            <div className="relative mt-2 h-[134px] w-[150px]">
              <div className="absolute top-[18px] left-[25px] h-[100px] w-[100px]">
                <div className="ring" />
                <div className="ring ring2" />
              </div>
              <div className="beat-loop absolute inset-0">
                <svg width="150" height="134" viewBox="0 0 150 134" aria-hidden="true"><path d="M75 128 C26 96 6 70 12 44 C18 18 50 8 75 34 C100 8 132 18 138 44 C144 70 124 96 75 128 Z" fill="#FF7A59" /></svg>
              </div>
              <div className="absolute inset-0 flex items-center justify-center pb-2.5 font-display text-[54px] font-bold text-ink tabular" aria-live="polite">
                {heart.heartAge.kind === "below" ? "<" : heart.heartAge.kind === "above" ? ">" : ""}
                {n}
              </div>
            </div>
            <p className="mt-2.5 text-center text-base leading-snug font-medium">
              {heart.heartAge.kind === "below" ? (
                <>You&apos;re {results.age}, and your heart is working <span className="text-sun">younger than {heart.heartAge.value}</span>. Lovely.</>
              ) : diff > 0 ? (
                <>You&apos;re {results.age}, but your heart is working like it&apos;s <span className="text-sun">{diff} {diff === 1 ? "year" : "years"} older</span>. The good news: this can come down.</>
              ) : diff < 0 ? (
                <>You&apos;re {results.age}, and your heart is working like it&apos;s <span className="text-sun">{-diff} {diff === -1 ? "year" : "years"} younger</span>. Keep it up!</>
              ) : (
                <>You&apos;re {results.age}, and your heart is working <span className="text-sun">right on track</span>.</>
              )}
            </p>
            <p className="mt-3 rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold">10-year heart attack or stroke risk: {heart.riskPercent}%</p>
            {heart.earlyEstimate ? (
              <p className="mt-2 text-center text-xs font-medium text-white/65">
                <span className="mr-1 rounded-full bg-sun px-2 py-0.5 text-ink">Early estimate</span>
                The WHO risk charts were tested on people aged 40 and over, so treat this as a rough guide. Not a diagnosis.
              </p>
            ) : (
              <p className="mt-2 text-center text-xs font-medium text-white/65">Estimate based on WHO 2019 risk charts. Not a diagnosis.</p>
            )}
          </>
        ) : (
          <>
            <h1 id="heart-title" className="font-body text-[13px] font-semibold tracking-[0.08em] text-white/65 uppercase">Your results are ready</h1>
            <p className="mt-3 text-center font-display text-[40px] leading-[1.05] font-semibold">
              {counts.good} looking good
              {counts.check + counts.act > 0 && <span className="block text-[28px] text-sun">{counts.check + counts.act} to look at</span>}
            </p>
            {results.age < EXTENDED_MIN_AGE && !results.cards.some((c) => c.id === "heart") ? (
              <div className="mt-4 flex w-full max-w-sm items-start gap-3 rounded-[var(--radius-lg)] bg-white/10 p-4 text-left">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-coral/90"><Icon name="heart" size={20} strokeWidth={2.2} /></span>
                <div>
                  <p className="font-semibold">Heart age: not calculated</p>
                  <p className="mt-0.5 text-[14px] leading-snug text-white/75">Heart age starts at {EXTENDED_MIN_AGE}. The WHO heart model wasn&apos;t built for people under {EXTENDED_MIN_AGE}, so any number would be a guess. Your other results below still count.</p>
                </div>
              </div>
            ) : (
              results.heartNote && <p className="mt-3 text-center text-[15px] leading-snug font-medium">{results.heartNote}</p>
            )}
            {results.cards.find((c) => c.id === "heart")?.next.kind === "test" && (
              <ButtonLink href="/home-tests?test=bp-check" className="mt-4" icon="home">Book a BP check</ButtonLink>
            )}
          </>
        )}
      </motion.section>

      {/* Compact grid of cards */}
      <section id="summary" className="mt-3.5 scroll-mt-4" aria-label="Summary">
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
          {results.cards.map((c, i) => (
            <motion.a
              href={`#card-${c.id}`}
              key={c.id}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: cardDelay(i), duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
              className="flex flex-col items-start gap-1.5 rounded-[var(--radius-lg)] border border-line bg-surface px-3.5 py-3 transition-shadow hover:shadow-[var(--shadow-md)]"
            >
              <StatusLabel status={c.status} />
              <span className="text-[13px] text-muted">{c.topic}</span>
              <span className="font-display text-[18px] leading-[22px] font-semibold">{displayValue(c)}</span>
            </motion.a>
          ))}
        </div>
      </section>

      {/* Body map */}
      <section className="mt-8 rounded-[var(--radius-xl)] border border-line bg-surface p-5 md:p-8" aria-labelledby="bodymap">
        <h2 id="bodymap" className="scroll-mt-4 text-2xl font-semibold">Your body map</h2>
        <p className="mt-1 text-[15px] text-muted">Tap a point to see your result there and how to improve it.</p>
        <div className="mt-6">
          <BodyMap mode="results"
            results={Object.fromEntries(results.cards.map((c) => [c.id, { status: c.status, value: displayValue(c), summary: c.summary }]))} />
        </div>
      </section>

      {/* Main actions */}
      <motion.section initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: cardDelay(results.cards.length) }} className="mt-6 flex flex-col gap-3.5">
        <ButtonLink href="/doctor?type=results-review" icon={HELP.icon}>{consultsOn ? "Get help from a doctor" : HELP.label}</ButtonLink>
        {testCard && testCard.next.kind === "test" && (
          <ButtonLink href={`/home-tests?test=${testCard.next.testCode}`} variant="secondary" icon="home">{testCard.next.label}</ButtonLink>
        )}
        {saved?.covered ? (
          <Notice tone="good">Saved to your account, so you can compare with your last check.</Notice>
        ) : saved ? (
          <Notice tone="good">We&apos;ve emailed a copy to {saved.email}.</Notice>
        ) : (
          <Notice>Your results weren&apos;t saved this time, so no email was sent.</Notice>
        )}
      </motion.section>

      {/* Details */}
      <section className="mt-8" aria-labelledby="details">
        <h2 id="details" className="scroll-mt-4 text-2xl font-semibold">Your results in detail</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {results.cards.map((c) => (
            <div key={c.id} id={`card-${c.id}`} className="scroll-mt-4">
              <ResultCard card={c} />
            </div>
          ))}
        </div>
      </section>

      {/* Prevention checklist */}
      <section className="mt-8" aria-labelledby="due">
        <h2 id="due" className="scroll-mt-4 text-2xl font-semibold">Check-ups you&apos;re due for</h2>
        <p className="mt-1 text-sm font-medium text-subtle">Based on your age, sex and family history. No score, just reminders.</p>
        <ul className="mt-3 flex flex-col gap-2.5">
          {results.reminders.map((r) => (
            <li key={r.id} className={`flex items-start gap-3 rounded-[var(--radius-lg)] border p-4 ${r.urgent ? "border-act-text/40 bg-act-bg" : "border-line bg-surface"}`}>
              <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${r.done ? "bg-primary text-white" : "border border-line-strong"}`}>
                {r.done ? <Icon name="check" size={16} strokeWidth={3.2} /> : <span className="sr-only">Not done</span>}
              </span>
              <div className="flex-1">
                <p className="font-semibold">{r.title} {r.done && <span className="text-sm text-good-text">· Done</span>}</p>
                <p className="text-sm leading-5 text-muted">{r.detail}</p>
                <p className="text-xs font-medium text-subtle">Source: {r.source}</p>
                {!r.done && r.testCode && (
                  <Link href={`/home-tests?test=${r.testCode}`} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Arrange it at home <Icon name="arrowRight" size={14} /></Link>
                )}
                {!r.done && !r.testCode && r.href && (
                  <Link href={r.href} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Talk to our team <Icon name="arrowRight" size={14} /></Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* The shareable part: their body in numbers. Never age, a risk or a result. */}
      <div className="mt-8"><NumbersShare answers={answers} name={name} /></div>

      <section className="mt-8 rounded-[var(--radius-xl)] bg-primary-soft p-5">
        <h2 className="text-2xl font-semibold">Keep track over time</h2>
        <p className="mt-1 text-[15px] text-muted">Your results are saved to your account. Check again in {monthsText(offer.months)} to see how your scores change.</p>
        <ButtonLink href="/account" variant="secondary" icon="user" className="mt-4 w-full">Go to my dashboard</ButtonLink>
      </section>

      <p className="mt-8 text-center text-xs font-medium text-subtle">
        Every result is an estimate, not a diagnosis. Each card names the tool it&apos;s based on. If you feel unwell, talk to a doctor.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ Menu */

/**
 * A sticky bar with a menu button, so the long results page is easy to move around, including
 * for people who've paid but aren't logged in yet (they have no dashboard menu).
 */
function ResultsMenu({ results, signedIn, paidNotSignedIn }: { results: Results; signedIn: boolean; paidNotSignedIn: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [open]);
  const sections: [string, string][] = [["#summary", "Summary"], ["#bodymap", "Body map"], ["#details", "Your results in detail"], ["#due", "Check-ups you're due for"], ["#share", "Share your numbers"]];
  const go = () => setOpen(false);
  const row = "flex min-h-[48px] items-center justify-between gap-3 rounded-2xl px-4 text-[16px] font-semibold transition-colors hover:bg-surface-2 active:bg-line";
  return (
    <>
      <div className="sticky top-0 z-30 -mx-5 flex h-14 items-center justify-between gap-2 bg-ground/95 px-5 backdrop-blur">
        <Link href={signedIn ? "/account" : "/"} className="-ml-2 flex h-10 items-center gap-1.5 rounded-full px-2 text-sm font-semibold whitespace-nowrap text-muted hover:text-ink">
          <Icon name="arrowLeft" size={16} strokeWidth={2.2} /> {signedIn ? "Dashboard" : "Home"}
        </Link>
        <span className="font-display text-lg font-semibold whitespace-nowrap">Your results</span>
        <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="results-menu" aria-label="Menu"
          className="flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm font-semibold whitespace-nowrap transition hover:bg-surface-2 active:scale-95 active:bg-line">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          Menu
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Results menu">
          <button type="button" className="absolute inset-0 bg-ink/40" onClick={go} aria-label="Close menu" />
          <nav id="results-menu" className="absolute top-0 right-0 flex h-full w-[86%] max-w-[360px] flex-col overflow-y-auto bg-surface p-4 shadow-[var(--shadow-lg)]">
            <div className="flex items-center justify-between px-2 pb-2">
              <p className="font-display text-xl font-bold">Your results</p>
              <button type="button" onClick={go} className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-surface-2 active:scale-95 active:bg-line" aria-label="Close menu"><Icon name="close" size={20} strokeWidth={2.2} /></button>
            </div>
            <ul className="flex flex-col">
              {sections.map(([href, label]) => <li key={href}><a href={href} onClick={go} className={row}>{label}<Icon name="arrowRight" size={16} strokeWidth={2.2} className="text-subtle" /></a></li>)}
            </ul>
            <p className="mt-4 px-4 text-[12px] font-bold tracking-[0.08em] text-subtle uppercase">Each result</p>
            <ul className="mt-1 flex flex-col">
              {results.cards.map((c) => (
                <li key={c.id}><a href={`#card-${c.id}`} onClick={go} className={`${row} text-[15px] font-medium`}>
                  <span className="flex min-w-0 items-center gap-2.5"><span className={`h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_STYLE[c.status].dot}`} aria-hidden="true" />{c.topic}</span>
                  <span className="shrink-0 text-[13px] whitespace-nowrap text-muted">{displayValue(c)}</span>
                </a></li>
              ))}
            </ul>
            <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
              {paidNotSignedIn && <a href="#setup-login" onClick={go} className={`${row} bg-primary-soft text-primary`}>Set up your login<Icon name="arrowRight" size={16} strokeWidth={2.2} /></a>}
              {signedIn && <Link href="/account/plan" className={row}>My plan<LinkIcon name="target" size={18} strokeWidth={2.2} className="text-primary" /></Link>}
              <Link href="/check" className={row}>Change my answers<LinkIcon name="edit" size={18} strokeWidth={2.2} className="text-primary" /></Link>
              <Link href="/doctor?type=results-review" className={row}>{HELP.label}<LinkIcon name={HELP.icon} size={18} strokeWidth={2.2} className="text-primary" /></Link>
              <Link href={signedIn ? "/account" : "/"} className={row}>{signedIn ? "My dashboard" : "Poveon home"}<LinkIcon name="home" size={18} strokeWidth={2.2} className="text-primary" /></Link>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
