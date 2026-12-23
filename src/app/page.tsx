import { ExplainerVideo } from "@/components/explainer-video";
import { CardStack } from "@/components/landing/card-stack";
import { StickyTalk } from "@/components/landing/sticky-talk";
import { AfterCallExample, FaqSearch } from "@/components/landing/landing-bits";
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
import { Pove } from "@/app/check/pove";
import { GAMES } from "@/lib/brain/games";


export const dynamic = "force-dynamic";

/** The home page: talking to Pove comes first. No account needed to pay and start; log in to keep your care. */
export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ price }, caller, sp, done] = await Promise.all([callSettings().catch(() => ({ price: 150 })), currentCaller().catch(() => null), searchParams, impactCached()]);
  const proof = proofStats(done);
  const signedIn = !!caller && !caller.is_anonymous;
  // Logged in: home is the dashboard (the logo, "cancel" and every link home end up there). The landing page
  // is for visitors and guests; ?site=1 still opens it (the admin's "Open the website" link).
  if (signedIn && !sp.site) redirect("/account");
  const guest = !!caller?.is_anonymous; // paid for Pove without an account
  const reasons: [IconName, string][] = [
    ["warning", "Headache or fever"], ["heart", "Blood pressure readings"], ["family", "My child is unwell"], ["flask", "Explain my lab results"],
    ["drop", "Sugar levels"], ["moon", "Sleep, stress and mood"], ["female", "Women's health"], ["pill", "Questions about a medicine"],
  ];
  const faq: [string, string][] = [
    ["Is Pove a real doctor?", "Pove is an AI health assistant, not a human doctor. He takes your history and gives health guidance, but he can't examine you, his guidance isn't a diagnosis, and he never tells you to start, stop or change a medicine. That's why a licensed doctor on the Poveon team reviews every call."],
    ["Does a real doctor see my call?", "Yes. After every call, a licensed doctor on the Poveon team reviews your case and checks Pove's advice. They can add a note or a prescription, and reach out to you when your case needs it. You'll see who reviewed it on your call page, and we email you when they have. Your name isn't shown to them."],
    ["Do I need an account?", "Not to start. Pay and talk straight away. To keep your summary, checklist and Pove's memory of you, add your email after the call."],
    ["What if I don't use all my minutes?", "They're saved in your account. A call only uses the time you actually talk, so you can use the rest for another consultation whenever you need it."],
    ["Can I call for someone else?", "Yes. Talk to Pove for yourself or for someone you love, like your child or your parents. Just tell him who the call is about."],
    ["Can Pove help me see a doctor or do tests?", "Yes, with the Poveon team. If you need a doctor soon, our team helps you see one quickly. Pove can suggest tests, and we collect your sample at home or at a partner lab. We can also connect you with a licensed physician for a prescription, or anything you want explained."],
    ["Can I get a refund?", "Bought minutes aren't refundable, because you can use them any time. If a payment or call went wrong on our side, we'll put it right."],
  ];
  const kick = "text-[14px] font-bold text-[#136F58]";
  const h2 = "font-display text-[34px] leading-[1.04] font-bold tracking-[-0.03em] md:text-[52px]";
  return (
    <main className="cs-stack w-full">
      <CardStack />
      <StickyTalk />
      {/* ---------- 1 Hero ---------- */}
      <section data-card className="cs-card">
        <div className="cs-in bg-[radial-gradient(120%_90%_at_90%_10%,#1d7a62_0%,#0F3D32_55%,#0a2a23_100%)] text-white">
          <div className="cs-shade" />
          <div className="absolute inset-x-0 top-0 z-20"><SiteHeader /></div>
          <div className="cs-wrap grid items-center gap-10 md:grid-cols-[1.05fr_1fr] md:gap-16">
            <div>
              {guest && (
                <Link href="/talk" className="mb-6 flex items-center justify-between gap-3 rounded-2xl bg-white/10 px-4 py-3 text-[15px] font-semibold text-white ring-1 ring-white/20">
                  <span>Welcome back. Your minutes and calls with Pove are here.</span>
                  <Icon name="arrowRight" size={18} strokeWidth={2.4} className="shrink-0" />
                </Link>
              )}
              <h1 className="cs-rise font-display text-[44px] leading-[0.98] font-bold tracking-[-0.035em] md:text-[80px]">Feeling unwell? <span className="text-[#FFD166]">Talk to Pove</span> now.</h1>
              <p className="cs-rise mt-6 max-w-md text-[18px] leading-relaxed text-white/75 [--d:.1s] md:text-[20px]">Tell him what&apos;s wrong. He listens, asks the right questions and tells you what to do next, by voice or by text. Then a real doctor reviews your call. No sign-up to start.</p>
              <div className="cs-rise mt-8 flex flex-wrap gap-3 [--d:.2s]">
                <a href="#start" className="mx-mag inline-flex min-h-[60px] items-center justify-center gap-2.5 rounded-full bg-[#FFC23D] px-7 text-[18px] font-bold text-[#161B22] shadow-[0_16px_34px_-14px_rgb(255_194_61/0.8)] transition-transform active:scale-95">
                  <span data-mx-label className="inline-flex items-center gap-2.5"><Icon name="mic" size={21} strokeWidth={2.4} />Talk to Pove</span>
                </a>
                <a href="#how" className="inline-flex min-h-[60px] items-center justify-center rounded-full bg-white/10 px-6 text-[16px] font-semibold ring-1 ring-white/25 transition-transform active:scale-95">How it works</a>
              </div>
              {proof.length > 0 && <div className="cs-rise mt-8 [--d:.28s]"><ProofStats stats={proof} dark /></div>}
              <p className="cs-rise mt-6 flex items-start gap-2 text-[13px] text-white/65 [--d:.34s]"><Icon name="shield" size={16} strokeWidth={2} className="mt-0.5 shrink-0" />Pove is an AI, not a doctor. Guidance, not a diagnosis. In an emergency, call 112.</p>
            </div>
            <div className="cs-rise relative mx-auto w-full max-w-[520px] pt-4 [--d:.15s] md:mr-0">
              <div className="cs-sticker absolute -top-1 right-0 z-10 rounded-[18px] bg-[#FFD166] px-4 py-2.5 text-[14px] font-extrabold text-[#161B22] shadow-[0_18px_36px_-12px_rgb(0_0_0/0.6)] md:-right-7">Remembers you next time</div>
              <div data-zoom className="cs-zoom relative aspect-[4/5] max-h-[72svh] w-full overflow-hidden rounded-[30px]">
                <Image src="/photos/phone-woman.jpg" alt="A woman talking on her phone" fill priority sizes="(min-width: 768px) 45vw, 100vw" className="object-cover object-[50%_30%]" />
                <div className="absolute right-3 bottom-3 left-3 rounded-[24px] bg-white/95 p-4 text-ink shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)] backdrop-blur">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[linear-gradient(160deg,#2FB08C,#136F58)]"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface"><PoveonMark size={20} /></span></span>
                    <div className="min-w-0 flex-1"><p className="text-[15px] font-bold">Pove</p><p className="text-[12px] font-semibold text-good-text">● Listening…</p></div>
                  </div>
                  <div className="lp-wave mt-3 flex h-12 items-center justify-center gap-[3px]" aria-hidden="true">
                    {[6, 14, 22, 12, 28, 18, 9, 24, 16, 30, 12, 20, 8, 26, 14, 10, 22, 6, 18, 12].map((h, i) => <span key={i} className="w-[4px] rounded-full bg-[#1F9A78]" style={{ height: h * 1.4, animationDelay: `${(i % 6) * 0.12}s` }} />)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 3 How it works ---------- */}
      <section id="how" data-card className="cs-card">
        <div className="cs-in bg-[#F3F5F8]">
          <div className="cs-shade" />
          <div className="cs-wrap">
            <p className={`cs-rise ${kick}`}>How it works</p>
            <h2 className={`cs-rise mt-2 max-w-[15em] ${h2} [--d:.06s]`}>From &ldquo;I don&apos;t feel well&rdquo; to a clear plan in minutes.</h2>
            <div className="mt-9 grid gap-4 md:grid-cols-3 md:gap-5">
              {([
                ["/photos/man-glasses.jpg", "object-[50%_25%]", "1", "Pay and talk", "Pick 5 to 60 minutes and pay with Paystack. The call starts straight away, by voice or by typing."],
                ["/photos/mama-blue.jpg", "object-[50%_20%]", "2", "Pove takes your history", "Like a good doctor, he asks what happened, for how long, what makes it better or worse, and what you've tried."],
                ["/photos/open-arms.jpg", "object-[50%_20%]", "3", "Get your care", "A clear summary, a checklist of next steps, and a real doctor who reviews your call. Add your email to keep it."],
              ] as const).map(([src, pos, n, t, d], i) => (
                <div key={t} className="cs-rise grid grid-cols-[112px_minmax(0,1fr)] overflow-hidden rounded-[26px] bg-surface md:block" style={{ ["--d" as string]: `${0.12 + i * 0.08}s` }}>
                  <div data-zoom className="cs-zoom relative h-full min-h-[120px] md:aspect-[16/10] md:h-auto">
                    <Image src={src} alt="" fill sizes="(min-width: 768px) 33vw, 120px" className={`object-cover ${pos}`} />
                    <span className="absolute top-3 left-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface font-display text-[16px] font-bold text-[#136F58] shadow-[var(--shadow-md)]">{n}</span>
                  </div>
                  <div className="p-4 md:p-6">
                    <h3 className="text-[18px] font-bold md:text-[21px]">{t}</h3>
                    <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted md:text-[15.5px]">{d}</p>
                  </div>
                </div>
              ))}
            </div>
            <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:mt-5 md:grid-cols-4 md:gap-3">
              {([
                ["user", "No account, no forms", "Just pay and talk."],
                ["family", "For anyone you love", "Your child, your parents, anyone."],
                ["clock", "Unused minutes are saved", "A call only uses the time you talk."],
                ["clipboard", "Keep your plan", "Add your email after the call."],
              ] as [IconName, string, string][]).map(([icon, t, d], i) => (
                <li key={t} className="cs-rise flex items-center gap-3 rounded-[20px] bg-surface px-4 py-3 md:items-start md:py-4" style={{ ["--d" as string]: `${0.3 + i * 0.05}s` }}>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF4EF] text-[#136F58]"><Icon name={icon} size={18} strokeWidth={2.3} /></span>
                  <span className="min-w-0"><b className="block text-[15px] leading-tight">{t}</b><span className="mt-0.5 block text-[13.5px] leading-snug text-muted">{d}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- 4 For the whole family ---------- */}
      <section data-card className="cs-card">
        <div className="cs-in bg-[#EAF4EF]">
          <div className="cs-shade" />
          <div className="cs-wrap">
            <p className={`cs-rise ${kick}`}>For the whole family</p>
            <h2 className={`cs-rise mt-2 max-w-[16em] ${h2} [--d:.06s]`}>Call for yourself, your child or your parents.</h2>
            <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
              {([
                ["/photos/mom-baby.jpg", "object-[60%_30%]", "My child is unwell", "Fever, cough, rashes, not eating"],
                ["/photos/papa-hat.jpg", "object-[50%_25%]", "Blood pressure", "Readings, headaches, dizziness"],
                ["/photos/elder-woman.jpg", "object-[50%_20%]", "Sugar levels", "Diabetes questions and readings"],
                ["/photos/women-flex.jpg", "object-[40%_30%]", "Women's health", "Periods, pregnancy, menopause"],
              ] as const).map(([src, pos, t, d], i) => (
                <a key={t} href="#start" className="cs-rise group relative aspect-[3/4] overflow-hidden rounded-[24px] md:aspect-[4/5]" style={{ ["--d" as string]: `${0.12 + i * 0.06}s` }}>
                  <Image src={src} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className={`object-cover ${pos} transition duration-700 group-hover:scale-[1.07]`} />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                  <span className="absolute right-4 bottom-4 left-4 text-white">
                    <span className="block text-[17px] leading-tight font-bold md:text-[20px]">{t}</span>
                    <span className="mt-1 block text-[13px] text-white/80 md:text-[14px]">{d}</span>
                  </span>
                </a>
              ))}
            </div>
            <div className="cs-rise mt-5 flex flex-wrap gap-2 [--d:.36s]">
              {reasons.filter(([, t]) => !["My child is unwell", "Sugar levels", "Women's health"].includes(t)).map(([icon, t]) => (
                <a key={t} href="#start" className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-semibold ring-1 ring-line transition-transform active:scale-95"><Icon name={icon} size={16} strokeWidth={2.3} className="text-[#136F58]" />{t}</a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 5 Start: pick minutes and pay ---------- */}
      <section id="start" data-card className="cs-card scroll-mt-0">
        <div className="cs-in bg-[#161B22] text-white">
          <div className="cs-shade" />
          <div className="cs-wrap grid items-center gap-9 md:grid-cols-[minmax(0,1fr)_420px] md:gap-12">
            <div className="min-w-0">
              <p className="cs-rise text-[14px] font-bold text-[#8FD3BF]">Start in under a minute</p>
              <h2 className={`cs-rise mt-2 ${h2} [--d:.06s]`}>Choose your minutes, pay, and start talking.</h2>
              <div className="cs-rise mt-6 [--d:.12s]"><ExplainerVideo src="/video/dr-pove-explainer.mp4" poster="/video/dr-pove-explainer-poster.jpg" minutes="3 min" /></div>
              <p className="cs-rise mt-3 text-[14px] text-white/60 [--d:.16s]">Watch how a call with Pove works, then start yours.</p>
            </div>
            <div className="cs-rise text-ink [--d:.14s]"><MinutesPicker price={price} signedIn={signedIn} id="start" /></div>
          </div>
        </div>
      </section>

      {/* ---------- 6 After your call ---------- */}
      <section data-card className="cs-card">
        <div className="cs-in bg-surface">
          <div className="cs-shade" />
          <div className="cs-wrap grid items-center gap-9 md:grid-cols-2 md:gap-14">
            <div>
              <p className={`cs-rise ${kick}`}>After your call</p>
              <h2 className={`cs-rise mt-2 ${h2} [--d:.06s]`}>Leave with a plan, not just a chat.</h2>
              <p className="cs-rise mt-4 max-w-md text-[17px] leading-relaxed text-muted [--d:.12s]">Every call ends with a written summary and a checklist made for you. Pove remembers what you told him, so next time you don&apos;t start again.</p>
              <ul className="cs-rise mt-6 flex flex-col gap-3 text-[16px] [--d:.18s]">
                {["Whether you need to see a doctor, and how soon", "A checklist that ticks off as you go", "Your account set up from your call, no long forms"].map((t) => (
                  <li key={t} className="flex items-start gap-3"><span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF] text-[#136F58]"><Icon name="check" size={14} strokeWidth={3} /></span>{t}</li>
                ))}
              </ul>
            </div>
            <div className="cs-rise [--d:.16s]"><AfterCallExample /></div>
          </div>
        </div>
      </section>

      {/* ---------- 6b A real doctor behind every call ---------- */}
      <section id="doctors" data-card className="cs-card">
        <div className="cs-in bg-[#0E3B31] text-white">
          <div className="cs-shade" />
          <div className="cs-wrap grid items-center gap-9 md:grid-cols-2 md:gap-14">
            <div>
              <div className="flex items-center gap-5">
                <span className="cs-badge bg-white/10 text-[#8FD3BF]"><Icon name="stethoscope" size={34} strokeWidth={2} /></span>
                <div>
                  <p className="cs-rise text-[14px] font-bold text-[#8FD3BF]">Real doctors, every time</p>
                  <h2 className={`cs-rise mt-1 ${h2} [--d:.06s]`}>Behind every call, a&nbsp;real&nbsp;doctor.</h2>
                </div>
              </div>
              <p className="cs-rise mt-5 max-w-md text-[17px] leading-relaxed text-white/75 [--d:.12s]">Pove is an AI. So after every call, a licensed doctor on the Poveon team reads your case and checks his advice. You&apos;ll see their name on your call.</p>
              <ul className="cs-rise mt-6 flex flex-col gap-3 text-[16px] [--d:.18s]">
                {([["check", "Reviews each case and checks Pove's plan"], ["pill", "Adds a note, or a prescription if you need one"], ["chat", "Reaches out to you when your case needs it"]] as [IconName, string][]).map(([ic, t]) => (
                  <li key={t} className="flex items-start gap-3"><span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#8FD3BF]/15 text-[#8FD3BF]"><Icon name={ic} size={15} strokeWidth={2.6} /></span>{t}</li>
                ))}
              </ul>
            </div>
            <div className="cs-rise mx-auto w-full max-w-[440px] [--d:.16s]" aria-hidden="true">
              <div className="overflow-hidden rounded-[26px] bg-surface text-ink shadow-[0_30px_70px_-20px_rgb(0_0_0/0.55)]">
                <div className="flex items-center gap-3 bg-[#136F58] px-5 py-4 text-white">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/15"><Icon name="stethoscope" size={21} strokeWidth={2} /></span>
                  <span><b className="block text-[16.5px]">Reviewed by your Poveon doctor</b><span className="block text-[13px] text-white/80">Licensed by the MDCN</span></span>
                </div>
                <div className="flex flex-col gap-3 p-5">
                  <p className="flex items-center gap-2 text-[15px] font-semibold text-good-text"><Icon name="check" size={17} strokeWidth={2.6} />Agrees with Pove&apos;s plan</p>
                  <p className="rounded-2xl bg-surface-2 px-4 py-3 text-[14.5px] leading-relaxed">Keep up the fluids and rest. If the fever isn&apos;t down by tomorrow, see a doctor.</p>
                  <div className="rounded-2xl border border-line px-4 py-3">
                    <p className="text-[11.5px] font-bold tracking-wider text-[#136F58] uppercase">Prescription</p>
                    <p className="mt-1 text-[15px] font-semibold">Paracetamol syrup</p>
                    <p className="text-[13.5px] text-muted">Every 6 hours if needed, for 3 days</p>
                  </div>
                </div>
              </div>
              <div className="relative z-10 -mt-3 ml-auto flex w-fit max-w-[92%] items-center gap-3 rounded-[22px] rounded-bl-md bg-[#161B22] px-4 py-3 text-white shadow-[0_18px_40px_-12px_rgb(0_0_0/0.6)] ring-1 ring-white/10">
                <Icon name="chat" size={20} strokeWidth={2.2} className="shrink-0 text-[#8FD3BF]" />
                <span><span className="block text-[12px] font-semibold text-[#8FD3BF]">Your doctor</span><span className="block text-[14.5px] font-semibold">How are you feeling this morning?</span></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 7 Careful by design ---------- */}
      <section data-card className="cs-card">
        <div className="cs-in bg-[#FFD166]">
          <div className="cs-shade" />
          <div className="cs-wrap">
            <div className="flex items-center gap-5">
              <span className="cs-badge bg-surface text-[#7a4a00]"><Icon name="shield" size={34} strokeWidth={2} /></span>
              <div>
                <p className="cs-rise text-[14px] font-bold text-[#7a4a00]">Safety first</p>
                <h2 className={`cs-rise mt-1 ${h2} [--d:.06s]`}>Careful by design.</h2>
              </div>
            </div>
            <div className="mt-9 grid gap-4 md:grid-cols-3">
              {([
                ["stethoscope", "Knows when you need a doctor", "If something needs a doctor in person, Pove tells you clearly, and how soon.", "bg-[#EAF4EF] text-[#136F58]"],
                ["alert", "Not for emergencies", "Chest pain, trouble breathing, heavy bleeding or fainting: call 112 or go to the nearest hospital now.", "bg-act-bg text-act-text"],
                ["lock", "Private", "Your calls are yours. Delete any call, any time, and Pove forgets it.", "bg-[#EAF4EF] text-[#136F58]"],
              ] as [IconName, string, string, string][]).map(([icon, t, d, tone], i) => (
                <div key={t} className="cs-rise rounded-[26px] bg-surface p-6 md:p-7" style={{ ["--d" as string]: `${0.12 + i * 0.08}s` }}>
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone}`}><Icon name={icon} size={24} strokeWidth={2.2} /></span>
                  <h3 className="mt-4 text-[19px] font-bold md:text-[21px]">{t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 8 Then the check ---------- */}
      <section data-card className="cs-card">
        <div className="cs-in bg-surface">
          <div className="cs-shade" />
          <div className="cs-wrap grid items-center gap-8 md:grid-cols-2 md:gap-14">
            <div data-zoom className="cs-rise cs-zoom relative aspect-[16/11] overflow-hidden rounded-[30px] md:aspect-[5/4]">
              <Image src="/photos/women-group.jpg" alt="Four women smiling together" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-[50%_30%]" />
            </div>
            <div>
              <p className={`cs-rise ${kick}`}>With your account</p>
              <h2 className={`cs-rise mt-2 ${h2} [--d:.06s]`}>Then, a full health check</h2>
              <p className="cs-rise mt-4 max-w-md text-[17px] leading-relaxed text-muted [--d:.12s]">A 10-minute check of your wellbeing, heart age, and diabetes and kidney risk. Pove reads it before your next call, and what he already learned from you is filled in for you.</p>
              <Link href={signedIn ? "/check" : "/login?next=/check"} className="cs-rise mx-mag mt-7 inline-flex min-h-[56px] items-center justify-center gap-2 rounded-full bg-ink px-7 text-[16px] font-bold text-white transition-transform active:scale-95 [--d:.18s]">
                <span data-mx-label className="inline-flex items-center gap-2">{signedIn ? "Start my health check" : "Log in to take the check"} <Icon name="arrowRight" size={18} strokeWidth={2.4} /></span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 8b Brain games ---------- */}
      <section id="brain" data-card className="cs-card">
        <div className="cs-in bg-[#FFD166]">
          <div className="cs-shade" />
          <div className="cs-wrap grid items-center gap-9 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-14">
            <div>
              <div className="flex items-center gap-4">
                <span className="cs-rise shrink-0"><Pove size={76} happy /></span>
                <p className={`cs-rise text-[14px] font-bold text-[#7a5200] [--d:.04s]`}>Brain games with Pove</p>
              </div>
              <h2 className={`cs-rise mt-4 max-w-[13em] ${h2} text-[#161B22] [--d:.06s]`}>How sharp is your brain?</h2>
              <p className="cs-rise mt-4 max-w-md text-[17px] leading-relaxed text-[#3d3420] [--d:.12s]">Five quick games for memory, speed, focus and reasoning. Play in a chat with Pove, see your score straight away, and track how you improve. No account needed to play.</p>
              <div className="cs-rise mt-7 flex flex-wrap gap-3 [--d:.18s]">
                <Link href="/brain" className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-full bg-[#161B22] px-7 text-[17px] font-bold text-white transition-transform active:scale-95">Play brain games<Icon name="arrowRight" size={19} strokeWidth={2.4} /></Link>
                <Link href="/brain-age" className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-white/60 px-6 text-[16px] font-semibold text-[#161B22] ring-1 ring-black/10 transition-transform active:scale-95">Find your brain age</Link>
              </div>
              <p className="cs-rise mt-5 text-[13px] text-[#5c4d2b] [--d:.22s]">For fun and tracking your own progress. Not a medical test.</p>
            </div>
            <ul className="grid gap-2.5">
              {GAMES.filter((g) => g.built).map((g, i) => (
                <li key={g.slug} className="cs-rise" style={{ ["--d" as string]: `${0.14 + i * 0.05}s` }}>
                  <Link href={g.path} className="flex min-h-[72px] items-center gap-3.5 rounded-[22px] bg-white px-4 py-3 shadow-[0_10px_24px_-16px_rgb(0_0_0/0.45)] transition-transform active:scale-[0.98]">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] text-white" style={{ background: g.theme.accent }}><Icon name={g.icon} size={21} strokeWidth={2.3} /></span>
                    <span className="min-w-0 flex-1"><b className="block text-[16px] leading-tight">{g.name}</b><span className="mt-0.5 block text-[13.5px] leading-snug text-muted">{g.tagline}</span></span>
                    <span className="shrink-0 rounded-full bg-[#FFF4D6] px-2.5 py-1 text-[12px] font-bold whitespace-nowrap text-[#7a5200]">{g.time}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- 9 Questions ---------- */}
      <section data-card className="cs-card">
        <div className="cs-in bg-[#F3F5F8]">
          <div className="cs-shade" />
          <div className="cs-wrap">
            <FaqSearch items={faq} icon={
              <div className="flex items-center gap-5">
                <span className="cs-badge bg-[#136F58] text-white"><Icon name="chat" size={34} strokeWidth={2} /></span>
                <div>
                  <p className={`cs-rise ${kick}`}>Good to know</p>
                  <h2 className={`cs-rise mt-1 ${h2} [--d:.06s]`}>Questions</h2>
                </div>
              </div>
            } />
          </div>
        </div>
      </section>

      {/* ---------- 10 Final call to action ---------- */}
      <section data-card className="cs-card">
        <div className="cs-in bg-[#0F1A17] text-white">
          <div className="cs-shade" />
          <div data-zoom className="cs-zoom absolute inset-0 opacity-55">
            <Image src="/photos/phone-woman.jpg" alt="" fill sizes="100vw" className="object-cover object-[75%_30%] md:object-[50%_30%]" />
          </div>
          <span className="absolute inset-0 bg-gradient-to-b from-[#0F1A17]/75 to-[#0F1A17] md:bg-gradient-to-r md:from-[#0F1A17] md:via-[#0F1A17]/80 md:to-[#0F1A17]/10" />
          <div className="cs-wrap grid items-center gap-10 md:grid-cols-[1fr_440px]">
            <div>
              <h2 className="cs-rise font-display text-[40px] leading-[1.02] font-bold tracking-[-0.03em] md:text-[64px]">Don&apos;t wait and worry. Ask Pove.</h2>
              <p className="cs-rise mt-4 max-w-md text-[17px] text-white/70 [--d:.08s]">Available day and night. Most people have their answer in under 10 minutes.</p>
              <p className="cs-rise mt-6 text-[13px] text-white/55 [--d:.14s]">Pove is an AI, not a doctor. Guidance, not a diagnosis. In an emergency, call 112.</p>
            </div>
            <div className="cs-rise [--d:.12s]"><MinutesPicker price={price} signedIn={signedIn} dark id="end" /></div>
          </div>
        </div>
      </section>
    </main>
  );
}
