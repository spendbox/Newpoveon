import Image from "next/image";
import Link from "next/link";
import { TrustedTools } from "@/components/trusted-tools";
import { BioAgeTeaser } from "@/components/bio-age-teaser";
import { currentUser } from "@/lib/supabase/server";
import { consultsOn } from "@/lib/help";
import { features, site } from "@/config/site";
import { whatsappShareLink } from "@/lib/whatsapp";
import { Icon } from "@/components/icons";
import { StartButton } from "./start-button";
import { HeroStickers } from "./hero-stickers";
import { BodyMap } from "@/components/body-map";
import { PatternStrip } from "@/components/pattern-strip";
import { CountUp, Reveal } from "@/components/reveal";
import { ExplainerVideo } from "@/components/explainer-video";
import { SiteHeader } from "@/components/page-hero";
import { toolBySlug } from "@/lib/tools/registry";
import { cardImage, PERSONALITIES, type PersonalityId } from "@/lib/personality";

const FINDINGS: [string, string][] = [
  ["Wellbeing (last 2 weeks)", "How you've really been feeling, out of 100."],
  ["Heart age", "And your 10-year risk of heart attack or stroke."],
  ["Diabetes risk", "Whether a sugar test is a good idea."],
  ["Kidney risk", "Whether you might have hidden kidney disease."],
  ["Sleep", "Hours, snoring and signs of sleep apnoea."],
  ["Mood and stress", "A gentle check on low mood and worry."],
  ["Body and blood pressure", "BMI, waist and blood pressure, in plain words."],
  ["Check-ups you're due", "Screenings to book, based on your age and sex."],
];

const STATS: { big: string; small: string; bg: string; ink: string }[] = [
  { big: "10", small: "minutes, on your phone", bg: "bg-[#FFD166]", ink: "text-[#161B22]" },
  { big: "8", small: "results, in plain words", bg: "bg-[#D9452B]", ink: "text-white" },
  { big: "50", small: "health personalities to discover", bg: "bg-[#1D2A4D]", ink: "text-white" },
  { big: "0", small: "needles. Just questions", bg: "bg-[#8FD3BF]", ink: "text-[#161B22]" },
];

const SHOWCASE: PersonalityId[] = ["sunny-lion", "cool-owl", "jollof-baobab", "curious-cheetah"];

const PARTNERS = [
  { name: "SYNLAB", style: "font-display font-extrabold tracking-[0.08em]" },
  { name: "Cerba Lancet", style: "font-display font-bold tracking-tight" },
  { name: "Foremost Radiology", style: "font-display font-semibold tracking-tight" },
];

const label = "text-[12px] font-semibold tracking-[0.18em] uppercase";
const wrap = "mx-auto w-full max-w-6xl px-5 md:px-8";


const HOME_TOOLS = ["calm-meter", "bp-week", "sleep-reset", "genotype"].map((x) => toolBySlug(x)!);
export const dynamic = "force-dynamic";

export default async function HomePage() {
  // The Biological Age Check is only teased here: no price or booking until people log in.
  const loggedIn = !!(await currentUser().catch(() => null));
  const services = [
    { href: "/doctor", short: consultsOn ? "Get help" : "Chat with our team", title: consultsOn ? "Get help with a concern" : "Chat with our team", text: consultsOn ? "We match you with the right doctor, at a time that suits you." : "Questions about your results, a symptom, a test or a medicine? Message us on WhatsApp.", chip: "bg-[#8FD3BF]" },
    { href: "/home-tests", short: "Lab tests", title: "Lab tests at home", text: "Full health checks, heart, diabetes, fertility and more. Samples collected at your door.", chip: "bg-[#FFD166]" },
    { href: "/medication", short: "Medicines", title: "Medication delivery", text: "Any medicine, even rare or imported ones, sourced by our partners.", chip: "bg-[#D9452B]" },
    ...(features.familyCare ? [{ href: "/family", short: "Family care", title: "Care for parents in Nigeria", text: "A named doctor, checks at home and a monthly report, for family living abroad.", chip: "bg-[#1D2A4D]" }] : []),
  ];

  return (
    <main className="w-full">
      {/* ---------------- Hero: dark, big and confident ---------------- */}
      <div className="bg-[#161B22] text-white">
        <SiteHeader />

        <section className={`${wrap} grid items-center gap-10 pt-8 pb-14 md:grid-cols-[1.15fr_1fr] md:gap-14 md:pt-16 md:pb-24`}>
          <div>
            <h1 style={{ "--d": "80ms" } as React.CSSProperties} className="pv-rise text-[52px] leading-[0.95] font-bold tracking-[-0.03em] text-white md:text-[88px]">
              How healthy are you, <span className="text-[#FFD166]">really?</span>
            </h1>
            <p style={{ "--d": "180ms" } as React.CSSProperties} className="pv-rise mt-6 max-w-md text-[18px] leading-relaxed text-white/75 md:text-[20px]">
              Your wellbeing, heart age, diabetes and kidney risk, and more. Ten minutes, on your phone.
            </p>
            <div style={{ "--d": "280ms" } as React.CSSProperties} className="pv-rise mt-8 max-w-md"><StartButton tone="sun" /></div>
            <Link href="/family-check" style={{ "--d": "320ms" } as React.CSSProperties} className="pv-rise mt-3 flex max-w-md min-h-[54px] items-center justify-center gap-2 rounded-[var(--radius-md)] px-6 text-[16px] font-semibold whitespace-nowrap text-white ring-1 ring-white/30 transition hover:bg-white/10">
              <Icon name="family" size={20} strokeWidth={2} /> Check a family member
            </Link>
            <p style={{ "--d": "360ms" } as React.CSSProperties} className="pv-rise mt-5 flex items-center gap-2 text-[13px] text-white/55">
              <Icon name="shield" size={16} strokeWidth={2} /> Built on WHO screening tools. Private. Not a diagnosis.
            </p>
            <nav style={{ "--d": "420ms" } as React.CSSProperties} className="pv-rise mt-6 flex flex-wrap gap-2 md:hidden" aria-label="Other ways we help">
              {services.map((s) => (
                <Link key={s.href} href={s.href} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-2 text-[14px] font-medium whitespace-nowrap text-white ring-1 ring-white/15 active:bg-white/20">
                  <span className={`h-2 w-2 rounded-full ${s.chip}`} aria-hidden="true" />{s.short}
                </Link>
              ))}
            </nav>
          </div>

          {/* A real person, with fun facts people find out along the way */}
          <div style={{ "--d": "150ms" } as React.CSSProperties} className="pv-zoom relative pb-8 md:pb-0" aria-label="Things you'll find out along the way">
            <div className="relative aspect-[5/4] overflow-hidden rounded-[28px] bg-black">
              <Image src="/photos/celebrate.jpg" alt="A smiling man celebrating" fill priority sizes="(min-width: 768px) 45vw, 100vw" className="object-cover object-[60%_40%]" />
            </div>
            <div className="pv-bob absolute top-12 -left-2 rotate-[-4deg] rounded-[18px] bg-[#FFD166] px-4 py-3 text-[#161B22] shadow-[0_14px_30px_rgba(0,0,0,0.35)] md:top-16 md:-left-10 md:px-5 md:py-4">
              <p className="text-[12px] font-semibold opacity-75">Days you&apos;ve been alive</p>
              <p className="mt-1 font-display text-[26px] leading-none font-bold tracking-tight md:text-[34px]">11,688</p>
            </div>
            <HeroStickers />
          </div>
        </section>
      </div>
      <PatternStrip />

      {/* ---------------- Colour-block numbers ---------------- */}
      <section className="grid grid-cols-2 md:grid-cols-4" aria-label="The check in numbers">
        {STATS.map((s) => (
          <div key={s.big} className={`${s.bg} ${s.ink} px-5 py-8 md:px-8 md:py-14`}>
            <p className="font-display text-[56px] leading-none font-bold tracking-[-0.04em] md:text-[96px]"><CountUp to={Number(s.big)} /></p>
            <p className="mt-3 max-w-[14rem] text-[15px] leading-snug font-medium opacity-85 md:text-[17px]">{s.small}</p>
          </div>
        ))}
      </section>

      {/* ---------------- Explainer video ---------------- */}
      <section className={`${wrap} pt-16 md:pt-28`} aria-labelledby="watch">
        <Reveal className="grid items-end gap-6 md:grid-cols-[1.2fr_1fr] md:gap-16">
          <div>
            <p className={`${label} text-primary`}>See it in a minute</p>
            <h2 id="watch" className="mt-4 text-[38px] leading-[1.02] font-bold tracking-[-0.02em] md:text-[56px]">How Poveon works.</h2>
          </div>
          <p className="max-w-md text-[17px] text-muted">The check, your results, the check-ups you&apos;re due for, a plan that&apos;s truly yours, and your whole family. All in one minute.</p>
        </Reveal>
        <Reveal delay={120} className="mt-10">
          <ExplainerVideo src="/video/poveon-explainer.mp4" poster="/video/poveon-explainer-poster.jpg" />
        </Reveal>
      </section>

      {/* ---------------- Real people ---------------- */}
      <section className={`${wrap} pt-16 md:pt-28`} aria-labelledby="for-you">
        <Reveal className="grid items-end gap-6 md:grid-cols-[1.2fr_1fr] md:gap-16">
          <h2 id="for-you" className="text-[38px] leading-[1.02] font-bold tracking-[-0.02em] md:text-[56px]">Health checks for real life.</h2>
          <p className="max-w-md text-[17px] text-muted">Busy parents, grandparents, young professionals, the gym crew and the gym-shy. Ten minutes tells you where you stand, and what to do next.</p>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr_1fr] md:gap-4">
          <Reveal className="pv-photo relative col-span-2 aspect-[3/2] overflow-hidden rounded-[24px] md:col-span-1 md:aspect-auto md:h-[420px]">
            <Image src="/photos/women-group.jpg" alt="Four women laughing together in sportswear" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </Reveal>
          <Reveal delay={120} className="pv-photo relative aspect-[3/4] overflow-hidden rounded-[24px] md:aspect-auto md:h-[420px]">
            <Image src="/photos/man-glasses.jpg" alt="A smiling man in glasses with his arms folded" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover object-[62%_50%]" />
          </Reveal>
          <Reveal delay={240} className="pv-photo relative aspect-[3/4] overflow-hidden rounded-[24px] md:aspect-auto md:h-[420px]">
            <Image src="/photos/elder-woman.jpg" alt="An older woman in a blue and yellow wrapper and headtie, laughing" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover object-[50%_30%]" />
          </Reveal>
        </div>
      </section>

      {/* ---------------- What you'll find out: an editorial list ---------------- */}
      <section className={`${wrap} py-16 md:py-28`} aria-labelledby="find-out">
        <div className="grid gap-10 md:grid-cols-[1fr_1.6fr] md:gap-16">
          <Reveal>
            <p className={`${label} text-primary`}>What you&apos;ll find out</p>
            <h2 id="find-out" className="mt-4 text-[38px] leading-[1.02] font-bold tracking-[-0.02em] md:text-[56px]">Eight things worth knowing.</h2>
            <p className="mt-4 max-w-sm text-[17px] text-muted">Each result in plain words, with what to do next. No jargon, no scare tactics.</p>
            <div className="pv-photo relative mt-8 hidden aspect-[4/3] overflow-hidden rounded-[24px] md:block">
              <Image src="/photos/food.jpg" alt="Water, greens, kiwi, banana and an apple on a green table" fill sizes="30vw" className="object-cover" />
            </div>
          </Reveal>
          <ol className="grid border-t border-ink/15 sm:grid-cols-2 sm:gap-x-10">
            {FINDINGS.map(([t, d], i) => (
              <Reveal as="li" key={t} delay={(i % 2) * 90 + Math.floor(i / 2) * 50} className="flex gap-4 border-b border-ink/15 py-5">
                <span className="w-8 shrink-0 font-display text-[15px] font-bold text-primary tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="text-[19px] font-semibold tracking-tight">{t}</h3>
                  <p className="mt-1 text-[15px] leading-snug text-muted">{d}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------- Personalities ---------------- */}
      <section className="overflow-hidden bg-[#1D2A4D] text-white" aria-labelledby="personalities">
        <div className={`${wrap} grid items-center gap-10 py-16 md:grid-cols-[1fr_1.2fr] md:py-24`}>
          <Reveal>
            <p className={`${label} text-[#FFD166]`}>Just for you</p>
            <h2 id="personalities" className="mt-4 text-[38px] leading-[1.02] font-bold tracking-[-0.02em] text-white md:text-[56px]">Which of 50 health personalities are you?</h2>
            <p className="mt-4 max-w-md text-[17px] text-white/70">Worked out from your everyday habits. A card you&apos;ll actually want to share, with none of your health details on it.</p>
          </Reveal>
          <Reveal delay={150} className="group flex justify-center">
            {SHOWCASE.map((id, i) => (
              <Image key={id} src={cardImage(id, true)} alt={PERSONALITIES[id].name} width={540} height={960}
                className={`w-[27%] max-w-[170px] rounded-[16px] shadow-[0_20px_40px_rgba(0,0,0,0.35)] ring-4 ring-[#1D2A4D] transition-transform duration-500 ease-out [transform:rotate(var(--r))_translateY(var(--y))] group-hover:[transform:rotate(calc(var(--r)*1.6))_translateY(calc(var(--y)-10px))] motion-reduce:transition-none ${i ? "-ml-[6%]" : ""}`}
                style={{ "--r": `${[-8, -2, 4, 10][i]}deg`, "--y": `${[10, -6, -6, 10][i]}px` } as React.CSSProperties} />
            ))}
          </Reveal>
        </div>
      </section>

      {/* ---------------- Body in numbers: the 30-second shareable card ---------------- */}
      <section className="overflow-hidden bg-[#F4EFE6]" aria-labelledby="numbers">
        <div className={`${wrap} grid items-center gap-10 py-16 md:grid-cols-[1.2fr_1fr] md:py-24`}>
          <Reveal>
            <p className={`${label} text-[#D9452B]`}>30 seconds, no sign-up</p>
            <h2 id="numbers" className="mt-4 text-[38px] leading-[1.02] font-bold tracking-[-0.02em] text-[#161B22] md:text-[56px]">How many times has your heart beaten?</h2>
            <p className="mt-4 max-w-md text-[17px] text-[#161B22]/70">Breaths, blinks, how far you&apos;ve walked and more, worked out from your birthday. Get a card to share. Your age never shows.</p>
            <Link href="/numbers" className="mt-8 inline-flex h-13 items-center gap-2 rounded-full bg-[#161B22] px-7 py-3.5 text-[16px] font-bold whitespace-nowrap text-white transition-transform hover:-translate-y-0.5">
              Show my numbers <Icon name="arrowRight" size={18} strokeWidth={2.4} />
            </Link>
          </Reveal>
          <Reveal delay={150} className="flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- a generated example card */}
            <img src="/numbers/image?d=1994-07-21&s=some&z=7&f=story" alt="An example body in numbers card: 1.2 billion heartbeats, breaths, distance walked and more" width={1080} height={1920} loading="lazy"
              className="w-[230px] rotate-[3deg] rounded-[20px] shadow-[0_24px_50px_rgba(16,34,29,0.3)] md:w-[300px]" />
          </Reveal>
        </div>
      </section>

      {/* ---------------- Tools ---------------- */}
      <section className={`${wrap} pt-16 md:pt-24`} aria-labelledby="tools">
        <Reveal>
        <p className={`${label} text-primary`}>Free health tools</p>
        <h2 id="tools" className="mt-4 max-w-2xl text-[38px] leading-[1.02] font-bold tracking-[-0.02em] md:text-[56px]">Feel the difference in 3 minutes.</h2>
        <p className="mt-4 max-w-xl text-[17px] text-muted">Watch your heart slow down as you breathe. Find your true blood pressure. Sleep better in 6 weeks. Each tool uses a method doctors trust.</p>
        </Reveal>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {HOME_TOOLS.map((t) => (
            <Link key={t.slug} href={`/tools/${t.slug}`} className="group flex items-center gap-4 rounded-[24px] border border-line bg-surface p-4 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] sm:flex-col sm:items-start sm:p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px]" style={{ background: t.tint, color: t.ink }}><Icon name={t.icon} size={24} strokeWidth={2.2} /></span>
              <span className="min-w-0 flex-1"><span className="block text-[18px] font-bold">{t.name}</span><span className="mt-0.5 block text-[14px] leading-snug text-muted">{t.tagline}</span></span>
              <Icon name="arrowRight" size={18} strokeWidth={2.4} className="shrink-0 text-primary sm:hidden" />
            </Link>
          ))}
        </div>
        <Link href="/tools" className="mt-6 inline-flex items-center gap-2 text-[16px] font-bold text-primary hover:underline">See all 14 tools <Icon name="arrowRight" size={18} strokeWidth={2.4} /></Link>
      </section>

      {/* ---------------- Body map ---------------- */}
      <section className={`${wrap} py-16 md:py-24`} aria-labelledby="explore">
        <Reveal>
        <p className={`${label} text-primary`}>What we check</p>
        <h2 id="explore" className="mt-4 max-w-2xl text-[38px] leading-[1.02] font-bold tracking-[-0.02em] md:text-[56px]">Tap the body to see what we look at.</h2>
        <p className="mt-4 max-w-xl text-[17px] text-muted">Each part opens a full guide: what it means, how to improve it, and when to see a doctor.</p>
        </Reveal>
        <div className="mt-10"><BodyMap mode="explore" /></div>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section className="bg-[#161B22] text-white" aria-labelledby="how">
        <div className={`${wrap} py-16 md:py-24`}>
          <div className="grid items-center gap-8 md:grid-cols-[1fr_1fr] md:gap-16">
            <Reveal>
            <p className={`${label} text-[#8FD3BF]`}>How it works</p>
            <h2 id="how" className="mt-4 text-[38px] leading-[1.02] font-bold tracking-[-0.02em] text-white md:text-[56px]">Three steps. That&apos;s it.</h2>
            </Reveal>
            <Reveal delay={120} className="pv-photo relative aspect-[3/2] overflow-hidden rounded-[24px]">
              <Image src="/photos/phone-woman.jpg" alt="A woman smiling at her phone on a sofa" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
            </Reveal>
          </div>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {[
              ["Chat", "Answer friendly questions, one at a time. Most are a single tap."],
              ["See your results", "Straight away, in plain words, with a copy sent to your email."],
              ["Take the next step", consultsOn ? "Talk to a doctor, book a lab test, or check again later." : "Chat with our team, book a lab test, or check again later."],
            ].map(([t, d], i) => (
              <Reveal as="li" key={t} delay={i * 120} className="border-t-2 border-[#FFD166] pt-5">
                <span className="font-display text-[64px] leading-none font-bold text-[#FFD166] md:text-[80px]">{i + 1}</span>
                <h3 className="mt-4 text-[22px] font-semibold text-white">{t}</h3>
                <p className="mt-2 max-w-xs text-[16px] text-white/70">{d}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------- For the family ---------------- */}
      <section className={`${wrap} pt-16 md:pt-24`} aria-labelledby="family">
        <div className="grid items-center gap-10 md:grid-cols-[1fr_1.15fr] md:gap-16">
          <Reveal>
            <p className={`${label} text-primary`}>For the people you love</p>
            <h2 id="family" className="mt-4 text-[38px] leading-[1.02] font-bold tracking-[-0.02em] md:text-[56px]">Do it for yourself. And do it for your family member.</h2>
            <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted">The people who raised you deserve to walk into their next check-up knowing what to ask. Ten minutes, no needles, and the questions are simple enough to answer together.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/family-check" className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-primary px-6 py-3.5 text-[16px] font-semibold text-white transition hover:bg-primary-hover">
                <Icon name="family" size={20} strokeWidth={2} /> Check on someone you love
              </Link>
              <a href={whatsappShareLink(`I just checked my health on ${site.appName}. Ten minutes, no needles. Do yours too: ${site.siteUrl}`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-line-strong bg-surface px-6 py-3.5 text-[16px] font-semibold text-ink transition hover:border-ink/40">
                <Icon name="whatsapp" className="h-5 w-5" /> Send it on WhatsApp
              </a>
            </div>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">
              Answer together or for them. Health checks for parents, plus strength and falls checks after 60. Growth charts, vaccines and milestones for children.
            </p>
          </Reveal>
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            <Reveal delay={120} className="pv-photo relative row-span-2 overflow-hidden rounded-[24px]">
              <Image src="/photos/open-arms.jpg" alt="A smiling young man in glasses holding his arms out" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover object-[50%_20%]" />
            </Reveal>
            <Reveal delay={240} className="pv-photo relative aspect-[4/5] overflow-hidden rounded-[24px]">
              <Image src="/photos/mama-blue.jpg" alt="An older woman in a blue blouse, smiling" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover object-[50%_30%]" />
            </Reveal>
            <Reveal delay={360} className="pv-photo relative aspect-[4/5] overflow-hidden rounded-[24px]">
              <Image src="/photos/papa-hat.jpg" alt="An older man in glasses and a hat, smiling" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover object-top" />
            </Reveal>
            <Reveal delay={480} className="pv-photo relative col-span-2 aspect-[16/9] overflow-hidden rounded-[24px]">
              <Image src="/photos/mom-baby.jpg" alt="A smiling mother holding her wide-eyed baby" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-[50%_35%]" />
            </Reveal>
          </div>
        </div>
      </section>

      <div className={wrap}>
        <Reveal><BioAgeTeaser loggedIn={loggedIn} className="pt-16 md:pt-24" photo={{ src: "/photos/women-flex.jpg", alt: "Two women flexing their arms and smiling" }} /></Reveal>
      </div>

      {/* ---------------- Services: big rows ---------------- */}
      <section className={`${wrap} py-16 md:py-24`} aria-labelledby="services">
        <Reveal>
        <p className={`${label} text-primary`}>Care when you need it</p>
        <h2 id="services" className="mt-4 text-[38px] leading-[1.02] font-bold tracking-[-0.02em] md:text-[56px]">From results to real help.</h2>
        </Reveal>
        <ul className="mt-10 border-t border-ink/15">
          {services.map((s, i) => (
            <Reveal as="li" key={s.href} delay={i * 90} className="border-b border-ink/15">
              <Link href={s.href} className="group flex items-center gap-4 py-6 md:gap-8 md:py-8">
                <span className={`h-12 w-3 shrink-0 rounded-full transition-[height] duration-300 group-hover:h-16 md:h-16 md:group-hover:h-20 ${s.chip}`} aria-hidden="true" />
                <span className="min-w-0 flex-1 md:flex md:items-center md:gap-8">
                  <span className="block font-display text-[24px] leading-tight font-bold tracking-tight md:w-[26rem] md:shrink-0 md:text-[36px]">{s.title}</span>
                  <span className="mt-1 block text-[15px] text-muted md:mt-0 md:text-[16px]">{s.text}</span>
                </span>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-ink/20 transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-white">
                  <Icon name="arrowRight" size={20} strokeWidth={2} className="transition-transform duration-300 group-hover:translate-x-0.5" />
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* ---------------- Lab partners (names as text, not their official logos) ---------------- */}
      <section className={`${wrap} pb-16 md:pb-24`} aria-labelledby="partners">
        <p id="partners" className={`${label} text-center text-muted`}>Tests done with trusted labs</p>
        <ul className="mt-8 grid grid-cols-1 items-center gap-6 sm:grid-cols-3 sm:gap-4">
          {PARTNERS.map((p) => (
            <Reveal as="li" key={p.name} delay={PARTNERS.indexOf(p) * 100} className="flex flex-col items-center text-center text-ink/70 transition-colors hover:text-ink">
              <span className={`text-[28px] leading-none whitespace-nowrap md:text-[34px] ${p.style}`}>{p.name}</span>
            </Reveal>
          ))}
        </ul>
      </section>

      <div className={`${wrap} pb-8`}><TrustedTools /></div>

      {/* ---------------- Privacy + last call ---------------- */}
      <PatternStrip />
      <section className="bg-[#FFD166] text-[#161B22]" aria-labelledby="private">
        <div className={`${wrap} grid items-end gap-8 py-16 md:grid-cols-[1.4fr_1fr] md:py-24`}>
          <Reveal>
            <p className={`${label} opacity-70`}>Private by design</p>
            <h2 id="private" className="mt-4 text-[38px] leading-[1.02] font-bold tracking-[-0.02em] text-[#161B22] md:text-[56px]">Your answers are yours.</h2>
            <p className="mt-4 max-w-lg text-[17px] leading-relaxed opacity-80">
              They stay on your phone until you ask for your results. We keep them under the Nigeria Data Protection Act, never sell them, and you can delete them at any time.{" "}
              <Link href="/privacy" className="font-semibold underline underline-offset-2">Privacy notice</Link>
            </p>
          </Reveal>
          <Reveal delay={150} className="w-full md:max-w-sm md:justify-self-end">
            <div className="pv-photo relative mb-6 aspect-[3/2] overflow-hidden rounded-[24px] ring-4 ring-[#161B22]">
              <Image src="/photos/stretch.jpg" alt="A smiling woman stretching" fill sizes="(min-width: 768px) 30vw, 100vw" className="object-cover object-[55%_30%]" />
            </div>
            <StartButton compact tone="ink" />
          </Reveal>
        </div>
      </section>
    </main>
  );
}
