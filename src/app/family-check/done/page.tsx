export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/page-hero";
import { ButtonLink, Notice } from "@/components/ui";
import { EntryResult } from "@/components/family/results";
import { LoginForm } from "@/app/login/login-form";
import { confirmFamilyPayment, isFamilyReference } from "@/lib/family/payment";
import type { EntryKind } from "@/lib/family/members";
import { paystackConfigured } from "@/lib/paystack";
import { currentUser, supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";

const withinADay = (iso: string) => Date.now() - new Date(iso).getTime() < 86_400_000;

export const metadata: Metadata = { title: "Saved", robots: { index: false, follow: false } };

/** Back from Paystack after saving a family member's check. Shows the results once, then the way into the account. */
export default async function FamilyDonePage({ searchParams }: PageProps<"/family-check/done">) {
  const { reference } = await searchParams;
  const ok = supabaseConfigured() && paystackConfigured() && isFamilyReference(reference);
  const r = ok ? await confirmFamilyPayment(reference, "verify").catch(() => null) : null;
  let view: { name: string; kind: EntryKind; result: Record<string, unknown> | null } | null = null;
  if (r?.paid && r.memberId) {
    const sb = supabaseAdmin();
    // Results are shown here only for a day after paying. After that, log in to see them.
    const { data: p } = await sb.from("plan_purchases").select("paid_at").eq("reference", reference as string).maybeSingle();
    if (p?.paid_at && withinADay(p.paid_at)) {
      const [{ data: m }, { data: e }] = await Promise.all([
        sb.from("family_members").select("name").eq("id", r.memberId).maybeSingle(),
        sb.from("family_entries").select("kind, result").eq("member_id", r.memberId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      ]);
      if (m && e) view = { name: m.name as string, kind: e.kind as EntryKind, result: e.result as Record<string, unknown> | null };
    }
  }
  const user = r?.paid ? await currentUser().catch(() => null) : null;
  const signedIn = !!user?.email && !!r?.paid && r.email?.toLowerCase() === user.email.toLowerCase();
  const next = r?.paid && r.memberId ? `/account/family/${r.memberId}` : "/account/family";

  return (
    <>
      <div className="bg-[#161B22]"><SiteHeader /></div>
      <main className="mx-auto w-full max-w-2xl px-5 pt-6 pb-24">
        {!r?.paid ? (
          <>
            <h1 className="text-[30px] font-bold">We&apos;re checking your payment</h1>
            <div className="mt-4"><Notice tone="warn">We couldn&apos;t confirm it yet. If money left your account, refresh this page in a minute, or log in: it will be saved there.</Notice></div>
            <ButtonLink href="/login?next=/account/family" variant="secondary" className="mt-5">Log in</ButtonLink>
          </>
        ) : (
          <>
            <p className="text-[13px] font-semibold tracking-[0.06em] text-primary uppercase">Saved</p>
            <h1 className="mt-1 text-[32px] leading-[1.1] font-bold">{view ? `${view.name}'s results` : "Your family member is saved"}</h1>
            {view && <div className="mt-5"><EntryResult kind={view.kind} result={view.result} /></div>}
            <section className="mt-8 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
              {signedIn ? (
                <>
                  <h2 className="text-xl font-semibold">Everything is in My family</h2>
                  <p className="mt-1 text-[15px] text-muted">Do more checks any time this month.</p>
                  <ButtonLink href={next} className="mt-4" iconRight="arrowRight">Go to {view?.name ?? "My family"}</ButtonLink>
                </>
              ) : (
                <>
                  <h2 className="text-xl font-semibold">{r.accountCreated ? "Your account is ready" : "Log in to see it any time"}</h2>
                  <p className="mt-1 text-[15px] text-muted">Everything is saved under My family{r.email ? <> for <b className="break-all">{r.email}</b></> : null}. Log in to add growth, vaccines or more checks this month.</p>
                  <LoginForm next={next} presetEmail={r.email ?? undefined} />
                </>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
