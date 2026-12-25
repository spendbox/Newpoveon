import type { Metadata } from "next";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { Logo } from "@/components/ui";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

const PERKS: [IconName, string, string][] = [
  ["chat", "Pove remembers you", "Your past calls, so you never start again"],
  ["clipboard", "Summaries and checklists", "Every call's plan, kept in one place"],
  ["family", "Your family too", "Look after your child or parents from one account"],
];

/** Log in or create an account. The top matches the landing page: a deep green card, yellow highlight. */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/account";
  return (
    <main className="w-full pb-16">
      <section className="relative mx-2 mt-2 overflow-hidden rounded-[30px] bg-[radial-gradient(120%_90%_at_90%_10%,#1d7a62_0%,#0F3D32_55%,#0a2a23_100%)] text-white md:mx-3.5 md:rounded-[34px]">
        <span aria-hidden className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-[#FFD166]/15 blur-3xl" />
        <header className="relative mx-auto flex w-full max-w-[1100px] items-center justify-between px-5 py-5 md:px-8">
          <Logo />
          <Link href="/" className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-white/75 hover:text-white"><Icon name="arrowLeft" size={17} strokeWidth={2.4} />Home</Link>
        </header>
        <div className="relative mx-auto grid w-full max-w-[1100px] items-center gap-8 px-5 pt-3 pb-12 md:grid-cols-[1.1fr_1fr] md:gap-14 md:px-8 md:pt-8 md:pb-16">
          <div className="lp-in">
            <p className="text-[13px] font-bold text-[#8FD3BF]">Your Poveon account</p>
            <h1 className="mt-3 font-display text-[38.5px] leading-[1] font-bold tracking-[-0.035em] md:text-[58.5px]">Log in or <span className="text-[#FFD166]">create an account.</span></h1>
            <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-white/75">One email is all it takes. New here? We&apos;ll send a code to confirm it, then you choose a password.</p>
          </div>
          <ul className="lp-in hidden flex-col gap-3 [--d:.12s] md:flex">
            {PERKS.map(([icon, t, d]) => (
              <li key={t} className="flex items-center gap-3.5 rounded-[22px] bg-white/[0.08] p-4 ring-1 ring-white/12 backdrop-blur">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFD166] text-[#161B22]"><Icon name={icon} size={21} strokeWidth={2.3} /></span>
                <span className="min-w-0"><b className="block text-[15px]">{t}</b><span className="text-[13px] text-white/70">{d}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className="relative mx-auto -mt-6 w-full max-w-[460px] px-4">
        <div className="rounded-[28px] bg-surface p-6 shadow-[0_24px_60px_-28px_rgb(22_27_34/0.45)] ring-1 ring-line md:p-7">
          <p className="text-[15px] text-muted">Results you saved with this email are added to your account.</p>
          {sp.error && <p className="mt-3 rounded-[var(--radius-md)] bg-check-bg px-4 py-3 text-sm font-medium text-check-text">That link has expired. Please log in with your email below.</p>}
          <LoginForm next={next} />
        </div>
      </div>
    </main>
  );
}
