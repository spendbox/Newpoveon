import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Fragment, type ReactNode } from "react";
import { ExplainerVideo } from "@/components/explainer-video";
import { AfterCallExample, FaqSearch } from "@/components/landing/landing-bits";
import { MinutesPicker } from "@/components/landing/minutes-picker";
import { LoopVideo, More, PlayVideo, SwipeDeck } from "@/components/landing/swipe";
import { SiteHeader } from "@/components/page-hero";
import { Icon, type IconName } from "@/components/icons";
import { GAMES } from "@/lib/brain/games";
import { callSettings } from "@/lib/pove-call/server";
import { currentCaller } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const KICK = "text-[14px] font-bold";
const H2 = "mt-2 font-display text-[32px] leading-[1.04] font-bold tracking-[-0.03em] text-balance md:text-[54px]";
const SUB = "mt-3 max-w-md text-[16px] leading-relaxed text-muted md:text-[18px]";

/** One swipe page: a photo or video, a few words and a "more" button. On a computer, side by side. */
function Page({ bg = "bg-ground", media, mediaBg = "bg-surface-2", children }: { bg?: string; media: ReactNode; mediaBg?: string; children: ReactNode }) {
  return (
    <div className={`min-h-full ${bg} px-4 pt-[76px] pb-[168px] md:px-24 md:pt-[100px] md:pb-[176px]`}>
      <div className="mx-auto grid max-w-6xl gap-5 md:min-h-[calc(100dvh-276px)] md:grid-cols-2 md:items-center md:gap-14">
        <div className={`relative h-[38dvh] min-h-[210px] overflow-hidden rounded-[28px] md:order-2 md:h-[min(62dvh,580px)] ${mediaBg}`}>{media}</div>
        <div className="px-1 md:order-1">{children}</div>
      </div>
    </div>
  );
}

const Tick = ({ children, tone = "green" }: { children: ReactNode; tone?: "green" | "red" }) => (
  <li className="flex items-start gap-3 text-[15.5px] leading-snug">
    <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${tone === "green" ? "bg-[#EAF4EF] text-[#136F58]" : "bg-act-bg text-act-text"}`}><Icon name={tone === "green" ? "check" : "alert"} size={14} strokeWidth={3} /></span>
    <span>{children}</span>
  </li>
);

/** The home page: one simple screen. Swipe between pages; "Talk to Pove" stays in the same spot. */
export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ price, chatMinutes }, caller, sp] = await Promise.all([callSettings().catch(() => ({ price: 150, chatMinutes: 2 })), currentCaller().catch(() => null), searchParams]);
  const signedIn = !!caller && !caller.is_anonymous;
  // Logged in: home is the dashboard. The landing page is for visitors and guests; ?site=1 still opens it.
  if (signedIn && !sp.site) redirect("/account");
  const guest = !!caller?.is_anonymous; // paid for Pove without an account

  const reasons: [IconName, string][] = [
    ["warning", "Headache or fever"], ["heart", "Blood pressure readings"], ["family", "My child is unwell"], ["flask", "Explain my lab results"],
    ["drop", "Sugar levels"], ["moon", "Sleep, stress and mood"], ["female", "Women's health"], ["pill", "Questions about a medicine"],
  ];
  const faq: [string, string][] = [
    ["Is Pove a real doctor?", "Pove is an AI health assistant, not a human doctor. He takes your history and gives health guidance, but he can't examine you, his guidance isn't a diagnosis, and he never tells you to start, stop or change a medicine. That's why a licensed doctor on the Poveon team reviews every call and chat."],
    ["How is Pove different from other AI chatbots?", "General AI chatbots are made for everything and answer whatever you type. Pove is made for your health: he asks questions the way a doctor would, gives you a written summary and checklist, and a licensed doctor on the Poveon team reviews every call and chat, adding a prescription if you need one. The Poveon team can also arrange tests at home and deliver medicines."],
    ["Can I type instead of talking?", `Yes. Choose a text chat instead of a call. A chat uses ${chatMinutes} minute${chatMinutes === 1 ? "" : "s"} from your balance, however long it takes, until Pove gives his advice.`],
    ["Does a real doctor see my call?", "Yes. After every call or chat, a licensed doctor on the Poveon team reviews your case and checks Pove's advice. They can add a note or a prescription, and reach out to you when your case needs it. You'll see who reviewed it, and we email you when they have. Your name isn't shown to them."],
    ["Do I need an account?", "Not to start. Pay and talk straight away. To keep your summary, checklist and Pove's memory of you, add your email after the call."],
    ["What if I don't use all my minutes?", "They're saved in your account. A call only uses the time you actually talk, so you can use the rest whenever you need it."],
    ["Can I call for someone else?", "Yes. Talk to Pove for yourself or for someone you love, like your child or your parents. Just tell him who it's about."],
    ["Can Pove help me see a doctor or do tests?", "Yes, with the Poveon team. If you need a doctor soon, our team helps you see one quickly. Pove can suggest tests, and we collect your sample at home or at a partner lab. Partner pharmacies can deliver medicines to your door."],
    ["Can I get a refund?", "Bought minutes aren't refundable, because you can use them any time. If a payment or call went wrong on our side, we'll put it right."],
  ];

  const pages: { id: string; label: string; node: ReactNode }[] = [
    {
      id: "top", label: "Talk to Pove",
      node: (
        <Page bg="bg-[#FFF8EF]" mediaBg="bg-[#F6E9D7]" media={<>
          <Image src="/photos/phone-woman.jpg" alt="A woman smiling at her phone" fill priority sizes="(min-width: 768px) 45vw, 100vw" className="object-cover object-[50%_30%]" />
          <span className="absolute bottom-3 left-3 flex items-center gap-2.5 rounded-full bg-white/95 py-2 pr-4 pl-2 shadow-[0_10px_24px_-12px_rgb(0_0_0/0.45)]"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#136F58] text-white"><Icon name="check" size={16} strokeWidth={3} /></span><b className="text-[14px]">A real doctor checks every call</b></span>
        </>}>
          {guest && (
            <Link href="/talk" className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3 text-[14.5px] font-semibold ring-1 ring-line">
              <span>Welcome back. Your minutes and calls are here.</span><Icon name="arrowRight" size={18} strokeWidth={2.4} className="shrink-0" />
            </Link>
          )}
          <p className={`${KICK} text-[#136F58]`}>Pove · your AI health assistant</p>
          <h1 className="mt-2 font-display text-[40px] leading-[0.98] font-bold tracking-[-0.035em] md:text-[76px]">Feeling unwell? <span className="text-[#136F58]">Talk to Pove.</span></h1>
          <p className={`${SUB} hidden sm:block`}>Call or chat. He asks the right questions and tells you what to do next. No sign-up to start.</p>
          <div className="mt-5">
            <More label="See how it works · 3 min" icon="play" tone="dark" title="How Pove works" wide>
              <ExplainerVideo src="/video/dr-pove-explainer.mp4" poster="/video/dr-pove-explainer-poster.jpg" minutes="3 min" />
              <ol className="mt-5 grid gap-3 md:grid-cols-3">
                {[["1", "Pay and start", "Pick your minutes. No account needed."], ["2", "Call or chat", "Pove asks what happened, like a good doctor."], ["3", "Get your plan", "A summary, a checklist, and a doctor's review."]].map(([n, t, d]) => (
                  <li key={n} className="rounded-[20px] bg-surface-2 p-4"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF4EF] font-bold text-[#136F58]">{n}</span><b className="mt-2 block text-[16px]">{t}</b><span className="mt-0.5 block text-[14px] text-muted">{d}</span></li>
                ))}
              </ol>
            </More>
          </div>
        </Page>
      ),
    },
    {
      id: "different", label: "Pove vs other AI",
      node: (
        <Page bg="bg-[#F3F5F8]" mediaBg="bg-[#0F3D32]" media={
          <div className="flex h-full items-center justify-center p-3"><PlayVideo src="/video/pove-vs-ai.mp4" poster="/video/pove-vs-ai-poster.jpg" label="Pove vs general AI chatbots" portrait className="h-full rounded-[20px]" /></div>
        }>
          <p className={`${KICK} text-[#136F58]`}>Pove vs general AI chatbots</p>
          <h2 className={H2}>Both are AI. Only one has a doctor behind it.</h2>
          <p className={SUB}>Chatbots answer what you type. Pove asks like a doctor, and a real doctor checks every call.</p>
          <div className="mt-5">
            <More label="See the difference" title="Pove vs general AI chatbots">
              <div className="overflow-hidden rounded-[20px] ring-1 ring-line">
                <div className="grid grid-cols-[1fr_1fr] bg-surface-2 text-[13px] font-bold"><span className="px-4 py-3 text-muted">General AI chatbots</span><span className="bg-[#0F3D32] px-4 py-3 text-white">Pove</span></div>
                {[["Nobody checks the answer", "A licensed doctor reviews every call"], ["Answers what you type", "Asks questions like a doctor"], ["A long block of text", "A clear summary and checklist"], ["Can't give you a prescription", "A doctor adds one if you need it"], ["You're on your own after", "Tests at home, medicines delivered"]].map(([a, b]) => (
                  <div key={a} className="grid grid-cols-[1fr_1fr] border-t border-line text-[14.5px] leading-snug"><span className="px-4 py-3 text-muted">{a}</span><span className="bg-[#EAF4EF] px-4 py-3 font-semibold text-[#0F3D32]">{b}</span></div>
                ))}
              </div>
              <p className="mt-3 text-[13px] text-muted">Pove is an AI too, not a doctor. In an emergency, call 112.</p>
            </More>
          </div>
        </Page>
      ),
    },
    {
      id: "family", label: "For the whole family",
      node: (
        <Page bg="bg-[#EEF6F2]" mediaBg="bg-transparent" media={
          <div className="grid h-full grid-cols-2 gap-2">
            {([["/photos/mom-baby.jpg", "object-[60%_30%]", "My child is unwell"], ["/photos/papa-hat.jpg", "object-[50%_25%]", "Blood pressure"], ["/photos/elder-woman.jpg", "object-[50%_20%]", "Sugar levels"], ["/photos/women-flex.jpg", "object-[40%_30%]", "Women's health"]] as const).map(([src, pos, t]) => (
              <div key={t} className="relative overflow-hidden rounded-[18px]">
                <Image src={src} alt="" fill sizes="(min-width: 768px) 22vw, 50vw" className={`object-cover ${pos}`} />
                <span className="absolute bottom-2 left-2 rounded-full bg-white/95 px-2.5 py-1 text-[12.5px] font-bold md:text-[14px]">{t}</span>
              </div>
            ))}
          </div>
        }>
          <p className={`${KICK} text-[#136F58]`}>For the whole family</p>
          <h2 className={H2}>For you and everyone you love.</h2>
          <p className={`${SUB} hidden sm:block`}>Call for yourself, your child or your parents.</p>
          <div className="mt-5">
            <More label="Everything Pove helps with" tone="green" title="What Pove helps with">
              <ul className="flex flex-wrap gap-2">
                {reasons.map(([icon, t]) => <li key={t} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-surface-2 px-4 text-[14.5px] font-semibold"><Icon name={icon} size={16} strokeWidth={2.3} className="text-[#136F58]" />{t}</li>)}
              </ul>
              <p className="mt-4 text-[15px] text-muted">Talk to Pove for yourself or for someone you love. Just tell him who it&apos;s about. Add your email after the call to keep everyone&apos;s health in one place.</p>
            </More>
          </div>
        </Page>
      ),
    },
    {
      id: "doctors", label: "A real doctor",
      node: (
        <Page bg="bg-surface" media={<>
          <Image src="/photos/man-glasses.jpg" alt="A smiling man" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover object-[50%_25%]" />
          <div className="absolute right-3 bottom-3 left-3 rounded-[20px] bg-white p-4 shadow-[0_16px_36px_-16px_rgb(0_0_0/0.5)]">
            <p className="text-[12px] font-bold tracking-wide text-[#136F58] uppercase">Reviewed by your doctor</p>
            <p className="mt-1 flex items-center gap-2 text-[15.5px] font-bold"><Icon name="check" size={17} strokeWidth={2.8} className="text-[#136F58]" />Agrees with Pove&apos;s plan</p>
            <p className="text-[13.5px] text-muted">Licensed · Poveon team</p>
          </div>
        </>}>
          <p className={`${KICK} text-[#136F58]`}>Real doctors, every time</p>
          <h2 className={H2}>A real doctor checks every call.</h2>
          <div className="mt-5">
            <More label="How doctors review" title="A real doctor, every time">
              <ul className="flex flex-col gap-3">
                <Tick>A licensed doctor on the Poveon team reads your case and checks Pove&apos;s plan.</Tick>
                <Tick>They add a note, or a prescription if you need one.</Tick>
                <Tick>They reach out to you when your case needs it. You&apos;ll see their name.</Tick>
              </ul>
              <h3 className="mt-6 text-[17px] font-bold">Careful by design</h3>
              <ul className="mt-3 flex flex-col gap-3">
                <Tick>If you need a doctor in person, Pove tells you clearly, and how soon.</Tick>
                <Tick tone="red">Not for emergencies. Chest pain, trouble breathing, heavy bleeding or fainting: call 112 or go to the nearest hospital now.</Tick>
                <Tick>Private. Delete any call, any time, and Pove forgets it.</Tick>
              </ul>
            </More>
          </div>
        </Page>
      ),
    },
    {
      id: "after", label: "After your call",
      node: (
        <Page bg="bg-[#F3F5F8]" mediaBg="bg-[#111]" media={<>
          <Image src="/photos/celebrate.jpg" alt="A happy man celebrating" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover object-[50%_20%]" />
          <div className="absolute right-3 bottom-3 left-3 flex flex-col gap-1.5 rounded-[20px] bg-white p-4 shadow-[0_16px_36px_-16px_rgb(0_0_0/0.5)]">
            <p className="text-[12px] font-bold tracking-wide text-[#136F58] uppercase">Your checklist</p>
            {["Drink more water", "Check your blood pressure"].map((t) => <p key={t} className="flex items-center justify-between text-[14.5px]">{t}<Icon name="check" size={16} strokeWidth={3} className="text-[#136F58]" /></p>)}
          </div>
        </>}>
          <p className={`${KICK} text-[#136F58]`}>After your call</p>
          <h2 className={H2}>Leave with a plan, not just a chat.</h2>
          <div className="mt-5">
            <More label="What you get" title="What you leave with" wide>
              <ul className="flex flex-col gap-3">
                <Tick>Whether you need to see a doctor, and how soon.</Tick>
                <Tick>A checklist that ticks off as you go.</Tick>
                <Tick>Pove remembers what you told him, so next time you don&apos;t start again.</Tick>
              </ul>
              <div className="mt-5"><AfterCallExample /></div>
              <div className="mt-5 rounded-[20px] bg-surface-2 p-4">
                <b className="block text-[16px]">Then, a full health check</b>
                <p className="mt-1 text-[14.5px] text-muted">With your account: wellbeing, heart age, and diabetes and kidney risk. Pove reads it before your next call.</p>
                <Link href="/login?next=/check" className="mt-3 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-white">Log in to take the check<Icon name="arrowRight" size={16} strokeWidth={2.4} /></Link>
              </div>
            </More>
          </div>
        </Page>
      ),
    },
    {
      id: "tests", label: "Tests and medicines",
      node: (
        <Page bg="bg-[#FFF6E0]" mediaBg="bg-[#2b6b3d]" media={<>
          <Image src="/photos/food.jpg" alt="Water, fruit and greens" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
          <div className="absolute right-3 bottom-3 left-3 grid grid-cols-2 gap-2">
            {["Lab tests at home", "Medicines delivered"].map((t) => <span key={t} className="rounded-[16px] bg-white px-3 py-3 text-center text-[14.5px] font-bold">{t}</span>)}
          </div>
        </>}>
          <p className={`${KICK} text-[#7A5200]`}>With the Poveon team</p>
          <h2 className={H2}>Tests at home. Medicines delivered.</h2>
          <div className="mt-5">
            <More label="How it works" tone="light" title="Tests, medicines and doctors">
              <ul className="flex flex-col gap-3">
                <Tick>Pove can suggest tests. A health worker collects your sample at home, or visit a partner lab.</Tick>
                <Tick>Partner pharmacies find your medicines and deliver to your door.</Tick>
                <Tick>Need a doctor soon? Our team helps you see one quickly.</Tick>
              </ul>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href="/home-tests" className="inline-flex min-h-[46px] items-center rounded-full bg-ink px-5 text-[15px] font-semibold text-white">Lab tests</Link>
                <Link href="/medication" className="inline-flex min-h-[46px] items-center rounded-full bg-surface-2 px-5 text-[15px] font-semibold">Medicines</Link>
                <Link href="/doctor" className="inline-flex min-h-[46px] items-center rounded-full bg-surface-2 px-5 text-[15px] font-semibold">See a doctor</Link>
              </div>
            </More>
          </div>
        </Page>
      ),
    },
    {
      id: "brain", label: "Brain games",
      node: (
        <Page bg="bg-[#FFD166]" mediaBg="bg-transparent" media={
          <div className="flex h-full items-center justify-center"><LoopVideo src="/video/brain-games-clip.mp4" label="Brain games with Pove, playing" className="h-full rounded-[22px] bg-white object-cover shadow-[0_20px_40px_-18px_rgb(0_0_0/0.45)] [aspect-ratio:9/16]" /></div>
        }>
          <p className={`${KICK} text-[#6B4A00]`}>Brain games with Pove</p>
          <h2 className={`${H2} text-[#161B22]`}>How sharp is your brain?</h2>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link href="/brain" className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#161B22] px-5 text-[15px] font-semibold text-white">Play brain games<Icon name="arrowRight" size={16} strokeWidth={2.4} /></Link>
            <More label="The five games" tone="white" title="Brain games with Pove">
              <ul className="grid gap-2">
                {GAMES.filter((g) => g.built).map((g) => (
                  <li key={g.slug}>
                    <Link href={g.path} className="flex min-h-[64px] items-center gap-3 rounded-[18px] bg-surface-2 px-3 py-2.5">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] text-white" style={{ background: g.theme.accent }}><Icon name={g.icon} size={19} strokeWidth={2.3} /></span>
                      <span className="min-w-0 flex-1"><b className="block text-[15.5px]">{g.name}</b><span className="block text-[13.5px] text-muted">{g.tagline}</span></span>
                      <span className="shrink-0 text-[12.5px] font-bold text-muted">{g.time}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[13px] text-muted">For fun and tracking your own progress. Not a medical test.</p>
            </More>
          </div>
        </Page>
      ),
    },
    {
      id: "questions", label: "Questions",
      node: (
        <Page bg="bg-[#F3F5F8]" media={<Image src="/photos/women-group.jpg" alt="Four women smiling together" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover object-[50%_30%]" />}>
          <p className={`${KICK} text-[#136F58]`}>Good to know</p>
          <h2 className={H2}>Questions?</h2>
          <div className="mt-4 flex flex-col items-start gap-2">
            {faq.slice(0, 2).map(([q, a]) => <More key={q} label={q} title={q}><p className="text-[16px] leading-relaxed">{a}</p></More>)}
            <More label="All questions" tone="green" title="Questions" wide><FaqSearch items={faq} icon={null} /></More>
          </div>
        </Page>
      ),
    },
  ];

  const start = (
    <div className="flex flex-col gap-4">
      {guest && <Link href="/talk" className="flex items-center justify-between gap-3 rounded-2xl bg-good-bg px-4 py-3 text-[14.5px] font-semibold text-good-text">You already have minutes. Go to your Pove page<Icon name="arrowRight" size={18} strokeWidth={2.4} /></Link>}
      <div className="grid grid-cols-2 gap-2 text-[14px]">
        <span className="flex items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2.5 font-semibold"><Icon name="phone" size={17} strokeWidth={2.3} className="text-[#136F58]" />Call: uses the time you talk</span>
        <span className="flex items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2.5 font-semibold"><Icon name="chat" size={17} strokeWidth={2.3} className="text-[#136F58]" />Chat: {chatMinutes} min, however long</span>
      </div>
      <MinutesPicker price={price} signedIn={signedIn} id="start" />
      <p className="text-center text-[13px] text-muted">Unused minutes are saved for next time.</p>
    </div>
  );

  return (
    <main className="relative w-full">
      <div className="absolute inset-x-0 top-0 z-40"><SiteHeader light /></div>
      <SwipeDeck pages={pages.map((p) => <Fragment key={p.id}>{p.node}</Fragment>)} ids={pages.map((p) => p.id)} labels={pages.map((p) => p.label)} start={start} startTitle="Talk to Pove" />
    </main>
  );
}
