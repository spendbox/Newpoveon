import type { Metadata } from "next";
import Link from "next/link";
import { LAB_GROUPS, TEST_NAMES } from "@/config/catalog";
import { Icon, type IconName } from "@/components/icons";
import { WhatsAppButton, WhatsAppCatalog } from "@/components/whatsapp-catalog";
import { BioAgeStudy } from "@/components/bio-age-study";
import { BIO_AGE_PREP, BIO_AGE_TESTS } from "@/lib/bioage/phenoage";
import { withMemberId } from "@/lib/bioage/member";
import { BioAgeTeaser } from "@/components/bio-age-teaser";
import { bioAgeOffer, currentMemberCode, currentUserId } from "@/lib/bioage/server";

export const metadata: Metadata = { title: "Lab tests" };
export const dynamic = "force-dynamic";

export default async function LabTestsPage({ searchParams }: PageProps<"/home-tests">) {
  const sp = await searchParams;
  const highlight = typeof sp.test === "string" ? TEST_NAMES[sp.test] ?? null : null;
  const userId = await currentUserId().catch(() => null);
  const [memberCode, offer] = userId ? await Promise.all([currentMemberCode(), bioAgeOffer(userId)]) : [null, null];
  return (
    <WhatsAppCatalog
      eyebrow="Lab tests"
      title="Lab tests, collected at home"
      intro="Tell us what you need on WhatsApp. A trained phlebotomist collects your sample at home or you visit a partner lab, and an accredited lab runs the test."
      icon="flask"
      photo={{ src: "/photos/women-group.jpg", alt: "Four women laughing together in sportswear" }}
      kind="lab test"
      groups={LAB_GROUPS}
      highlight={highlight}
      memberCode={memberCode}
      steps={["Message us with the test you need", "We confirm the price and a time", "We collect your sample and send your results"]}
    >
      {/* The Biological Age Check, with its price and booking, is for people who are logged in. Visitors see a teaser. */}
      {offer ? (
        <>
          <BioAgePackage memberCode={memberCode} price={offer.price} member={offer.member} />
          <BioAgeStudy id="bio-study" className="mt-8" />
        </>
      ) : <BioAgeTeaser id="biological-age" loggedIn={false} className="mt-16 md:mt-24" photo={{ src: "/photos/women-flex.jpg", alt: "Two women flexing their arms and smiling" }} />}
    </WhatsAppCatalog>
  );
}

/** The Biological Age Check: featured at the top of the lab tests page. */
function BioAgePackage({ memberCode, price, member }: { memberCode: string | null; price: number; member: number | null }) {
  return (
    <section id="biological-age" className="mt-16 scroll-mt-6 overflow-hidden rounded-[24px] border border-ink/10 bg-surface md:mt-24" aria-labelledby="bio-title">
      <div className="bg-[#1D2A4D] px-5 py-6 text-white md:px-8 md:py-9 [&_h2]:text-white">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD166] px-3 py-1 text-[12.5px] font-semibold text-[#161B22]"><span className="h-2 w-2 rounded-full bg-[#D9452B]" aria-hidden="true" /> New</p>
        <h2 id="bio-title" className="mt-3 text-[26.5px] leading-tight font-bold md:text-4xl">Biological Age Check</h2>
        <p className="mt-2 max-w-2xl text-[15px] text-white/75">Are you a <span className="whitespace-nowrap">30-year-old</span> in a <span className="whitespace-nowrap">50-year-old&apos;s</span> body? Nine routine blood results, turned into one number, with what&apos;s adding years and what&apos;s taking them off.</p>
        <p className="mt-4 flex flex-wrap items-baseline gap-x-2">{member != null ? <><span className="font-display text-[30.5px] leading-none font-bold">₦{member.toLocaleString("en-NG")}</span><span className="text-[15px] text-white/50 line-through">₦{price.toLocaleString("en-NG")}</span><span className="rounded-full bg-good-bg px-2.5 py-0.5 text-[12.5px] font-semibold text-good-text">Your member price</span></> : <span className="font-display text-[30.5px] leading-none font-bold">₦{price.toLocaleString("en-NG")}</span>}<span className="text-[13px] text-white/70">all nine results and your biological age · pay when we confirm on WhatsApp</span></p>
      </div>
      <ol className="grid gap-3 border-b border-line px-5 py-5 md:grid-cols-3 md:px-8">
        {[
          ["whatsapp", "Book on WhatsApp", "Pick a day and time that suits you."],
          ["home", "We come to your home", "A trained health worker takes a small blood sample."],
          ["clipboard", "Get your result", "In 2 to 3 days, on your dashboard and by email."],
        ].map(([icon, title, text], i) => (
          <li key={title} className="flex gap-3">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Icon name={icon as IconName} size={18} strokeWidth={2.2} />
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">{i + 1}</span>
            </span>
            <span><span className="block font-semibold">{title}</span><span className="block text-[13px] text-muted">{text}</span></span>
          </li>
        ))}
      </ol>
      <div className="grid gap-6 px-5 py-5 md:grid-cols-2 md:px-8 md:py-7">
        <div>
          <p className="text-[12.5px] font-semibold tracking-[0.06em] text-primary uppercase">What&apos;s tested</p>
          <ul className="mt-2 flex flex-col gap-1.5 text-[14px]">
            {BIO_AGE_TESTS.map((t) => <li key={t} className="flex gap-2"><Icon name="check" size={16} strokeWidth={2.4} className="mt-1 shrink-0 text-primary" />{t}</li>)}
          </ul>
        </div>
        <div>
          <p className="text-[12.5px] font-semibold tracking-[0.06em] text-primary uppercase">Before the test</p>
          <ul className="mt-2 flex flex-col gap-1.5 text-[14px]">
            {BIO_AGE_PREP.map((t) => <li key={t} className="flex gap-2"><Icon name="clock" size={16} strokeWidth={2.2} className="mt-1 shrink-0 text-primary" />{t}</li>)}
          </ul>
          <p className="mt-4 text-[13px] text-muted">Re-test every 6 to 12 months to watch it change.</p>
        </div>
      </div>
      <div className="flex flex-col gap-3 border-t border-line px-5 py-4 md:flex-row md:items-center md:justify-between md:px-8">
        {memberCode ? (
          <p className="text-[13px] text-muted">Your message will include your Poveon ID, <b className="font-mono text-ink">{memberCode}</b>, so your result goes straight to your dashboard.</p>
        ) : (
          <p className="text-[13px] text-muted"><Link href="/login?next=/home-tests" className="font-semibold text-primary underline">Log in</Link> first, so your result goes straight to your dashboard.</p>
        )}
        <WhatsAppButton size="sm" message={withMemberId(member != null ? "Hello, I'd like to book the Biological Age Check. I'm a Poveon plan member." : "Hello, I'd like to book the Biological Age Check.", memberCode)} className="shrink-0 self-start md:self-auto">Book on WhatsApp</WhatsAppButton>
      </div>
    </section>
  );
}
