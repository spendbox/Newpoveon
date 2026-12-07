export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { MemberForm } from "@/components/family/member-form";
import { ageText, FAMILY_LIMIT, RELATION_LABEL, toolsFor, TOOLS } from "@/lib/family/members";
import { hasActivePlan, listMembers } from "@/lib/family/server";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../data";
import { PageHead } from "../panels";
import { RenewBox } from "../renew-box";

export const metadata: Metadata = { title: "My family", robots: { index: false } };

export default async function FamilyPage({ searchParams }: PageProps<"/account/family">) {
  if (!supabaseConfigured()) redirect("/account");
  const { user } = await getAccount();
  const [members, active] = await Promise.all([listMembers(user.id).catch(() => []), hasActivePlan(user.id)]);
  const adding = (await searchParams).add === "1" || members.length === 0;
  return (
    <div className="max-w-3xl">
      <PageHead eyebrow="Care" title="My family" sub="Look after the people you love: Mama and Papa, your partner, your children. Each person gets checks that fit their age." />
      {members.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {members.map((m) => (
            <li key={m.id}>
              <Link href={`/account/family/${m.id}`} className="flex items-center gap-4 rounded-[var(--radius-lg)] border border-line bg-surface p-4 hover:border-primary hover:shadow-[var(--shadow-sm)]">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-soft font-display text-xl font-bold text-primary">{m.name.slice(0, 1).toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px] font-semibold">{m.name}</span>
                  <span className="block text-sm text-muted">{RELATION_LABEL[m.relation]} · {ageText(m.dob)}</span>
                  <span className="block truncate text-xs text-subtle">{toolsFor(m).map((k) => TOOLS[k].title).join(" · ")}</span>
                </span>
                <Icon name="arrowRight" size={18} strokeWidth={2} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!active ? (
        <div className="mt-6"><RenewBox what="Family checks" /></div>
      ) : members.length >= FAMILY_LIMIT ? (
        <p className="mt-6 text-sm text-muted">You&apos;ve added {FAMILY_LIMIT} people, the most for now.</p>
      ) : adding ? (
        <section className="mt-6 rounded-[var(--radius-xl)] border border-line bg-surface p-5 md:p-6">
          <h2 className="text-2xl font-semibold">Add someone</h2>
          <p className="mt-1 mb-5 text-[15px] text-muted">Only you can see who you add and what&apos;s saved for them.</p>
          <MemberForm />
        </section>
      ) : (
        <Link href="/account/family?add=1" className="mt-4 flex min-h-[56px] items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-dashed border-line-strong text-[16px] font-semibold whitespace-nowrap hover:border-primary hover:text-primary">
          <Icon name="user" size={18} strokeWidth={2} /> Add someone
        </Link>
      )}
    </div>
  );
}
