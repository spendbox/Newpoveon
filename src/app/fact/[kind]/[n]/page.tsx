import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Logo } from "@/components/ui";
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
  return (
    <main className="mx-auto w-full max-w-3xl px-5 md:px-8">
      <header className="flex items-center justify-between py-5">
        <Logo />
        <Link href="/check" className="text-[15px] font-semibold text-primary hover:underline">Take the check</Link>
      </header>
      <section className="py-10 text-center md:py-16">
        <p className="text-[13px] font-semibold tracking-[0.08em] text-primary uppercase">A friend shared this from Poveon</p>
        <h1 className="mt-4 text-[26px] leading-tight font-semibold md:text-[32px]">
          {w.before}
          <span className="my-2 block font-display text-[48px] leading-none font-bold text-primary md:text-[72px]">{w.big}</span>
          {w.after}
        </h1>
        <p className="mx-auto mt-6 max-w-md text-[17px] text-muted">{w.ask} Answer a few friendly questions to find out, plus your health personality, heart age, wellbeing and more, privately.</p>
        <div className="mx-auto mt-7 max-w-sm"><ButtonLink href="/check?utm_source=fact" iconRight="arrowRight" className="w-full">Find out mine</ButtonLink></div>
        <p className="mt-3 text-[13px] text-subtle">On your phone, in a few minutes. Your health results stay private.</p>
      </section>
    </main>
  );
}
