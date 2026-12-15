import Image from "next/image";
import Link from "next/link";
import { TrustedTools } from "@/components/trusted-tools";
import { BioAgeTeaser } from "@/components/bio-age-teaser";
import { currentUser } from "@/lib/supabase/server";
import { consultsOn } from "@/lib/help";
import { site } from "@/config/site";
import { whatsappShareLink } from "@/lib/whatsapp";
import { Icon } from "@/components/icons";
import { StartButton } from "./start-button";
import { HeroStickers } from "./hero-stickers";
import { BodyMap } from "@/components/body-map";
import { CountUp, Reveal } from "@/components/reveal";
import { ExplainerVideo } from "@/components/explainer-video";
import { DrPoveShowcase } from "@/components/dr-pove-showcase";
import { SiteHeader } from "@/components/page-hero";
import { READY_TOOLS } from "@/lib/tools/registry";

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

const STATS: { big: string; small: string; dot: string }[] = [
  { big: "10", small: "minutes, on your phone", dot: "bg-[#FFC23D]" },
  { big: "8", small: "results, in plain words", dot: "bg-[#E2553A]" },
  { big: String(READY_TOOLS.length), small: "health tools to feel better", dot: "bg-[#5B7FBF]" },
  { big: "1", small: "place for the whole family's health", dot: "bg-brand" },
];

const PARTNERS = [
  { name: "SYNLAB", style: "font-display font-extrabold tracking-[0.08em]" },
  { name: "Cerba Lancet", style: "font-display font-bold tracking-tight" },
  { name: "Foremost Radiology", style: "font-display font-semibold tracking-tight" },
];

const label = "text-[12px] font-semibold tracking-[0.18em] uppercase text-muted";
/** Big boxes stay light: frosted white with a thin white edge. */
const panel = "rounded-[32px] border border-white bg-surface/75 shadow-[var(--shadow-sm)]";
const h2 = "mt-4 text-[34px] leading-[1.04] font-bold tracking-[-0.02em] text-ink md:text-[52px]";
const darkBtn = "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-ink px-6 text-[16px] font-semibold whitespace-nowrap text-white transition hover:bg-primary-hover";
const lightBtn = "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-6 text-[16px] font-semibold whitespace-nowrap text-ink transition hover:bg-surface-2";
const wrap = "mx-auto w-full max-w-6xl px-5 md:px-8";


export const dynamic = "force-dynamic";

export default async function HomePage() {
  // The Biological Age Check is only teased here: no price or booking until people log in.
  const loggedIn = !!(await currentUser().catch(() => null));

  return (
    <main className="w-full pb-10">
      <SiteHeader light />

      {/* ---------------- Hero: light and calm, one real photo ---------------- */}
      <section className={`${wrap} grid items-center gap-10 pt-4 pb-12 md:grid-cols-[1.1fr_1fr] md:gap-14 md:pt-10 md:pb-20`}>
        <div>
          <h1 style={{ "--d": "80ms" } as React.CSSProperties} className="pv-rise text-[48px] leading-[0.98] font-bold tracking-[-0.03em] text-ink md:text-[80px]">
            How healthy are you, <span className="text-subtle">really?</span>
          </h1>
          <p style={{ "--d": "180ms" } as React.CSSProperties} className="pv-rise mt-6 max-w-md text-[18px] leading-relaxed text-muted md:text-[20px]">
            Your wellbeing, heart age, diabetes and kidney risk, and more. Ten minutes, on your phone.
          </p>
          <div style={{ "--d": "280ms" } as React.CSSProperties} className="pv-rise mt-8 max-w-md"><StartButton /></div>
          <p style={{ "--d": "360ms" } as React.CSSProperties} className="pv-rise mt-5 flex items-center gap-2 text-[13px] text-subtle">
            <Icon name="shield" size={16} strokeWidth={2} /> Built on WHO screening tools. Private. Not a diagnosis.
          </p>
        </div>

        {/* A real person, with fun facts people find out along the way */}
        <div style={{ "--d": "150ms" } as React.CSSProperties} className="pv-zoom relative pb-8 md:pb-0" aria-label="Things you'll find out along the way">
          <div className="pv-photo aspect-[5/4] rounded-[32px]">
            <Image src="/photos/celebrate.jpg" alt="A smiling man celebrating" fill priority sizes="(min-width: 768px) 45vw, 100vw" className="object-cover object-[60%_40%]" />
          </div>
          <div className="pv-bob absolute top-10 -left-2 rounded-[20px] border border-white bg-surface/90 px-4 py-3 text-ink shadow-[var(--shadow-md)] backdrop-blur md:top-14 md:-left-10 md:px-5 md:py-4">
            <p className="text-[12px] font-semibold text-muted">Days you&apos;ve been alive</p>
            <p className="mt-1 font-display text-[26px] leading-none font-bold tracking-tight md:text-[34px]">11,688</p>
          </div>
          <HeroStickers />
        </div>
      </section>

      {/* ---------------- The check in numbers: light tiles, a coloured dot each ---------------- */}
      <section className={`${wrap} grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4`} aria-label="The check in numbers">
        {STATS.map((s) => (
          <div key={s.big} className={`${panel} p-5 md:p-7`}>
            <span className={`block h-2.5 w-2.5 rounded-full ${s.dot}`} aria-hidden="true" />
            <p className="mt-4 font-display text-[48px] leading-none font-bold tracking-[-0.04em] text-ink md:text-[72px]"><CountUp to={Number(s.big)} /></p>
            <p className="mt-2 max-w-[14rem] text-[15px] leading-snug text-muted md:text-[16px]">{s.small}</p>
          </div>
        ))}
      </section>

      {/* ---------------- Explainer video ---------------- */}
      <section className={`${wrap} pt-16 md:pt-24`} aria-labelledby="watch">
        <Reveal className="grid items-end gap-6 md:grid-cols-[1.2fr_1fr] md:gap-16">
          <div>
            <p className={label}>See it in 90 seconds</p>
            <h2 id="watch" className={h2}>How Poveon works.</h2>
          </div>
          <p className="max-w-md text-[17px] text-muted">The check, your results, the check-ups you&apos;re due for, a plan that&apos;s truly yours, your whole family, and Dr Pove. All in 90 seconds.</p>
        </Reveal>
        <Reveal delay={120} className={`${panel} mt-8 p-2 md:p-3`}>
          <ExplainerVideo src="/video/poveon-explainer.mp4" poster="/video/poveon-explainer-poster.jpg" minutes="90 sec" />
        </Reveal>
      </section>

      {/* ---------------- Real people ---------------- */}
      <section className={`${wrap} pt-16 md:pt-24`} aria-labelledby="for-you">
        <Reveal className="grid items-end gap-6 md:grid-cols-[1.2fr_1fr] md:gap-16">
          <h2 id="for-you" className={h2}>Health checks for real life.</h2>
          <p className="max-w-md text-[17px] text-muted">Busy parents, grandparents, young professionals, the gym crew and the gym-shy. Ten minutes tells you where you stand, and what to do next.</p>
        </Reveal>
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr_1fr] md:gap-4">
          <Reveal className="pv-photo col-span-2 aspect-[3/2] md:col-span-1 md:aspect-auto md:h-[420px]">
            <Image src="/photos/women-group.jpg" alt="Four women laughing together in sportswear" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </Reveal>
          <Reveal delay={120} className="pv-photo aspect-[3/4] md:aspect-auto md:h-[420px]">
            <Image src="/photos/man-glasses.jpg" alt="A smiling man in glasses with his arms folded" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover object-[62%_50%]" />
          </Reveal>
          <Reveal delay={240} className="pv-photo aspect-[3/4] md:aspect-auto md:h-[420px]">
            <Image src="/photos/elder-woman.jpg" alt="An older woman in a blue and yellow wrapper and headtie, laughing" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover object-[50%_30%]" />
          </Reveal>
        </div>
      </section>

      {/* ---------------- What you'll find out ---------------- */}
      <section className={`${wrap} pt-16 md:pt-24`} aria-labelledby="find-out">
        <div className={`${panel} grid gap-8 p-5 md:grid-cols-[1fr_1.6fr] md:gap-14 md:p-10`}>
          <Reveal>
            <p className={label}>What you&apos;ll find out</p>
            <h2 id="find-out" className={h2}>Eight things worth knowing.</h2>
            <p className="mt-4 max-w-sm text-[17px] text-muted">Each result in plain words, with what to do next. No jargon, no scare tactics.</p>
            <div className="pv-photo mt-8 hidden aspect-[4/3] md:block">
              <Image src="/photos/food.jpg" alt="Water, greens, kiwi, banana and an apple on a green table" fill sizes="30vw" className="object-cover" />
            </div>
          </Reveal>
          <ol className="grid gap-2.5 sm:grid-cols-2">
            {FINDINGS.map(([t, d], i) => (
              <Reveal as="li" key={t} delay={(i % 2) * 90 + Math.floor(i / 2) * 50} className="flex gap-4 rounded-[22px] border border-line bg-surface p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink font-display text-[13px] font-bold text-white tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="text-[17px] font-semibold tracking-tight">{t}</h3>
                  <p className="mt-1 text-[14px] leading-snug text-muted">{d}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------- Body map ---------------- */}
      <section className={`${wrap} pt-16 md:pt-24`} aria-labelledby="explore">
        <div className={`${panel} p-5 md:p-10`}>
          <Reveal>
            <p className={label}>What we check</p>
            <h2 id="explore" className={`${h2} max-w-2xl`}>Tap the body to see what we look at.</h2>
            <p className="mt-4 max-w-xl text-[17px] text-muted">Each part opens a full guide: what it means, how to improve it, and when to see a doctor.</p>
          </Reveal>
          <div className="mt-8"><BodyMap mode="explore" /></div>
        </div>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section className={`${wrap} pt-16 md:pt-24`} aria-labelledby="how">
        <div className={`${panel} p-5 md:p-10`}>
          <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
            <Reveal>
              <p className={label}>How it works</p>
              <h2 id="how" className={h2}>Three steps. That&apos;s it.</h2>
              <ol className="mt-8 grid gap-3">
                {[
                  ["Chat", "Answer friendly questions, one at a time. Most are a single tap."],
                  ["See your results", "Straight away, in plain words, with a copy sent to your email."],
                  ["Take the next step", consultsOn ? "Talk to a doctor, book a lab test, or check again later." : "Chat with our team, book a lab test, or check again later."],
                ].map(([t, d], i) => (
                  <li key={t} className="flex gap-4 rounded-[22px] border border-line bg-surface p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-display text-[17px] font-bold text-white">{i + 1}</span>
                    <span><span className="block text-[18px] font-semibold">{t}</span><span className="mt-0.5 block text-[15px] text-muted">{d}</span></span>
                  </li>
                ))}
              </ol>
            </Reveal>
            <Reveal delay={120} className="pv-photo aspect-[4/3] md:aspect-[4/5]">
              <Image src="/photos/phone-woman.jpg" alt="A woman smiling at her phone on a sofa" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------- For the family: a pale sage box ---------------- */}
      <section className={`${wrap} pt-16 md:pt-24`} aria-labelledby="family">
        <div className="grid items-center gap-8 rounded-[32px] border border-white bg-primary-soft p-5 md:grid-cols-[1fr_1.1fr] md:gap-14 md:p-10">
          <Reveal>
            <p className={label}>For the people you love</p>
            <h2 id="family" className={h2}>Do it for yourself. And do it for your family member.</h2>
            <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted">The people who raised you deserve to walk into their next check-up knowing what to ask. The questions take about ten minutes and are simple enough to answer together.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/family-check" className={darkBtn}>
                <Icon name="family" size={20} strokeWidth={2} /> Check on someone you love
              </Link>
              <a href={whatsappShareLink(`I just checked my health on ${site.appName}. Do yours too: ${site.siteUrl}`)} target="_blank" rel="noopener noreferrer" className={lightBtn}>
                <Icon name="whatsapp" className="h-5 w-5" /> Send it on WhatsApp
              </a>
            </div>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">
              Answer together or for them. Health checks for parents, plus strength and falls checks after 60. Growth charts, vaccines and milestones for children.
            </p>
          </Reveal>
          <div className="grid grid-cols-2 gap-3">
            <Reveal delay={120} className="pv-photo row-span-2 rounded-[24px]">
              <Image src="/photos/open-arms.jpg" alt="A smiling young man in glasses holding his arms out" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover object-[50%_20%]" />
            </Reveal>
            <Reveal delay={240} className="pv-photo aspect-[4/5] rounded-[24px]">
              <Image src="/photos/mama-blue.jpg" alt="An older woman in a blue blouse, smiling" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover object-[50%_30%]" />
            </Reveal>
            <Reveal delay={360} className="pv-photo aspect-[4/5] rounded-[24px]">
              <Image src="/photos/papa-hat.jpg" alt="An older man in glasses and a hat, smiling" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover object-top" />
            </Reveal>
            <Reveal delay={480} className="pv-photo col-span-2 aspect-[16/9] rounded-[24px]">
              <Image src="/photos/mom-baby.jpg" alt="A smiling mother holding her wide-eyed baby" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-[50%_35%]" />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------- Dr Pove: the AI doctor model, with a call that plays itself ---------------- */}
      <section className={`${wrap} pt-16 md:pt-24`} aria-labelledby="dr-pove">
        <Reveal><DrPoveShowcase /></Reveal>
      </section>

      <div className={wrap}>
        <Reveal><BioAgeTeaser loggedIn={loggedIn} className="pt-16 md:pt-24" photo={{ src: "/photos/women-flex.jpg", alt: "Two women flexing their arms and smiling" }} /></Reveal>
      </div>

      {/* ---------------- Lab partners (names as text, not their official logos) ---------------- */}
      <section className={`${wrap} py-14 md:py-20`} aria-labelledby="partners">
        <p id="partners" className={`${label} text-center`}>Tests done with trusted labs</p>
        <ul className="mt-6 grid grid-cols-1 items-center gap-6 sm:grid-cols-3 sm:gap-4">
          {PARTNERS.map((p) => (
            <Reveal as="li" key={p.name} delay={PARTNERS.indexOf(p) * 100} className="flex flex-col items-center text-center text-ink/60 transition-colors hover:text-ink">
              <span className={`text-[26px] leading-none whitespace-nowrap md:text-[32px] ${p.style}`}>{p.name}</span>
            </Reveal>
          ))}
        </ul>
      </section>

      <div className={`${wrap} pb-8`}><TrustedTools /></div>

      {/* ---------------- Privacy + last call ---------------- */}
      <section className={wrap} aria-labelledby="private">
        <div className={`${panel} grid items-center gap-8 p-5 md:grid-cols-[1.4fr_1fr] md:p-10`}>
          <Reveal>
            <p className={label}>Private by design</p>
            <h2 id="private" className={h2}>Your answers are yours.</h2>
            <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-muted">
              They stay on your phone until you ask for your results. We keep them under the Nigeria Data Protection Act, never sell them, and you can delete them at any time.{" "}
              <Link href="/privacy" className="font-semibold text-ink underline underline-offset-2">Privacy notice</Link>
            </p>
          </Reveal>
          <Reveal delay={150} className="w-full md:max-w-sm md:justify-self-end">
            <div className="pv-photo mb-5 aspect-[3/2] rounded-[24px]">
              <Image src="/photos/stretch.jpg" alt="A smiling woman stretching" fill sizes="(min-width: 768px) 30vw, 100vw" className="object-cover object-[55%_30%]" />
            </div>
            <StartButton compact />
          </Reveal>
        </div>
      </section>
    </main>
  );
}
