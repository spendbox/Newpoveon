import type { Metadata } from "next";
import { EYEBROW } from "@/components/page-hero";
import { PatternStrip } from "@/components/pattern-strip";
import { Logo } from "@/components/ui";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/account";
  return (
    <main className="w-full pb-16">
      <div className="bg-[#0E2A24] text-white">
        <header className="mx-auto flex w-full max-w-[430px] items-center px-6 py-5 text-white"><Logo /></header>
        <div className="mx-auto w-full max-w-[430px] px-6 pt-4 pb-10">
          <p className={`${EYEBROW} text-[#8FD3BF]`}>Your Poveon account</p>
          <h1 className="mt-4 text-[40px] leading-[1] font-bold tracking-[-0.03em] text-white">Log in or <span className="text-[#FFD166]">create an account.</span></h1>
        </div>
      </div>
      <PatternStrip />
      <div className="mx-auto w-full max-w-[430px] px-6 pt-8">
      <p className="text-[17px] text-muted">Enter your email. New here? We&apos;ll send you a code to confirm it, then you choose a password. Results you saved with this email are added to your account.</p>
      {sp.error && <p className="mt-3 rounded-[var(--radius-md)] bg-check-bg px-4 py-3 text-sm font-medium text-check-text">That link has expired. Please log in with your email below.</p>}
      <LoginForm next={next} />
      </div>
    </main>
  );
}
