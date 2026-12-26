import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SYMPTOM, SYMPTOMS } from "@/content/symptoms";
import { Icon } from "@/components/icons";
import { PageHero, WRAP } from "@/components/page-hero";
import { Reveal } from "@/components/reveal";
import { TalkPanel } from "@/components/symptoms/talk-panel";
import { StickyTalk } from "@/components/landing/sticky-talk";
import { pricingFor } from "@/lib/pove-call/server";
import { currentCaller } from "@/lib/supabase/server";
import { site } from "@/config/site";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = SYMPTOM[(await params).slug];
  if (!g) return {};
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: `/symptoms/${g.slug}` },
    openGraph: { title: g.title, description: g.description, type: "article", url: `/symptoms/${g.slug}` },
  };
}

export default async function SymptomPage({ params }: Props) {
  const g = SYMPTOM[(await params).slug];
  if (!g) notFound();
  const caller = await currentCaller().catch(() => null);
  const { price } = await pricingFor(caller?.id ?? null).catch(() => ({ price: 150 }));
  const signedIn = !!caller && !caller.is_anonymous;
  const related = g.related.map((r) => SYMPTOM[r]).filter(Boolean);

  // Lets search engines understand the page (a health page with questions and answers).
  const ld = [
    { "@context": "https://schema.org", "@type": "MedicalWebPage", name: g.title, description: g.description, url: `${site.siteUrl}/symptoms/${g.slug}`,
      inLanguage: "en-NG", publisher: { "@type": "Organization", name: site.legal.name, url: site.siteUrl } },
    { "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: g.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
  ];

  return (
    <main className="w-full pb-28">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <PageHero size="md" eyebrow="Symptom guide" title={g.title} intro={g.intro}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <a href="#start" className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15px] font-bold text-white"><Icon name="mic" size={19} strokeWidth={2.4} />Talk to Pove about this</a>
          <Link href="/symptoms" className="inline-flex items-center gap-1.5 px-2 text-[14px] font-medium text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> All symptom guides</Link>
        </div>
      </PageHero>

      <div className={`${WRAP} grid gap-6 md:grid-cols-[1fr_300px]`}>
        <div className="flex min-w-0 flex-col gap-6">
          <section className="rounded-[var(--radius-xl)] bg-act-bg p-6 text-act-text" aria-labelledby="now">
            <h2 id="now" className="flex items-center gap-2.5 text-xl font-bold md:text-2xl"><Icon name="warning" size={24} strokeWidth={2.2} className="shrink-0" />Call 112 or go to hospital now if:</h2>
            <ul className="mt-3 grid gap-2">
              {g.emergency.map((x) => <li key={x} className="flex gap-2.5 text-[15px] leading-snug font-medium"><span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-current" />{x}</li>)}
            </ul>
            <a href="tel:112" className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-act-text px-5 text-[14px] font-bold text-white"><Icon name="phone" size={18} strokeWidth={2.2} />Call 112</a>
          </section>

          <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-6" aria-labelledby="causes">
            <h2 id="causes" className="text-2xl font-semibold">What could be causing it</h2>
            <ul className="mt-4 grid gap-3">
              {g.causes.map((c) => (
                <li key={c.name} className="rounded-[var(--radius-md)] border border-line p-4">
                  <p className="text-[15.5px] font-semibold">{c.name}</p>
                  <p className="mt-0.5 text-[14px] leading-snug text-ink/80">{c.text}</p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[13px] text-muted">Only a health worker, sometimes with a test, can tell what it really is.</p>
          </section>

          <section aria-labelledby="do">
            <h2 id="do" className="font-display text-[28.5px] leading-tight font-bold tracking-tight md:text-[38.5px]">What you can do now</h2>
            <ol className="mt-4 grid gap-3 sm:grid-cols-2">
              {g.doNow.map((x, i) => (
                <Reveal as="li" key={x.title} delay={(i % 2) * 90} className="pv-lift rounded-[var(--radius-xl)] border border-line bg-surface p-5">
                  <span className="font-display text-[42.5px] leading-none font-bold text-[#1F9A78]">{i + 1}</span>
                  <h3 className="mt-3 text-lg font-semibold">{x.title}</h3>
                  <p className="mt-1 text-[14px] leading-snug text-muted">{x.text}</p>
                </Reveal>
              ))}
            </ol>
          </section>

          <section className="rounded-[24px] bg-[#1D2A4D] p-6 text-white md:p-8" aria-labelledby="doctor">
            <h2 id="doctor" className="text-2xl font-semibold text-white">See a doctor soon if:</h2>
            <ul className="mt-3 grid gap-2">
              {g.seeDoctor.map((x) => <li key={x} className="flex gap-2.5 text-[14px] text-white/85"><Icon name="arrowRight" size={18} strokeWidth={2} className="mt-0.5 shrink-0 text-sun" />{x}</li>)}
            </ul>
            <a href="#start" className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-white px-5 text-[14px] font-bold text-ink"><Icon name="mic" size={18} strokeWidth={2.4} />Not sure? Ask Pove</a>
          </section>

          <TalkPanel price={price} signedIn={signedIn} tellPove={g.tellPove} />

          <section aria-labelledby="faq">
            <h2 id="faq" className="text-2xl font-semibold">Questions people ask</h2>
            <div className="mt-3 grid gap-2">
              {g.faq.map((f) => (
                <details key={f.q} className="group rounded-[var(--radius-md)] border border-line bg-surface p-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold">{f.q}<Icon name="plus" size={18} strokeWidth={2.2} className="shrink-0 transition-transform group-open:rotate-45" /></summary>
                  <p className="mt-2 text-[14px] leading-relaxed text-ink/80">{f.a}</p>
                </details>
              ))}
            </div>
          </section>

          <p className="rounded-[var(--radius-xl)] border border-line bg-surface-2 p-5 text-[12.5px] text-muted">
            General health information, not a diagnosis or personal medical advice. Never start, stop or change a prescribed medicine without your doctor. Based on public guidance from {g.sources.join(", ")}.
          </p>
        </div>

        <aside className="flex flex-col gap-4 md:sticky md:top-6 md:self-start">
          <div className="rounded-[var(--radius-xl)] border border-line bg-surface p-5">
            <p className="font-semibold">Related guides</p>
            <ul className="mt-2 grid gap-1">
              {related.map((r) => (
                <li key={r.slug}><Link href={`/symptoms/${r.slug}`} className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 py-2 text-[14px] hover:bg-surface-2">{r.short}<Icon name="arrowRight" size={16} strokeWidth={2} className="shrink-0 text-subtle" /></Link></li>
              ))}
              <li><Link href="/symptoms" className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 py-2 text-[14px] font-medium text-primary hover:bg-surface-2">All {SYMPTOMS.length} guides<Icon name="arrowRight" size={16} strokeWidth={2} className="shrink-0" /></Link></li>
            </ul>
          </div>
        </aside>
      </div>
      <StickyTalk />
    </main>
  );
}
