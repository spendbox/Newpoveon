export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { invitesForEmail, myFamilies } from "@/lib/families/server";
import { listMembers } from "@/lib/family/server";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../data";
import { PageHead } from "../panels";
import { CreateFamilyForm } from "./forms";

export const metadata: Metadata = { title: "Families", robots: { index: false } };

export default async function Page() {
  if (!supabaseConfigured()) redirect("/account");
  const { user } = await getAccount();
  const [families, looked, invites] = await Promise.all([
    myFamilies(user.id).catch(() => []), listMembers(user.id).catch(() => []), user.email ? invitesForEmail(user.email).catch(() => []) : Promise.resolve([]),
  ]);
  return (
    <div className="max-w-3xl">
      <PageHead eyebrow="Care" title="Families" sub="Create a family, invite the people you love, and look out for each other. Everyone sees a basic summary, and can hide it or leave at any time." />

      {invites.length > 0 && (
        <section className="mb-6" aria-label="Invitations">
          <h2 className="text-xl font-semibold">Invitations for you</h2>
          <p className="mt-1 text-[14px] text-muted">Open the link in the email to join. It confirms it&apos;s you.</p>
          <ul className="mt-3 flex flex-col gap-2">
            {invites.map((i) => <li key={i.id} className="rounded-[var(--radius-lg)] border border-sun bg-sun-soft p-4 text-[15px]"><b>{i.by}</b> invited you to join <b>{i.family}</b>. Check your email for the invitation link.</li>)}
          </ul>
        </section>
      )}

      {families.length > 0 && (
        <section aria-label="Your families">
          <ul className="grid gap-3 sm:grid-cols-2">
            {families.map((f) => (
              <li key={f.id}>
                <Link href={`/account/families/${f.id}`} className="flex items-center gap-4 rounded-[var(--radius-lg)] border border-line bg-surface p-4 hover:border-primary hover:shadow-[var(--shadow-sm)]">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"><Icon name="family" size={24} strokeWidth={2} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-semibold">{f.name}</span>
                    <span className="block text-sm text-muted">{f.members} {f.members === 1 ? "person" : "people"} · {f.role === "owner" ? "You created it" : "You joined"}</span>
                  </span>
                  <Icon name="arrowRight" size={18} strokeWidth={2} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6 rounded-[var(--radius-xl)] border border-line bg-surface p-5 md:p-6" aria-label="Create a family">
        <h2 className="text-xl font-semibold">{families.length ? "Start another family" : "Start your family"}</h2>
        <p className="mt-1 mb-4 text-[15px] text-muted">Name it first. Then add people: invite adults by email, or add children and parents you look after.</p>
        <CreateFamilyForm />
      </section>

      <Link href="/account/family" className="mt-6 flex items-center gap-4 rounded-[var(--radius-lg)] border border-line bg-surface p-4 hover:border-primary">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink"><Icon name="user" size={22} strokeWidth={2} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-semibold">People I look after</span>
          <span className="block text-sm text-muted">{looked.length ? `${looked.length} ${looked.length === 1 ? "person" : "people"}: children, parents and others you fill checks in for.` : "Children, parents and others you fill checks in for."}</span>
        </span>
        <Icon name="arrowRight" size={18} strokeWidth={2} />
      </Link>
    </div>
  );
}
