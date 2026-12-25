import type { Metadata } from "next";
import Link from "next/link";
import { consultsOn, HELP, helpLabel } from "@/lib/help";
import { notFound } from "next/navigation";
import { LEARN, LEARN_ORDER, type LearnSlug } from "@/content/learn";
import { Icon } from "@/components/icons";
import { ButtonLink } from "@/components/ui";
import { PageHero, WRAP } from "@/components/page-hero";
import { Reveal } from "@/components/reveal";
import { WhatsAppButton } from "@/components/whatsapp-catalog";
import { STATUS_LABEL, type ResultCard, type Results } from "@/lib/scoring/results";
import { currentUser, supabaseConfigured, supabaseUser } from "@/lib/supabase/server";
import { YourResult } from "./your-result";
import { ToolsThatHelp } from "@/components/tools-that-help";

export function generateStaticParams() {
  return LEARN_ORDER.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = LEARN[slug as LearnSlug];
  return t ? { title: `${t.title}: what it means and how to improve it`, description: t.tagline } : {};
}

const BAND = { good: "bg-good-bg text-good-text", check: "bg-check-bg text-check-text", act: "bg-act-bg text-act-text" } as const;

export default async function LearnPage({ params }: PageProps<"/learn/[slug]">) {
  const { slug } = await params;
  const t = LEARN[slug as LearnSlug];
  if (!t) notFound();
  // Signed in: show the result saved to the account (the same one the dashboard shows).
  let saved: ResultCard | null | undefined = undefined;
  if (supabaseConfigured()) {
    const user = await currentUser();
    if (user) {
      const sb = await supabaseUser();
      const first = await sb.from("screenings").select("results").eq("paid", true).order("created_at", { ascending: false }).limit(1).maybeSingle();
      const data = first.error ? (await sb.from("screenings").select("results").order("created_at", { ascending: false }).limit(1).maybeSingle()).data : first.data;
      saved = ((data?.results as Results | undefined)?.cards ?? []).find((c) => c.id === t.slug) ?? null;
    }
  }

  return (
    <main className="w-full pb-20">
      <PageHero size="md" eyebrow="Health guide" title={t.title} intro={t.tagline}>
        <div className="flex flex-col gap-3 sm:flex-row">
          <ButtonLink href={`/doctor?type=${t.consult}`} icon={HELP.icon}>{helpLabel(t.consultLabel)}</ButtonLink>
          {t.test && <WhatsAppButton message={`Hello, I'd like to request a test: ${t.test.name}.`} className="sm:w-auto">Request a test</WhatsAppButton>}
        </div>
        <Link href="/learn" className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-medium text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> All health guides</Link>
      </PageHero>

      <div className={`${WRAP} mt-10 grid gap-6 md:mt-14 md:grid-cols-[1fr_320px]`}>
        <div className="flex flex-col gap-6">
          <section className="md:hidden"><YourResult slug={t.slug} saved={saved} /></section>

          <ToolsThatHelp resultId={t.slug} />

          <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-6" aria-labelledby="what">
            <h2 id="what" className="text-2xl font-semibold">What it is</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink/85">{t.whatItIs}</p>
            <h3 className="mt-5 text-lg font-semibold">Why it matters</h3>
            <ul className="mt-2 grid gap-2">
              {t.whyItMatters.map((x) => <li key={x} className="flex gap-2.5 text-[14px] leading-snug"><Icon name="check" size={18} strokeWidth={2.4} className="mt-0.5 shrink-0 text-primary" />{x}</li>)}
            </ul>
          </section>

          <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-6" aria-labelledby="bands">
            <h2 id="bands" className="text-2xl font-semibold">What your result means</h2>
            <ul className="mt-4 grid gap-2.5">
              {t.bands.map((b) => (
                <li key={b.label} className="rounded-[var(--radius-md)] border border-line p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${BAND[b.status]}`}>{STATUS_LABEL[b.status]}</span>
                    <span className="text-[12.5px] font-medium text-muted">{b.range}</span>
                  </div>
                  <p className="mt-1.5 text-[15.5px] font-semibold">{b.label}</p>
                  <p className="mt-0.5 text-[14px] leading-snug text-ink/80">{b.meaning}</p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="improve">
            <h2 id="improve" className="font-display text-[28.5px] leading-tight font-bold tracking-tight md:text-[38.5px]">How to improve it</h2>
            <ol className="mt-4 grid gap-3 sm:grid-cols-2">
              {t.improve.map((x, i) => (
                <Reveal as="li" key={x.title} delay={(i % 2) * 90} className="pv-lift rounded-[var(--radius-xl)] border border-line bg-surface p-5">
                  <span className="font-display text-[42.5px] leading-none font-bold text-[#D9452B]">{i + 1}</span>
                  <h3 className="mt-3 text-lg font-semibold">{x.title}</h3>
                  <p className="mt-1 text-[14px] leading-snug text-muted">{x.text}</p>
                </Reveal>
              ))}
            </ol>
          </section>

          <section className="rounded-[24px] bg-[#1D2A4D] p-6 text-white md:p-8" aria-labelledby="doctor">
            <h2 id="doctor" className="text-2xl font-semibold text-white">When to see a doctor</h2>
            <ul className="mt-3 grid gap-2">
              {t.seeDoctor.map((x) => <li key={x} className="flex gap-2.5 text-[14px] text-white/85"><Icon name="arrowRight" size={18} strokeWidth={2} className="mt-0.5 shrink-0 text-sun" />{x}</li>)}
            </ul>
            {t.urgent && (
              <p className="mt-4 flex gap-2.5 rounded-[var(--radius-md)] bg-coral/20 p-3 text-[14px] font-medium text-white">
                <Icon name="warning" size={20} strokeWidth={2} className="mt-0.5 shrink-0 text-coral" />{t.urgent}
              </p>
            )}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={`/doctor?type=${t.consult}`} icon={HELP.icon} variant="secondary">{helpLabel(t.consultLabel)}</ButtonLink>
            </div>
          </section>

          <section className="rounded-[var(--radius-xl)] border border-line bg-surface-2 p-5 text-[13px] text-muted" aria-labelledby="how">
            <h2 id="how" className="font-body text-sm font-semibold tracking-[0.04em] text-ink uppercase">How we check it</h2>
            <p className="mt-1.5"><b className="text-ink">{t.howWeCheck.tool}.</b> {t.howWeCheck.detail}</p>
            <p className="mt-1.5 text-[12.5px]">Source: {t.howWeCheck.source}</p>
            <p className="mt-1.5 text-[12.5px]">This guide is general health information, not a diagnosis or personal medical advice.</p>
          </section>
        </div>

        <aside className="flex flex-col gap-4 md:sticky md:top-6 md:self-start">
          <div className="hidden md:block"><YourResult slug={t.slug} saved={saved} /></div>
          {t.test && (
            <div className="rounded-[var(--radius-xl)] border border-line bg-surface p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-lavender-soft text-lavender"><Icon name="flask" size={20} strokeWidth={2} /></span>
              <p className="mt-3 font-semibold">Recommended test</p>
              <p className="text-lg font-semibold">{t.test.name}</p>
              <p className="mt-1 text-[13px] text-muted">{t.test.why}</p>
              <WhatsAppButton size="sm" message={`Hello, I'd like to request a test: ${t.test.name}.`} className="mt-4">Request on WhatsApp</WhatsAppButton>
            </div>
          )}
          <div className="rounded-[var(--radius-xl)] border border-line bg-surface p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft text-primary"><Icon name={HELP.icon} size={20} strokeWidth={2} /></span>
            <p className="mt-3 font-semibold">{HELP.label}</p>
            <p className="mt-1 text-[13px] text-muted">{consultsOn ? "Private, from your phone, at a time that suits you." : "Questions about this result? Message us on WhatsApp."}</p>
            <ButtonLink href={`/doctor?type=${t.consult}`} variant="secondary" className="mt-4 w-full">{consultsOn ? "Book a consult" : "Chat with us"}</ButtonLink>
          </div>
          <div className="rounded-[var(--radius-xl)] border border-line bg-surface p-5">
            <p className="font-semibold">Related</p>
            <ul className="mt-2 grid gap-1">
              {t.related.map((r) => (
                <li key={r}><Link href={`/learn/${r}`} className="flex items-center justify-between rounded-[var(--radius-sm)] px-2 py-2 text-[14px] hover:bg-surface-2">{LEARN[r].title}<Icon name="arrowRight" size={16} strokeWidth={2} className="text-subtle" /></Link></li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}
