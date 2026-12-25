import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DailyCard } from "@/components/daily-card";
import { SiteHeader, WRAP } from "@/components/page-hero";
import { PatternStrip } from "@/components/pattern-strip";
import { LIBRARY } from "@/lib/cards/library";
import { cardById } from "@/lib/cards/pick";
import { liveLibrary } from "@/lib/cards/overrides";

export const revalidate = 300;

export function generateStaticParams() {
  return LIBRARY.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: PageProps<"/card/[id]">): Promise<Metadata> {
  const c = cardById((await params).id, await liveLibrary());
  return c ? { title: c.title, description: c.body } : {};
}

/** A shared card. Shows the tip and why it works, never anything about the person who shared it. */
export default async function CardPage({ params }: PageProps<"/card/[id]">) {
  const c = cardById((await params).id, await liveLibrary());
  if (!c) notFound();
  return (
    <main className="min-h-screen bg-[#161B22] text-white">
      <SiteHeader back />
      <section className={`${WRAP} grid items-center gap-10 pt-4 pb-14 md:grid-cols-[1fr_400px] md:pt-10 md:pb-20`}>
        <div className="order-2 md:order-1">
          <p className="text-[12px] font-semibold tracking-[0.18em] text-[#8FD3BF] uppercase">Shared from Poveon</p>
          <h1 className="mt-4 text-[34.5px] leading-[1.02] font-bold tracking-[-0.03em] md:text-[54.5px]">Small steps, picked for you.</h1>
          <p className="mt-5 max-w-lg text-[15.5px] leading-relaxed text-white/75">Someone thought you&apos;d like this card. Take the Poveon health check and get three cards like it every morning, chosen from your own results.</p>
          <Link href="/" className="mt-8 inline-flex h-13 items-center gap-2 rounded-full bg-[#FFD166] px-6 text-[15px] font-bold whitespace-nowrap text-[#161B22] hover:bg-[#FFC23D]">
            Find out more
          </Link>
        </div>
        <div className="order-1 md:order-2">
          <DailyCard card={{ ...c, reason: null }} showReason={false} className="min-h-[420px] rotate-[-2deg]" />
        </div>
      </section>
      <PatternStrip />
    </main>
  );
}
