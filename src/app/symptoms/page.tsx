import type { Metadata } from "next";
import Link from "next/link";
import { SYMPTOMS } from "@/content/symptoms";
import { Icon } from "@/components/icons";
import { PageHero, WRAP } from "@/components/page-hero";
import { Reveal } from "@/components/reveal";
import { TalkPanel } from "@/components/symptoms/talk-panel";
import { StickyTalk } from "@/components/landing/sticky-talk";
import { pricingFor } from "@/lib/pove-call/server";
import { currentCaller } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Symptom guides: what to do and when to see a doctor",
  description: "Plain guides to common symptoms: fever, malaria, typhoid, stomach pain, cough and more. What to do now, when to go to hospital, and help day or night.",
  alternates: { canonical: "/symptoms" },
};

export default async function SymptomsIndex() {
  const caller = await currentCaller().catch(() => null);
  const { price } = await pricingFor(caller?.id ?? null).catch(() => ({ price: 150 }));
  const signedIn = !!caller && !caller.is_anonymous;
  return (
    <main className="w-full pb-28">
      <PageHero size="md" eyebrow="Symptom guides" title={<>Feeling unwell? <span className="text-subtle">Start here.</span></>}
        intro="Plain guides to the most common symptoms: what could be causing it, what you can do now, and when to go to hospital.">
        <a href="#start" className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-ink px-6 text-[15px] font-bold text-white"><Icon name="mic" size={19} strokeWidth={2.4} />Talk to Pove now</a>
      </PageHero>
      <div className={`${WRAP} flex flex-col gap-10`}>
        <p className="flex gap-2.5 rounded-[var(--radius-md)] bg-act-bg p-4 text-[14px] font-medium text-act-text">
          <Icon name="warning" size={20} strokeWidth={2} className="mt-0.5 shrink-0" />In an emergency, such as trouble breathing, chest pain, a fit or someone hard to wake, call 112 or go to the nearest hospital now.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SYMPTOMS.map((s, i) => (
            <Reveal as="li" key={s.slug} delay={(i % 3) * 70}>
              <Link href={`/symptoms/${s.slug}`} className="pv-lift flex h-full flex-col rounded-[var(--radius-xl)] border border-line bg-surface p-5">
                <span className="text-lg font-semibold">{s.short}</span>
                <span className="mt-1 flex-1 text-[14px] leading-snug text-muted">{s.description}</span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary">Read the guide <Icon name="arrowRight" size={16} strokeWidth={2.2} /></span>
              </Link>
            </Reveal>
          ))}
        </ul>
        <TalkPanel price={price} signedIn={signedIn} />
        <p className="text-[12.5px] text-muted">These guides are general health information based on public guidance, not a diagnosis or personal medical advice.</p>
      </div>
      <StickyTalk />
    </main>
  );
}
