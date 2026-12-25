export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { SubmitButton } from "@/components/buttons";
import { inviteByToken, maskEmail, sameEmail } from "@/lib/families/server";
import { currentUser, supabaseConfigured } from "@/lib/supabase/server";
import { LoginForm } from "@/app/login/login-form";
import { JoinFlow } from "./join-flow";

export const metadata: Metadata = { title: "Join a family", robots: { index: false } };

/** An invitation to join a family: confirm your email, watch the video, read what is shared, then join. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ok = supabaseConfigured();
  const [inv, user] = ok ? await Promise.all([inviteByToken(token).catch(() => null), currentUser().catch(() => null)]) : [null, null];
  return (
    <main className="mx-auto w-full max-w-[560px] px-5 pt-5 pb-16">
      <Logo />
      {!inv ? (
        <div className="mt-8 rounded-[var(--radius-xl)] bg-surface-2 p-6 text-center">
          <h1 className="text-[22.5px] font-bold">This invitation has expired</h1>
          <p className="mt-2 text-[14px] text-muted">Invitations last 14 days, and work once. Ask the person who invited you for a new one.</p>
          <Link href="/" className="mt-4 inline-block text-[14px] font-semibold text-primary underline">Go to Poveon</Link>
        </div>
      ) : (
        <div className="mt-7 flex flex-col gap-6">
          <div>
            <p className="text-[13px] font-semibold text-primary">Family invitation</p>
            <h1 className="mt-1 text-[30.5px] leading-tight font-bold">Join {inv.family}</h1>
            <p className="mt-2 text-[15.5px] text-muted">Invited by <b className="text-ink">{inv.by}</b>.</p>
          </div>
          {!user ? (
            <div className="rounded-[var(--radius-xl)] border border-line bg-surface p-5">
              <h2 className="text-xl font-semibold">First, confirm it&apos;s you</h2>
              <p className="mt-1 mb-4 text-[14px] text-muted">We&apos;ll email a code to {maskEmail(inv.email)}. Use that email so we know the invitation reached the right person.</p>
              <LoginForm next={`/join/${token}`} presetEmail={inv.email} />
            </div>
          ) : !sameEmail(user.email, inv.email) ? (
            <div className="rounded-[var(--radius-xl)] bg-act-bg p-5 text-act-text">
              <p className="font-semibold">This invitation was sent to {maskEmail(inv.email)}.</p>
              <p className="mt-1 text-[14px]">You&apos;re signed in as {user.email}. Sign out, then sign in with the invited email.</p>
              <form action="/auth/signout" method="post" className="mt-3"><SubmitButton className="min-h-[44px] rounded-full bg-white px-5 text-[14px] font-semibold text-ink">Sign out</SubmitButton></form>
            </div>
          ) : (
            <JoinFlow token={token} family={inv.family} by={inv.by} label={inv.label} />
          )}
        </div>
      )}
    </main>
  );
}
