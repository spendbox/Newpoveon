export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { SubmitButton } from "@/components/buttons";
import { familySuggestions, AREA_LABEL, STATUS_LABEL, type PersonView } from "@/lib/families/summary";
import { dependantsIn, familyView, getFamily, myMembership, peopleIn, pendingInvites } from "@/lib/families/server";
import { listMembers } from "@/lib/family/server";
import { RELATION_LABEL } from "@/lib/family/members";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getUser } from "../../data";
import { PageHead } from "../../panels";
import { InviteForm } from "../forms";
import { ProfileArt } from "@/components/profile-art";
import { IconPicker } from "../icon-picker";
import { assignAction, iconAction, deleteFamilyAction, leaveFamilyAction, removeMemberAction, revokeInviteAction, shareAction } from "../actions";

export const metadata: Metadata = { title: "Family", robots: { index: false } };
const quiet = "min-h-[40px] rounded-full border border-line-strong px-4 text-[13px] font-semibold hover:bg-ground";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!supabaseConfigured()) redirect("/account");
  const { id } = await params;
  const err = (await searchParams).err;
  const user = await getUser();
  // Everything at once: each lookup waiting for the last is what made this page slow.
  const [mine, family, people, invites, inFamily, looked] = await Promise.all([myMembership(user.id, id), getFamily(id), peopleIn(id), pendingInvites(id), dependantsIn(id), listMembers(user.id)]);
  if (!mine || !family) notFound();
  const owner = mine.role === "owner";
  const view = await familyView(id, user.id, { people, deps: inFamily }).catch(() => [] as PersonView[]);
  const next = familySuggestions(view, id);
  const mineIn = new Set(inFamily.map((d) => d.id));
  const addable = looked.filter((m) => !mineIn.has(m.id));

  return (
    <div className="max-w-3xl">
      <Link href="/account/families" className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> Families</Link>
      <PageHead eyebrow="Family" title={family.name} sub={`${people.length} ${people.length === 1 ? "person has" : "people have"} joined.`} />
      {typeof err === "string" && <p role="alert" className="mb-4 rounded-[var(--radius-md)] bg-act-bg px-4 py-3 text-[13px] font-semibold text-act-text">{err}</p>}

      {owner && (
        <details className="mb-5 rounded-[var(--radius-xl)] border border-line bg-surface p-4">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-3 font-semibold [&::-webkit-details-marker]:hidden"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary"><Icon name={family.icon} size={20} strokeWidth={2} /></span> Change the family icon</summary>
          <form action={iconAction} className="mt-3 flex flex-col gap-3"><input type="hidden" name="family" value={id} /><IconPicker value={family.icon} /><SubmitButton className={quiet}>Save icon</SubmitButton></form>
        </details>
      )}

      <section aria-labelledby="how" className="rounded-[var(--radius-xl)] border border-line bg-surface p-5">
        <h2 id="how" className="text-xl font-semibold">How everyone is doing</h2>
        <p className="mt-1 text-[13px] text-muted">A basic summary only. No numbers and no answers. Each person chooses whether to share theirs.</p>
        <ul className="mt-3 divide-y divide-line">
          {view.map((p) => (
            <li key={p.key} className="py-3">
              <p className="font-semibold">{p.name}{p.you && " (you)"} {p.note && <span className="text-[12.5px] font-normal text-muted">· {p.note}</span>}</p>
              {p.hidden ? (
                <p className="mt-1 text-[13px] text-muted">{p.you ? "You are hiding your summary from the family." : "Summary hidden."}</p>
              ) : p.areas.length ? (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {p.areas.map((a) => (
                    <li key={a.area} className={`rounded-full px-3 py-1 text-[12.5px] font-semibold ${a.status === "act" ? "bg-act-bg text-act-text" : a.status === "check" ? "bg-sun-soft text-[#8A5A00]" : "bg-calm-blue-soft text-ink"}`}>{AREA_LABEL[a.area]}: {STATUS_LABEL[a.status]}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-[13px] text-muted">Hasn&apos;t done a health check yet.</p>
              )}
              {!p.hidden && p.checkedAt && <p className="mt-1.5 text-[12px] text-subtle">Last check {new Date(p.checkedAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</p>}
            </li>
          ))}
        </ul>
      </section>

      {next.length > 0 && (
        <section aria-labelledby="next" className="mt-5 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
          <h2 id="next" className="text-xl font-semibold">What&apos;s next for the family</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {next.map((s) => (
              <li key={s.id}><Link href={s.href} className="block rounded-[var(--radius-md)] bg-ground p-3 hover:shadow-[var(--shadow-md)]"><span className="block font-semibold">{s.title}</span><span className="text-[12.5px] text-muted">{s.note}</span></Link></li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-subtle">These come from what people chose to share. A guide only, not medical advice.</p>
        </section>
      )}

      <section aria-labelledby="who" className="mt-5 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
        <h2 id="who" className="text-xl font-semibold">Who has joined</h2>
        <ul className="mt-3 divide-y divide-line">
          {people.map((p) => (
            <li key={p.user_id} className="flex items-center gap-3 py-3">
              {p.avatar ? <ProfileArt id={p.avatar} size={40} /> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft font-display font-bold text-primary">{p.name.slice(0, 1).toUpperCase()}</span>}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{p.name}{p.user_id === user.id && " (you)"}</span>
                <span className="block text-[12.5px] text-muted">{[p.label, p.role === "owner" ? "Created the family" : null].filter(Boolean).join(" · ") || "Member"}{!p.share_summary && " · summary hidden"}</span>
              </span>
              {owner && p.user_id !== user.id && (
                <form action={removeMemberAction}><input type="hidden" name="family" value={id} /><input type="hidden" name="user" value={p.user_id} /><SubmitButton className={quiet}>Remove</SubmitButton></form>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="invite" className="mt-5 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
        <h2 id="invite" className="text-xl font-semibold">Invite an adult</h2>
        <p className="mt-1 mb-4 text-[14px] text-muted">They get an email, confirm it&apos;s them, watch a short video, and read what is shared before they join.</p>
        <InviteForm familyId={id} familyName={family.name} />
        {invites.length > 0 && (
          <div className="mt-5">
            <h3 className="text-[14px] font-semibold">Waiting to join</h3>
            <ul className="mt-2 divide-y divide-line">
              {invites.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1 text-[13px]"><span className="block truncate font-semibold">{i.label ? `${i.label} · ` : ""}{i.email}</span><span className="text-muted">Sent {new Date(i.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}</span></span>
                  <form action={revokeInviteAction}><input type="hidden" name="family" value={id} /><input type="hidden" name="invite" value={i.id} /><SubmitButton className={quiet}>Cancel</SubmitButton></form>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="looked" className="mt-5 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
        <h2 id="looked" className="text-xl font-semibold">Children and others you look after</h2>
        <p className="mt-1 text-[14px] text-muted">People you fill checks in for, without an account. Adding them here lets the family&apos;s joined members see their basic summary.</p>
        {inFamily.length > 0 && (
          <ul className="mt-3 divide-y divide-line">
            {inFamily.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1 text-[14px]"><b>{d.name}</b> <span className="text-muted">· {RELATION_LABEL[d.relation as keyof typeof RELATION_LABEL] ?? d.relation}</span></span>
                {d.owner_id === user.id && <form action={assignAction}><input type="hidden" name="family" value={id} /><input type="hidden" name="member" value={d.id} /><input type="hidden" name="remove" value="1" /><SubmitButton className={quiet}>Take out</SubmitButton></form>}
              </li>
            ))}
          </ul>
        )}
        {addable.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {addable.map((m) => (
              <li key={m.id}><form action={assignAction}><input type="hidden" name="family" value={id} /><input type="hidden" name="member" value={m.id} />
                <SubmitButton className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-line-strong px-4 text-[13px] font-semibold hover:bg-ground"><Icon name="plus" size={14} strokeWidth={2.6} />Add {m.name}</SubmitButton></form></li>
            ))}
          </ul>
        ) : null}
        <Link href={`/account/family?add=1&family=${id}`} className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-primary hover:underline"><Icon name="user" size={16} strokeWidth={2} /> Add a child or parent to look after</Link>
      </section>

      <section aria-labelledby="mine" className="mt-5 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
        <h2 id="mine" className="text-xl font-semibold">Your choices</h2>
        <form action={shareAction} className="mt-3 flex items-start gap-3">
          <input type="hidden" name="family" value={id} />
          <label className="flex flex-1 items-start gap-3 text-[14px]"><input type="checkbox" name="share" defaultChecked={mine.share_summary} className="mt-1 h-5 w-5" />
            <span><b>Share my basic summary with this family.</b><span className="block text-[12.5px] text-muted">Untick to hide it. Suggestions that depend on it are hidden too.</span></span></label>
          <SubmitButton className={quiet}>Save</SubmitButton>
        </form>
        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
          <form action={leaveFamilyAction}><input type="hidden" name="family" value={id} /><SubmitButton className={quiet}>Leave this family</SubmitButton></form>
          {owner && <form action={deleteFamilyAction}><input type="hidden" name="family" value={id} /><SubmitButton className="min-h-[40px] rounded-full border border-act-text/40 px-4 text-[13px] font-semibold text-act-text hover:bg-act-bg">Delete family</SubmitButton></form>}
        </div>
        <p className="mt-2 text-[12.5px] text-subtle">Leaving takes you out straight away and removes your summary from everyone&apos;s screen. Your own account and results stay with you.{owner && " You created this family, so remove the others or delete it to leave."}</p>
      </section>
    </div>
  );
}
