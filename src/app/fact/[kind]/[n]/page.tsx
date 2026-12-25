import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui";
import { EYEBROW, SiteHeader, WRAP } from "@/components/page-hero";
import { PatternStrip } from "@/components/pattern-strip";
import { factWords, parseFact } from "@/lib/share/facts";

export async function generateMetadata({ params }: PageProps<"/fact/[kind]/[n]">): Promise<Metadata> {
  const { kind, n } = await params;
  const f = parseFact(kind, n);
  if (!f) return {};
  const w = factWords(f.kind, f.n);
  const title = `${w.before} ${w.big} ${w.after}!`;
  return { title, description: `${w.ask} Find out with the free Poveon Health Check.`, openGraph: { title, description: w.ask }, robots: { index: false } };
}

/** Where a shared fun fact leads: the friend's number, and a nudge to find your own. */
export default async function FactPage({ params }: PageProps<"/fact/[kind]/[n]">) {
  const { kind, n } = await params;
  const f = parseFact(kind, n);
  if (!f) notFound();
  const w = factWords(f.kind, f.n);
  const look = LOOK[f.kind];
  return (
    <main className="w-full">
      <div className={`${look.bg} ${look.ink}`}>
        <div className="bg-[#161B22]"><SiteHeader back /></div>
        <section className={`${WRAP} py-14 text-center md:py-24`}>
          <p className={`${EYEBROW} opacity-75`}>A friend shared this from Poveon</p>
          <h1 className={`mt-5 text-[24.5px] leading-tight font-semibold md:text-[32.5px] ${look.ink}`}>
            {w.before}
            <span className={`my-3 block font-display leading-[0.95] font-bold tracking-[-0.03em] md:text-[108.5px] ${w.big.length > 10 ? "text-[38.5px]" : "text-[58.5px]"}`}>{w.big}</span>
            {w.after}
          </h1>
          <p className="mx-auto mt-6 max-w-md text-[15.5px] opacity-80">{w.ask} Answer a few friendly questions to find out, plus your health personality, heart age, wellbeing and more, privately.</p>
          <div className="mx-auto mt-8 max-w-sm"><ButtonLink href="/check?utm_source=fact" iconRight="arrowRight" className={`w-full ${look.btn}`}>Find out mine</ButtonLink></div>
          <p className="mt-3 text-[12.5px] opacity-65">On your phone, in a few minutes. Your health results stay private.</p>
        </section>
      </div>
      <PatternStrip />
    </main>
  );
}

const LOOK = {
  days: { bg: "bg-[#FFD166]", ink: "text-[#161B22]", btn: "bg-[#161B22]! text-white! hover:bg-[#1D3A32]!" },
  beats: { bg: "bg-[#D9452B]", ink: "text-white", btn: "bg-white! text-[#161B22]! hover:bg-white/90!" },
  sleep: { bg: "bg-[#1D2A4D]", ink: "text-white", btn: "bg-[#FFD166]! text-[#161B22]! hover:bg-[#FFC23D]!" },
  breaths: { bg: "bg-[#8FD3BF]", ink: "text-[#161B22]", btn: "bg-[#161B22]! text-white! hover:bg-[#1D3A32]!" },
} as const;
