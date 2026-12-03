import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Logo } from "@/components/ui";
import { cardImage, isPersonalityId, PERSONALITIES, PERSONALITY_IDS } from "@/lib/personality";

export function generateStaticParams() {
  return PERSONALITY_IDS.map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/personality/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!isPersonalityId(id)) return {};
  const p = PERSONALITIES[id];
  const title = `${p.name}: what's your health personality?`;
  return {
    title,
    description: `${p.tagline} Take the 10-minute Poveon Health Check to find yours.`,
    openGraph: { title, description: p.tagline, images: [{ url: cardImage(id), width: 1080, height: 1920, alt: p.name }] },
  };
}

/** Where shared cards lead: the friend's personality, and a nudge to find your own. */
export default async function PersonalityPage({ params }: PageProps<"/personality/[id]">) {
  const { id } = await params;
  if (!isPersonalityId(id)) notFound();
  const p = PERSONALITIES[id];
  return (
    <main className="mx-auto w-full max-w-5xl px-5 md:px-8">
      <header className="flex items-center justify-between py-5">
        <Logo />
        <Link href="/check" className="text-[15px] font-semibold text-primary hover:underline">Take the check</Link>
      </header>

      <section className="grid items-center gap-8 py-6 md:grid-cols-[minmax(0,340px)_1fr] md:gap-12 md:py-12">
        <Image src={cardImage(id)} alt={`${p.name}: ${p.tagline}`} width={1080} height={1920} className="mx-auto w-[260px] rounded-[20px] shadow-[var(--shadow-lg)] md:w-[340px]" />
        <div>
          <p className="text-[13px] font-semibold tracking-[0.08em] text-primary uppercase">A friend shared their health personality</p>
          <h1 className="mt-2 text-[40px] leading-[1.05] font-bold md:text-[56px]">They&apos;re {p.name}. <span className="text-primary">What are you?</span></h1>
          <p className="mt-4 max-w-md text-[17px] text-muted">There are 8 health personalities, from The Lion to The Night Owl. Answer a few friendly questions about how you live, and find out yours, plus your heart age, wellbeing and more, privately.</p>
          <div className="mt-6 max-w-sm"><ButtonLink href="/check" iconRight="arrowRight" className="w-full">Find my health personality</ButtonLink></div>
          <p className="mt-3 text-[13px] text-subtle">About 10 minutes, on your phone. Your health results stay private.</p>
        </div>
      </section>

      <section className="pb-12" aria-labelledby="all-8">
        <h2 id="all-8" className="text-xl font-semibold">All 8 personalities</h2>
        <ul className="mt-4 grid grid-cols-4 gap-2 md:grid-cols-8">
          {PERSONALITY_IDS.map((pid) => (
            <li key={pid}>
              <Link href={`/personality/${pid}`} className="block">
                <Image src={cardImage(pid, true)} alt={PERSONALITIES[pid].name} width={540} height={960} loading="lazy" className={`w-full rounded-lg ${pid === id ? "ring-2 ring-primary" : ""}`} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
