import { ExplainerVideo } from "@/components/explainer-video";
import { ScrollReveal } from "@/components/scroll-reveal";
import Image from "next/image";
import { SiteHeader } from "@/components/page-hero";
import { Icon, type IconName } from "@/components/icons";
import { PoveonMark } from "@/components/poveon-mark";
import { callSettings } from "@/lib/pove-call/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MinutesPicker } from "@/components/landing/minutes-picker";
import { currentCaller } from "@/lib/supabase/server";
import { impactCached, proofStats } from "@/lib/impact";
import { ProofStats } from "@/components/landing/proof-stats";

const wrap = "mx-auto w-full max-w-6xl px-5 md:px-8";

export const dynamic = "force-dynamic";

/** The home page: talking to Dr. Pove comes first. No account needed to pay and start; log in to keep your care. */
export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ price }, caller, sp, done] = await Promise.all([callSettings().catch(() => ({ price: 150 })), currentCaller().catch(() => null), searchParams, impactCached()]);
  const proof = proofStats(done);
  const signedIn = !!caller && !caller.is_anonymous;
  // Logged in: home is the dashboard (the logo, "cancel" and every link home end up there). The landing page
  // is for visitors and guests; ?site=1 still opens it (the admin's "Open the website" link).
  if (signedIn && !sp.site) redirect("/account");
  const guest = !!caller?.is_anonymous; // paid for Dr. Pove without an account
  const reasons: [IconName, string][] = [
    ["warning", "Headache or fever"], ["heart", "Blood pressure readings"], ["family", "My child is unwell"], ["flask", "Explain my lab results"],
    ["drop", "Sugar levels"], ["moon", "Sleep, stress and mood"], ["female", "Women's health"], ["pill", "Questions about a medicine"],
  ];
  return (
    <main className="w-full bg-ground pb-0">
      <ScrollReveal />
      <SiteHeader light />
      {guest && (
        <div className={`${wrap} pb-2`}>
          <Link href="/talk" className="flex items-center justify-between gap-3 rounded-2xl bg-[#136F58] px-4 py-3 text-[15px] font-semibold text-white">
            <span>Welcome back. Your minutes and calls with Dr. Pove are here.</span>
            <Icon name="arrowRight" size={18} strokeWidth={2.4} className="shrink-0" />
          </Link>
        </div>
      )}

      {/* ---------------- Hero: the call is the product ---------------- */}
      <section className={`${wrap} grid items-center gap-10 pt-4 pb-14 md:grid-cols-[1.05fr_1fr] md:gap-14 md:pt-10 md:pb-20`}>
        <div>
          <h1 className="lp-in mt-2 text-[46px] leading-[0.98] font-bold tracking-[-0.03em] text-ink md:text-[76px]">
            Feeling unwell? <span className="lp-mark text-[#136F58]">Talk to Dr.&nbsp;Pove</span> now.
          </h1>
          <p className="lp-in mt-6 max-w-md text-[18px] leading-relaxed text-muted [--d:.12s] md:text-[20px]">
            Tell him what&apos;s wrong. He listens, asks the right questions and tells you what to do next, by voice or by text. No sign-up to start.
          </p>
          <div className="lp-in mt-8 flex max-w-md flex-col gap-3 [--d:.24s] sm:flex-row">
            <a href="#start" className="flex min-h-[60px] flex-1 items-center justify-center gap-2.5 rounded-2xl bg-[linear-gradient(160deg,#2FB08C,#136F58)] px-6 text-[18px] font-bold text-white shadow-[0_14px_30px_-12px_rgb(19_111_88/0.8)]">
              <Icon name="phone" size={21} strokeWidth={2.4} /> Talk to Dr. Pove
            </a>
            <a href="#how" className="flex min-h-[60px] items-center justify-center rounded-2xl bg-surface px-6 text-[16px] font-semibold ring-1 ring-line">How it works</a>
          </div>
          <p className="lp-in mt-4 text-[14px] text-muted [--d:.34s]">₦{price.toLocaleString("en-NG")} a minute · minutes you don&apos;t use are saved for your next call</p>
          {proof.length > 0 && <div className="lp-in mt-7 [--d:.38s]"><ProofStats stats={proof} /></div>}
          <p className="lp-in mt-5 flex items-start gap-2 text-[13px] text-subtle [--d:.42s]"><Icon name="shield" size={16} strokeWidth={2} className="mt-0.5 shrink-0" /> Dr. Pove is an AI doctor model, not a human doctor. Not a diagnosis. In an emergency call 112.</p>
        </div>

        {/* A real person on a call, with the live call card. */}
        <div className="relative pb-6 md:pb-0">
          <div className="lp-photo relative aspect-[4/5] overflow-hidden rounded-[32px] md:aspect-[5/6]">
            <Image src="/photos/phone-woman.jpg" alt="A woman talking on her phone" fill priority sizes="(min-width: 768px) 45vw, 100vw" className="lp-kb object-cover object-[50%_30%]" />
          </div>
          <div className="lp-card absolute right-3 bottom-3 left-3 rounded-[24px] bg-surface/95 p-4 shadow-[var(--shadow-lg)] ring-1 ring-white backdrop-blur md:-left-10 md:right-auto md:bottom-8 md:w-[340px]">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[linear-gradient(160deg,#2FB08C,#136F58)]"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface"><PoveonMark size={20} /></span></span>
              <div className="min-w-0 flex-1"><p className="text-[15px] font-bold">Dr. Pove</p><p className="text-[12px] text-good-text">● Listening…</p></div>
              <span className="rounded-lg bg-surface-2 px-2 py-1 font-display text-[13px] font-bold tabular-nums">08:42 left</span>
            </div>
            <div className="lp-wave mt-3 flex h-8 items-center justify-center gap-[3px]" aria-hidden="true">
              {[6, 14, 22, 12, 28, 18, 9, 24, 16, 30, 12, 20, 8, 26, 14, 10, 22, 6].map((h, i) => <span key={i} className="w-[4px] rounded-full bg-[#1F9A78]" style={{ height: h, opacity: 0.45 + (i % 4) * 0.15, animationDelay: `${(i % 6) * 0.12}s` }} />)}
            </div>
            <div className="mt-3 flex flex-col gap-2 text-[13.5px] leading-snug">
              <p className="lp-msg self-end rounded-2xl rounded-br-md bg-[#136F58] [--d:1.1s] px-3 py-2 text-white">I&apos;ve had a headache since yesterday.</p>
              <p className="lp-msg max-w-[92%] rounded-2xl rounded-bl-md bg-surface-2 [--d:1.9s] px-3 py-2">I&apos;m sorry. Is it on one side or all over? And have you checked your blood pressure recently?</p>
            </div>
          </div>
          <div className="lp-sticker absolute -top-3 right-4 rotate-3 rounded-2xl bg-[#FFD166] px-3 py-2 text-[13px] font-bold text-[#161B22] shadow-[var(--shadow-md)] md:-right-4">Remembers you next time</div>
        </div>
      </section>

      {/* ---------------- The explainer video ---------------- */}
      <section data-reveal className={`${wrap} pb-14 md:pb-20`}>
        <div className="mx-auto max-w-4xl">
          <p className="text-center text-[13px] font-bold tracking-[0.08em] text-[#136F58] uppercase">See it in action</p>
          <h2 className="mt-2 mb-6 text-center text-[30px] leading-tight font-bold tracking-tight md:text-[40px]">How a call with Dr. Pove works</h2>
          <ExplainerVideo src="/video/dr-pove-explainer.mp4" poster="/video/dr-pove-explainer-poster.jpg" minutes="3 min" />
        </div>
      </section>

      {/* ---------------- Start: pick minutes and pay ---------------- */}
      <section id="start" className={`${wrap} scroll-mt-20`}>
        <div data-reveal className="grid items-center gap-8 rounded-[36px] bg-[#EAF4EF] p-6 md:grid-cols-[1fr_440px] md:gap-12 md:p-12">
          <div>
            <p className="text-[13px] font-bold tracking-[0.08em] text-[#136F58] uppercase">Start in under a minute</p>
            <h2 className="mt-2 text-[34px] leading-tight font-bold tracking-tight md:text-[46px]">Choose your minutes, pay, and start talking.</h2>
            <ul className="mt-6 flex flex-col gap-3 text-[16px]">
              {["No account, no forms. Just pay and talk.", "For you, or for someone you love: your child, your parents, anyone.", "After the call, add your email to keep your summary and care plan."].map((t) => (
                <li key={t} className="flex items-start gap-3"><span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1F9A78] text-white"><Icon name="check" size={14} strokeWidth={3} /></span>{t}</li>
              ))}
            </ul>
            <div className="mt-6 flex items-start gap-3.5 rounded-2xl bg-[#161B22] p-4 text-white md:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1F9A78]"><Icon name="clock" size={20} strokeWidth={2.4} /></span>
              <div>
                <p className="text-[17px] font-bold">Unused minutes are saved</p>
                <p className="mt-1 text-[15px] leading-relaxed text-white/75">A call only uses the time you actually talk. Whatever is left stays in your account, so you can continue with another consultation any time.</p>
              </div>
            </div>
          </div>
          <MinutesPicker price={price} signedIn={signedIn} id="start" />
        </div>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section id="how" className={`${wrap} scroll-mt-20 pt-16 md:pt-24`}>
        <p className="text-[13px] font-bold tracking-[0.08em] text-[#136F58] uppercase">How it works</p>
        <h2 data-reveal className="mt-2 max-w-2xl text-[34px] leading-tight font-bold tracking-tight md:text-[46px]">From &ldquo;I don&apos;t feel well&rdquo; to a clear plan in minutes.</h2>
        <div data-reveal="stagger" className="mt-8 grid gap-5 md:grid-cols-3">
          {([
            ["/photos/man-glasses.jpg", "object-[50%_25%]", "1", "Pay and talk", "Pick 5 to 60 minutes and pay with Paystack. The call starts straight away, by voice or by typing."],
            ["/photos/mama-blue.jpg", "object-[50%_20%]", "2", "Dr. Pove takes your history", "Like a good doctor, he asks what happened, for how long, what makes it better or worse, and what you've tried."],
            ["/photos/open-arms.jpg", "object-[50%_20%]", "3", "Get your care", "A clear summary, what it may be, whether to see a doctor, and a checklist of next steps. Add your email to keep it."],
          ] as const).map(([src, pos, n, t, d]) => (
            <div key={t} className="overflow-hidden rounded-[28px] bg-surface shadow-[var(--shadow-sm)] ring-1 ring-line">
              <div className="relative aspect-[4/3]">
                <Image src={src} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className={`object-cover ${pos}`} />
                <span className="absolute top-4 left-4 flex h-10 w-10 items-center justify-center rounded-full bg-surface font-display text-[17px] font-bold text-[#136F58] shadow-[var(--shadow-md)]">{n}</span>
              </div>
              <div className="p-6">
                <h3 className="text-[21px] font-bold">{t}</h3>
                <p className="mt-2 text-[15.5px] leading-relaxed text-muted">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- What people ask: photo cards ---------------- */}
      <section className={`${wrap} pt-16 md:pt-24`}>
        <h2 data-reveal className="text-[34px] leading-tight font-bold tracking-tight md:text-[46px]">For the whole family</h2>
        <p className="mt-3 max-w-xl text-[17px] text-muted">Call for yourself, your child or your parents. Dr. Pove asks about the person you&apos;re calling for.</p>
        <div data-reveal="stagger" className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {([
            ["/photos/mom-baby.jpg", "object-[60%_30%]", "My child is unwell", "Fever, cough, rashes, not eating"],
            ["/photos/papa-hat.jpg", "object-[50%_25%]", "Blood pressure", "Readings, headaches, dizziness"],
            ["/photos/elder-woman.jpg", "object-[50%_20%]", "Sugar levels", "Diabetes questions and readings"],
            ["/photos/women-flex.jpg", "object-[40%_30%]", "Women's health", "Periods, pregnancy, menopause"],
          ] as const).map(([src, pos, t, d]) => (
            <a key={t} href="#start" className="group relative aspect-[3/4] overflow-hidden rounded-[24px]">
              <Image src={src} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className={`object-cover ${pos} transition duration-500 group-hover:scale-105`} />
              <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
              <span className="absolute right-4 bottom-4 left-4 text-white">
                <span className="block text-[17px] leading-tight font-bold md:text-[20px]">{t}</span>
                <span className="mt-1 block text-[13px] text-white/80 md:text-[14px]">{d}</span>
              </span>
            </a>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {reasons.filter(([, t]) => !["My child is unwell", "Sugar levels", "Women's health"].includes(t)).map(([icon, t]) => (
            <a key={t} href="#start" className="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2.5 text-[14px] font-semibold ring-1 ring-line"><Icon name={icon} size={16} strokeWidth={2.3} className="text-[#136F58]" />{t}</a>
          ))}
        </div>
      </section>

      {/* ---------------- What you get ---------------- */}
      <section className={`${wrap} pt-16 md:pt-24`}>
        <div data-reveal="stagger" className="grid items-center gap-10 md:grid-cols-2 md:gap-14">
          <div className="relative pb-24 md:pb-0">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[32px] md:aspect-[5/6]">
              <Image src="/photos/celebrate.jpg" alt="A man smiling and celebrating" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover object-[45%_30%]" />
            </div>
            <div className="absolute right-3 -bottom-2 left-3 rounded-[24px] bg-surface p-5 shadow-[var(--shadow-lg)] ring-1 ring-line md:-right-8 md:-bottom-6 md:left-auto md:w-[330px]">
              <p className="text-[12px] font-bold tracking-[0.06em] text-muted uppercase">Your checklist</p>
              <ul className="mt-2 flex flex-col gap-2.5 text-[14.5px]">
                {[["Drink 6 to 8 glasses of water today", true], ["Check your blood pressure tomorrow", false], ["Sleep before 11pm for 3 nights", false]].map(([t, done]) => (
                  <li key={t as string} className="flex items-center gap-3">
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${done ? "bg-[#1F9A78] text-white" : "ring-2 ring-line-strong"}`}>{done && <Icon name="check" size={13} strokeWidth={3} />}</span>
                    <span className={done ? "text-muted line-through" : ""}>{t as string}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div>
            <p className="text-[13px] font-bold tracking-[0.08em] text-[#136F58] uppercase">After your call</p>
            <h2 className="mt-2 text-[34px] leading-tight font-bold tracking-tight md:text-[46px]">Leave with a plan, not just a chat.</h2>
            <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted">Every call ends with a written summary and a checklist made for you. Dr. Pove remembers what you told him, so next time you don&apos;t start again.</p>
            <ul className="mt-6 flex flex-col gap-3 text-[16px]">
              {["A summary of what you discussed", "Whether you need to see a doctor, and how soon", "A checklist that ticks off as you go", "Your account set up from your call, no long forms"].map((t) => (
                <li key={t} className="flex items-start gap-3"><span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF] text-[#136F58]"><Icon name="check" size={14} strokeWidth={3} /></span>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------------- Safe ---------------- */}
      <section className={`${wrap} pt-16 md:pt-28`}>
        <div data-reveal="stagger" className="grid gap-4 md:grid-cols-3">
          {([
            ["stethoscope", "Knows when you need a doctor", "If something needs a doctor in person, Dr. Pove tells you clearly, and how soon."],
            ["alert", "Not for emergencies", "Chest pain, trouble breathing, heavy bleeding or fainting: call 112 or go to the nearest hospital now."],
            ["lock", "Private", "Your calls are yours. Delete any call, any time, and Dr. Pove forgets it."],
          ] as [IconName, string, string][]).map(([icon, t, d]) => (
            <div key={t} className="rounded-[28px] bg-surface p-6 ring-1 ring-line">
              <Icon name={icon} size={26} strokeWidth={2.3} className="text-[#136F58]" />
              <h3 className="mt-4 text-[19px] font-bold">{t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- Then the check ---------------- */}
      <section className={`${wrap} pt-16 md:pt-24`}>
        <div data-reveal className="grid overflow-hidden rounded-[32px] bg-surface ring-1 ring-line md:grid-cols-2">
          <div className="relative aspect-[16/10] md:aspect-auto md:min-h-[380px]">
            <Image src="/photos/women-group.jpg" alt="Four women smiling together" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-[50%_30%]" />
          </div>
          <div className="flex flex-col justify-center p-6 md:p-12">
            <p className="text-[13px] font-bold tracking-[0.08em] text-[#136F58] uppercase">Free with your account</p>
            <h2 className="mt-2 text-[28px] leading-tight font-bold md:text-[38px]">Then, a full health check</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-muted">A 10-minute check of your wellbeing, heart age, and diabetes and kidney risk. Dr. Pove reads it before your next call, and what he already learned from you is filled in for you.</p>
            <Link href={signedIn ? "/check" : "/login?next=/check"} className="mt-6 inline-flex min-h-[52px] items-center justify-center gap-2 self-start rounded-2xl bg-ink px-6 text-[16px] font-bold text-white">
              {signedIn ? "Start my free health check" : "Log in to take the free check"} <Icon name="arrowRight" size={18} strokeWidth={2.4} />
            </Link>
          </div>
        </div>
      </section>

      {/* ---------------- Questions ---------------- */}
      <section className={`${wrap} pt-16 md:pt-24`}>
        <h2 data-reveal className="text-[34px] leading-tight font-bold tracking-tight md:text-[46px]">Questions</h2>
        <div data-reveal="stagger" className="mt-6 flex flex-col gap-3">
          {[
            ["Is Dr. Pove a real doctor?", "Dr. Pove is an AI doctor model, not a human doctor. He takes your history and gives health guidance, but he can't examine you, his guidance isn't a diagnosis, and he never tells you to start, stop or change a medicine."],
            ["Do I need an account?", "Not to start. Pay and talk straight away. To keep your summary, checklist and Dr. Pove's memory of you, add your email after the call."],
            ["What if I don't use all my minutes?", "They're saved in your account. A call only uses the time you actually talk, so you can use the rest for another consultation whenever you need it."],
            ["Can I call for someone else?", "Yes. Talk to Dr. Pove for yourself or for someone you love, like your child or your parents. Just tell him who the call is about."],
            ["Can Dr. Pove help me see a doctor or do tests?", "Yes, with the Poveon team. If you need a doctor soon, our team helps you see one quickly. Dr. Pove can suggest tests, and we collect your sample at home or at a partner lab. We can also connect you with a licensed physician for a prescription, or anything you want explained."],
            ["Can I get a refund?", "Bought minutes aren't refundable, because you can use them any time. If a payment or call went wrong on our side, we'll put it right."],
          ].map(([q, a]) => (
            <details key={q} className="group rounded-2xl bg-surface p-5 ring-1 ring-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[17px] font-semibold">{q}<Icon name="plus" size={18} strokeWidth={2.4} className="shrink-0 transition group-open:rotate-45" /></summary>
              <p className="mt-3 text-[15.5px] leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------------- Final call to action ---------------- */}
      <section className="relative mt-16 overflow-hidden bg-[#0F1A17] py-16 text-white md:mt-24 md:py-24">
        <Image src="/photos/phone-woman.jpg" alt="" fill sizes="100vw" className="object-cover object-[75%_30%] md:object-[50%_30%] opacity-60" />
        <span className="absolute inset-0 bg-gradient-to-b from-[#0F1A17]/70 to-[#0F1A17] md:bg-gradient-to-r md:from-[#0F1A17] md:via-[#0F1A17]/80 md:to-[#0F1A17]/10" />
        <div data-reveal="stagger" className={`${wrap} relative grid items-center gap-10 md:grid-cols-[1fr_440px]`}>
          <div>
            <h2 className="text-[38px] leading-[1.02] font-bold tracking-tight md:text-[56px]">Don&apos;t wait and worry. Ask Dr. Pove.</h2>
            <p className="mt-4 max-w-md text-[17px] text-white/70">Available day and night. Most people have their answer in under 10 minutes.</p>
          </div>
          <MinutesPicker price={price} signedIn={signedIn} dark id="end" />
        </div>
      </section>
    </main>
  );
}
