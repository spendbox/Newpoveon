export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { PersonalityButtons } from "@/components/personality-card";
import { cardImage, PERSONALITIES, PERSONALITY_IDS } from "@/lib/personality";
import { getAccount } from "../data";
import { PageHead } from "../panels";
import { myPersonality } from "./data";

export const metadata: Metadata = { title: "My health personality", robots: { index: false } };

/** Dashboard → My personality: the shareable card, any time, plus the other seven to discover. */
export default async function MyPersonalityPage() {
  const { history } = await getAccount();
  const id = await myPersonality(history);

  if (!id) {
    return (
      <>
        <PageHead eyebrow="Just for fun" title="My health personality" />
        <div className="rounded-[var(--radius-xl)] border border-line bg-surface p-6">
          <p className="text-[16px]">Take the health check to find out your personality, and get a card to share with friends.</p>
          <ButtonLink href="/check" className="mt-4" iconRight="arrowRight">Take the health check</ButtonLink>
        </div>
      </>
    );
  }

  const p = PERSONALITIES[id];
  return (
    <>
      <PageHead eyebrow="Just for fun" title="My health personality" sub="Your card shows your personality only. Your health results stay private to you." />
      <section className="grid items-start gap-6 rounded-[var(--radius-xl)] border border-line bg-surface p-5 md:grid-cols-[280px_1fr] md:p-7">
        <Image src={cardImage(id)} alt={`${p.name}: ${p.tagline}`} width={1080} height={1920} className="mx-auto w-[240px] rounded-[18px] shadow-[var(--shadow-lg)] md:w-[280px]" />
        <div>
          <h2 className="text-[30px] leading-tight font-bold">You&apos;re {p.name}</h2>
          <p className="mt-2 text-[17px] text-muted">{p.tagline}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {p.traits.map((t) => <li key={t} className="rounded-full bg-primary-soft px-3 py-1 text-[14px] font-medium text-primary">{t}</li>)}
          </ul>
          <p className="mt-4 text-[15px]">Your superpower: <b>{p.power}</b></p>
          <p className="mt-1 text-[14px] text-muted italic">{p.weather}</p>
          <div className="mt-6"><PersonalityButtons id={id} /></div>
          <p className="mt-4 text-[13px] text-subtle">Your personality comes from your latest answers. <Link href="/check" className="font-semibold text-primary hover:underline">Take the check again</Link> and it may change.</p>
        </div>
      </section>

      <h2 className="mt-10 text-xl font-semibold">Collect them all</h2>
      <p className="mt-1 text-[15px] text-muted">There are 50 health personalities: 10 characters, each in 5 flavours. Share yours and see which ones your friends and family get.</p>
      <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-10">
        {PERSONALITY_IDS.map((pid) => (
          <li key={pid} className={`rounded-[var(--radius-lg)] p-2 ${pid === id ? "ring-2 ring-primary" : ""}`}>
            <Image src={cardImage(pid, true)} alt={PERSONALITIES[pid].name} width={540} height={960} loading="lazy" className={`w-full rounded-xl ${pid === id ? "" : "opacity-80"}`} />
            <p className="mt-1 text-center text-[11px] leading-tight font-semibold">{PERSONALITIES[pid].name}{pid === id ? " (you)" : ""}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
