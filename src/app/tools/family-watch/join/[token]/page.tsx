import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/shell";
import { ButtonLink } from "@/components/buttons";
import { toolBySlug } from "@/lib/tools/registry";
import { currentUser, supabaseConfigured } from "@/lib/supabase/server";
import { watchForInvite } from "@/lib/tools/watch-server";
import { JoinForm } from "./join-form";

export const metadata: Metadata = { title: "Join Family Watch", robots: { index: false } };
const tool = toolBySlug("family-watch")!;

/** A brother or sister joins a Family Watch from an invite link. They need an account (for alert emails). */
export default async function Page({ params }: PageProps<"/tools/family-watch/join/[token]">) {
  const { token } = await params;
  const ok = supabaseConfigured();
  const [w, user] = ok ? await Promise.all([watchForInvite(token).catch(() => null), currentUser().catch(() => null)]) : [null, null];
  return (
    <ToolPage tool={tool} hideHead>
      {!w ? (
        <div className="rounded-[var(--radius-xl)] bg-surface-2 p-6 text-center"><h1 className="text-[22.5px] font-bold">This invite has expired</h1><p className="mt-2 text-[14px] text-muted">Invites last 14 days. Ask for a new one.</p></div>
      ) : (
        <div className="flex flex-col gap-5 pt-2">
          <div><p className="text-[14px] font-semibold text-primary">Family Watch</p><h1 className="mt-1 text-[28.5px] leading-tight font-bold">Help look after {w.name}</h1><p className="mt-2 text-[15px] leading-7 text-muted">You&rsquo;ve been invited to see {w.name}&rsquo;s {w.tracks.includes("sugar") && w.tracks.includes("bp") ? "blood pressure and sugar" : w.tracks.includes("sugar") ? "blood sugar" : "blood pressure"} readings, and get an email if one is high.</p></div>
          {user ? <JoinForm token={token} /> : <ButtonLink href={`/login?next=${encodeURIComponent(`/tools/family-watch/join/${token}`)}`} icon="user">Sign in or create an account</ButtonLink>}
        </div>
      )}
    </ToolPage>
  );
}
