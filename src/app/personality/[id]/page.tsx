import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ButtonLink } from "@/components/ui";
import { EYEBROW, SiteHeader, WRAP } from "@/components/page-hero";
import { PatternStrip } from "@/components/pattern-strip";
import { BASE_IDS, cardImage, FLAVOR_IDS, isPersonalityId, LEGACY_IDS, PERSONALITIES, PERSONALITY_IDS } from "@/lib/personality";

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
  if (LEGACY_IDS[id]) permanentRedirect(`/personality/${LEGACY_IDS[id]}`);
  if (!isPersonalityId(id)) notFound();
  const p = PERSONALITIES[id];
  // Other personalities to tease: this character's other flavours, then other characters in this flavour.
  const more = [...FLAVOR_IDS.map((f) => `${f}-${p.base}` as const), ...BASE_IDS.map((b) => `${p.flavor}-${b}` as const)].filter((x, i, all) => x !== id && all.indexOf(x) === i);
  return (
    <main className="w-full">
      <div className="bg-[#1D2A4D] text-white">
        <SiteHeader back />
        <section className={`${WRAP} grid items-center gap-10 pt-4 pb-14 md:grid-cols-[minmax(0,340px)_1fr] md:gap-16 md:pt-10 md:pb-20`}>
          <Image src={cardImage(id)} alt={`${p.name}: ${p.tagline}`} width={1080} height={1920} priority className="pv-zoom mx-auto w-[240px] rotate-[-3deg] rounded-[20px] shadow-[0_24px_50px_rgba(0,0,0,0.4)] md:w-[340px]" />
          <div>
            <p className={`${EYEBROW} pv-rise text-[#FFD166]`}>A friend shared their health personality</p>
            <h1 style={{ "--d": "100ms" } as React.CSSProperties} className="pv-rise mt-4 text-[40.5px] leading-[0.98] font-bold tracking-[-0.03em] text-white md:text-[66.5px]">They&apos;re {p.name}. <span className="text-[#FFD166]">What are you?</span></h1>
            <p className="mt-5 max-w-md text-[15.5px] text-white/75">There are 50 health personalities, from The Sunny Lion to The Green Night Owl. Answer a few friendly questions about how you live, and find out yours, plus your heart age, wellbeing and more, privately.</p>
            <div className="mt-8 max-w-sm"><ButtonLink href="/check" iconRight="arrowRight" className="w-full bg-[#FFD166]! text-[#161B22]! hover:bg-[#FFC23D]!">Find my health personality</ButtonLink></div>
            <p className="mt-3 text-[12.5px] text-white/55">About 10 minutes, on your phone. Your health results stay private.</p>
          </div>
        </section>
      </div>
      <PatternStrip />

      <section className={`${WRAP} py-14 md:py-20`} aria-labelledby="all-8">
        <h2 id="all-8" className="font-display text-[28.5px] leading-tight font-bold tracking-tight md:text-[38.5px]">A few of the 50 personalities.</h2>
        <ul className="mt-8 grid grid-cols-4 gap-2 md:grid-cols-7">
          {more.map((pid) => (
            <li key={pid}>
              <Link href={`/personality/${pid}`} className="block">
                <Image src={cardImage(pid, true)} alt={PERSONALITIES[pid].name} width={540} height={960} loading="lazy" className={`w-full rounded-[12px] transition-transform hover:-translate-y-1 ${pid === id ? "ring-2 ring-primary" : ""}`} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
