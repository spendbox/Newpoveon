export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { Notice } from "@/components/ui";
import { activeHomeTests, type HomeTest } from "@/lib/home-tests";
import { myBioAges } from "@/lib/bioage/server";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../data";
import { NoChecksYet, PageHead } from "../panels";

export const metadata: Metadata = { title: "Tests", robots: { index: false } };

const naira = (n: number | null) => (n == null ? null : `₦${n.toLocaleString("en-NG")}`);

/** Tests: what you are due for, what to do before one, and what you can order. */
export default async function Page() {
  if (!supabaseConfigured()) redirect("/account");
  const [{ history }, tests, bio] = await Promise.all([getAccount(), activeHomeTests().catch(() => [] as HomeTest[]), myBioAges().catch(() => [])]);
  const latest = history[0];
  const byCode = new Map(tests.map((t) => [t.code, t]));
  const due = latest?.results.reminders.filter((r) => !r.done) ?? [];
  const done = latest?.results.reminders.filter((r) => r.done) ?? [];
  const lab = due.filter((r) => r.testCode);
  const clinic = due.filter((r) => !r.testCode);
  const shown = new Set(lab.map((r) => r.testCode));
  const more = tests.filter((t) => t.featured && !shown.has(t.code)).slice(0, 4);

  return (
    <>
      <PageHead eyebrow="My health" title="Tests" sub="The tests worth doing for you, why, and how to get them done. We collect the sample at your home, or you visit a partner lab." />
      {!latest ? <NoChecksYet /> : (
        <div className="flex flex-col gap-9">
          <section aria-labelledby="due">
            <h2 id="due" className="text-xl font-semibold">Worth doing now{lab.length > 0 && <span className="ml-2 text-[15px] font-semibold text-subtle">{lab.length}</span>}</h2>
            {lab.length === 0 ? <div className="mt-3"><Notice tone="good">You are up to date with every blood test we track for you.</Notice></div> : (
              <ul className="mt-3 grid gap-3 md:grid-cols-2">
                {lab.map((r) => {
                  const t = r.testCode ? byCode.get(r.testCode) : undefined;
                  return (
                    <li key={r.id} className={`flex flex-col rounded-[var(--radius-xl)] border p-4 ${r.urgent ? "border-act-text/40 bg-act-bg" : "border-line bg-surface"}`}>
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-primary-soft text-primary"><Icon name="flask" size={20} strokeWidth={2.2} /></span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[17px] leading-snug font-semibold">{r.title}</p>
                          <p className="mt-0.5 text-[15px] leading-snug text-muted">{r.detail}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-subtle">
                        {t && naira(t.price_naira) && <span><b className="text-ink">{naira(t.price_naira)}</b></span>}
                        {t?.fasting && <span>Fasting needed</span>}
                        {t?.sample && <span>Sample: {t.sample}</span>}
                        {t?.turnaround && <span>Results in {t.turnaround}</span>}
                      </div>
                      <p className="mt-1 text-[12px] text-subtle">Source: {r.source}</p>
                      <Link href={`/home-tests?test=${r.testCode}`} className="mt-3 inline-flex min-h-[44px] items-center justify-center gap-1.5 self-start rounded-full bg-ink px-5 text-[15px] font-semibold text-white">Arrange this test <Icon name="arrowRight" size={16} strokeWidth={2.4} /></Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {clinic.length > 0 && (
            <section aria-labelledby="clinic">
              <h2 id="clinic" className="text-xl font-semibold">Checks done at a clinic</h2>
              <p className="mt-1 text-[14px] text-muted">These need a health worker or a scan, so we help you find where to go.</p>
              <ul className="mt-3 grid gap-3 md:grid-cols-2">
                {clinic.map((r) => (
                  <li key={r.id} className={`rounded-[var(--radius-xl)] border p-4 ${r.urgent ? "border-act-text/40 bg-act-bg" : "border-line bg-surface"}`}>
                    <p className="text-[17px] font-semibold">{r.title}</p>
                    <p className="mt-0.5 text-[15px] leading-snug text-muted">{r.detail}</p>
                    <p className="mt-1 text-[12px] text-subtle">Source: {r.source}</p>
                    {r.href && <Link href={r.href} className="mt-2 inline-flex items-center gap-1 text-[15px] font-semibold text-primary hover:underline">Talk to our team <Icon name="arrowRight" size={14} /></Link>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="bio">
            <h2 id="bio" className="text-xl font-semibold">Your blood test results</h2>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <Link href="/account/bio-age" className="flex items-center gap-3 rounded-[var(--radius-xl)] border border-line bg-surface p-4 transition hover:shadow-[var(--shadow-md)]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-primary-soft text-primary"><Icon name="dna" size={20} strokeWidth={2} /></span>
                <span className="min-w-0 flex-1"><span className="block font-semibold">Biological age</span><span className="block text-[14px] text-muted">{bio[0] ? `Latest: ${Math.round(bio[0].pheno_age)} years. Re-test in 6 to 12 months.` : "How old your body seems, from a blood test."}</span></span>
                <Icon name="arrowRight" size={16} strokeWidth={2.2} className="shrink-0 text-primary" />
              </Link>
              <Link href="/tools/lab-explainer" className="flex items-center gap-3 rounded-[var(--radius-xl)] border border-line bg-surface p-4 transition hover:shadow-[var(--shadow-md)]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-primary-soft text-primary"><Icon name="clipboard" size={20} strokeWidth={2} /></span>
                <span className="min-w-0 flex-1"><span className="block font-semibold">Explain my lab results</span><span className="block text-[14px] text-muted">Got a result from any lab? See it in plain English.</span></span>
                <Icon name="arrowRight" size={16} strokeWidth={2.2} className="shrink-0 text-primary" />
              </Link>
            </div>
          </section>

          {more.length > 0 && (
            <section aria-labelledby="more">
              <h2 id="more" className="text-xl font-semibold">More tests you can order</h2>
              <ul className="mt-3 grid gap-3 md:grid-cols-2">
                {more.map((t) => (
                  <li key={t.code}>
                    <Link href={`/home-tests?test=${t.code}`} className="flex h-full items-center gap-3 rounded-[var(--radius-xl)] border border-line bg-surface p-4 transition hover:shadow-[var(--shadow-md)]">
                      <span className="min-w-0 flex-1"><span className="block font-semibold">{t.name}</span>{t.description && <span className="line-clamp-2 block text-[14px] text-muted">{t.description}</span>}</span>
                      {naira(t.price_naira) && <span className="shrink-0 text-[15px] font-bold">{naira(t.price_naira)}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/home-tests" className="mt-3 inline-flex items-center gap-1 text-[15px] font-semibold text-primary hover:underline">See every test <Icon name="arrowRight" size={14} /></Link>
            </section>
          )}

          {done.length > 0 && (
            <section aria-labelledby="done">
              <h2 id="done" className="text-xl font-semibold">Already done</h2>
              <ul className="mt-3 flex flex-col gap-2">{done.map((r) => <li key={r.id} className="flex items-center gap-2 text-[15px]"><Icon name="check" size={18} strokeWidth={2.4} className="text-primary" />{r.title}</li>)}</ul>
            </section>
          )}
          <p className="text-sm text-muted">Had one of these since your last check? <Link href="/account/edit" className="font-semibold text-primary hover:underline">Update your answers</Link> and we&apos;ll tick it off. Tests are suggestions from standard guidelines. A doctor decides what is right for you.</p>
        </div>
      )}
    </>
  );
}
