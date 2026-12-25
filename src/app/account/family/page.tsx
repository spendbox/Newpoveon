export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { features } from "@/config/site";
import Image from "next/image";
import { redirect } from "next/navigation";
import { site } from "@/config/site";
import { Icon } from "@/components/icons";
import { MemberForm } from "@/components/family/member-form";
import { ageText, memberActive, RELATION_LABEL, toolsFor, TOOLS } from "@/lib/family/members";
import { listMembers } from "@/lib/family/server";
import { lagosDay } from "@/lib/plan/engine";
import { loadPlanSettings } from "@/lib/plan/settings";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getUser } from "../data";
import { myFamilies } from "@/lib/families/server";
import { CreateFamilyForm } from "../families/forms";
import { PageHead } from "../panels";

export const metadata: Metadata = { title: "My family", robots: { index: false } };
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: site.timeZone });

export default async function FamilyPage({ searchParams }: PageProps<"/account/family">) {
  if (!supabaseConfigured()) redirect("/account");
  const user = await getUser();
  const [members, settings, fams] = await Promise.all([listMembers(user.id).catch(() => []), loadPlanSettings(), myFamilies(user.id).catch(() => [])]);
  const sp = await searchParams;
  const adding = sp.add === "1" || members.length === 0;
  const intoFamily = typeof sp.family === "string" ? fams.find((f) => f.id === sp.family) : undefined;
  const today = lagosDay();
  const price = settings.familyPrice;
  return (
    <div className="max-w-3xl">
      <PageHead eyebrow="Care" title="My family" sub={`Look after the people you love: Mom and Dad, your partner, your children. Each person gets checks that fit their age${price ? `, for ₦${price.toLocaleString("en-NG")} a month each` : ", free"}.`} />
      {members.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {members.map((m) => {
            const active = memberActive(m, today);
            return (
              <li key={m.id}>
                <Link href={`/account/family/${m.id}`} className="flex items-center gap-4 rounded-[var(--radius-lg)] border border-line bg-surface p-4 hover:border-primary hover:shadow-[var(--shadow-sm)]">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-soft font-display text-xl font-bold text-primary">{m.name.slice(0, 1).toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15.5px] font-semibold">{m.name}</span>
                    <span className="block text-sm text-muted">{RELATION_LABEL[m.relation]} · {ageText(m.dob)}</span>
                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${active ? "bg-good-bg text-good-text" : "bg-check-bg text-check-text"}`}>
                      {!features.free && active && m.paid_until ? `Active until ${when.format(new Date(`${m.paid_until}T12:00:00Z`))}` : "Free to use"}
                    </span>
                    <span className="mt-1 block truncate text-xs text-subtle">{toolsFor(m).map((k) => TOOLS[k].title).join(" · ")}</span>
                  </span>
                  <Icon name="arrowRight" size={18} strokeWidth={2} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {adding ? (
        <section className="mt-6 overflow-hidden rounded-[var(--radius-xl)] border border-line bg-surface p-5 md:p-6">
          {members.length === 0 && (
            <div className="relative -mx-5 -mt-5 mb-5 aspect-[16/9] md:-mx-6 md:-mt-6 md:aspect-[5/2]">
              <Image src="/photos/mom-baby.jpg" alt="A smiling mother holding her wide-eyed baby" fill priority sizes="(min-width: 768px) 768px, 100vw" className="object-cover object-[50%_35%]" />
            </div>
          )}
          <h2 className="text-2xl font-semibold">Add someone</h2>
          <p className="mt-1 mb-5 text-[14px] text-muted">Only you can see who you add and what&apos;s saved for them. Adding is free.{price ? <> Fill in a check for them, then pay ₦{price.toLocaleString("en-NG")} when you&apos;re ready to see the results.</> : " Every check and result is free too."}</p>
          {intoFamily ? (
            <>
              <p className="mb-4 flex items-center gap-2 rounded-[var(--radius-md)] bg-primary-soft px-4 py-2.5 text-[14px]"><Icon name="family" size={18} strokeWidth={2} /> Adding to <b>{intoFamily.name}</b> <Link href="/account/family?add=1" className="ml-auto text-sm font-semibold text-primary underline">Change</Link></p>
              <MemberForm familyId={intoFamily.id} />
            </>
          ) : (
            <div>
              <h3 className="text-lg font-semibold">Which family is this person in?</h3>
              {fams.length > 0 && (
                <ul className="mt-3 flex flex-col gap-2">
                  {fams.map((f) => (
                    <li key={f.id}><Link href={`/account/family?add=1&family=${f.id}`} className="flex min-h-[56px] items-center gap-3 rounded-[var(--radius-md)] border border-line-strong px-4 font-semibold hover:border-primary"><Icon name="family" size={20} strokeWidth={2} /><span className="min-w-0 flex-1 truncate">{f.name}</span><span className="text-[12.5px] font-normal text-muted">{f.members} joined</span><Icon name="arrowRight" size={16} strokeWidth={2} /></Link></li>
                  ))}
                </ul>
              )}
              <div className="mt-4 rounded-[var(--radius-md)] border border-dashed border-line-strong p-4">
                <p className="mb-2 text-[14px] font-semibold">{fams.length ? "Or start a new family" : "Start by creating your family"}</p>
                <CreateFamilyForm then="add" />
              </div>
            </div>
          )}
        </section>
      ) : (
        <Link href="/account/family?add=1" className="mt-4 flex min-h-[56px] items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-dashed border-line-strong text-[15px] font-semibold whitespace-nowrap hover:border-primary hover:text-primary">
          <Icon name="user" size={18} strokeWidth={2} /> Add someone
        </Link>
      )}
    </div>
  );
}
