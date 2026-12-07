export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { Logo, Narrow } from "@/components/ui";
import { memberForInvite } from "@/lib/family/server";
import { supabaseConfigured } from "@/lib/supabase/server";
import { InviteCheck } from "./invite-check";

export const metadata: Metadata = { title: "Your health check", robots: { index: false, follow: false } };

/** A private link a family member opens to answer their own check. */
export default async function InvitePage({ params }: PageProps<"/f/[token]">) {
  const { token } = await params;
  const member = supabaseConfigured() ? await memberForInvite(token).catch(() => null) : null;
  return (
    <Narrow>
      <div className="mb-6"><Logo /></div>
      {member ? (
        <InviteCheck token={token} member={{ name: member.name, dob: member.dob, sex: member.sex }} />
      ) : (
        <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-6">
          <h1 className="text-2xl font-semibold">This link has expired</h1>
          <p className="mt-2 text-[15px] text-muted">Links work once and last 14 days. Ask the person who sent it to make a new one.</p>
        </section>
      )}
    </Narrow>
  );
}
