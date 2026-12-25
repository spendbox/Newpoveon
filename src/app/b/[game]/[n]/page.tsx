import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui";
import { EYEBROW, SiteHeader, WRAP } from "@/components/page-hero";
import { gameBySlug } from "@/lib/brain/games";
import { parseShare, shareWords } from "@/lib/brain/share";

export async function generateMetadata({ params }: { params: Promise<{ game: string; n: string }> }): Promise<Metadata> {
  const { game, n } = await params;
  const s = parseShare(game, n);
  if (!s) return {};
  const w = shareWords(s.game, s.n);
  const title = `${w.before} ${w.big} ${w.after}`;
  return { title, description: w.ask, openGraph: { title, description: w.ask }, robots: { index: false } };
}

/** Where a shared brain game score leads: the friend's number, and a button to play. */
export default async function SharedScore({ params }: { params: Promise<{ game: string; n: string }> }) {
  const { game, n } = await params;
  const s = parseShare(game, n);
  if (!s) notFound();
  const w = shareWords(s.game, s.n);
  const g = gameBySlug(s.game);
  return (
    <main className="w-full">
      <div className="bg-[#136f58] text-white">
        <div className="bg-[#161B22]"><SiteHeader back /></div>
        <section className={`${WRAP} py-14 text-center md:py-24`}>
          <p className={`${EYEBROW} opacity-75`}>A friend shared this from Poveon</p>
          <h1 className="mt-5 text-[24.5px] leading-tight font-semibold md:text-[32.5px]">
            {w.before}
            <span className="my-3 block font-display text-[86.5px] leading-[0.95] font-bold tracking-[-0.03em] md:text-[128.5px]">{w.big}</span>
            {w.after}
          </h1>
          <p className="mx-auto mt-6 max-w-md text-[15.5px] opacity-85">{w.ask}</p>
          <div className="mx-auto mt-8 max-w-sm"><ButtonLink href={`${g.path}?utm_source=share`} iconRight="arrowRight" className="w-full bg-white! text-[#161B22]! hover:bg-white/90!">{w.cta}</ButtonLink></div>
          <p className="mt-3 text-[12.5px] opacity-70">Free to play, no account needed. A brain game, not a medical test.</p>
          <a href="/brain" className="mt-6 inline-block text-[13px] font-semibold underline opacity-85">See all brain games</a>
        </section>
      </div>
    </main>
  );
}
