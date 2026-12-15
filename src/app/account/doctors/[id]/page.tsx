export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { SubmitButton } from "@/components/buttons";
import { confirmDoctorPayment, isDoctorReference } from "@/lib/doctors/card";
import { markRead, messagesOf, patientLink } from "@/lib/doctors/server";
import { KIND_LABEL } from "@/lib/doctors/util";
import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";
import { getUser } from "../../data";
import { PageHead } from "../../panels";
import { leaveAction, payAction, sendAction, shareAction } from "../actions";

export const metadata: Metadata = { title: "My doctor", robots: { index: false } };
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const quiet = "min-h-[40px] rounded-full border border-line-strong px-4 text-[14px] font-semibold hover:bg-ground";

export default async function DoctorPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!supabaseConfigured()) redirect("/account");
  const { id } = await params;
  const sp = await searchParams;
  const user = await getUser();
  const link = await patientLink(user.id, id);
  if (!link) notFound();
  await markRead(link.id, false);
  let paidNow = false;
  if (typeof sp.paid === "string" && isDoctorReference(sp.paid)) paidNow = (await confirmDoctorPayment(sp.paid, "verify").catch(() => "pending")) === "paid";
  const [msgs, { count: checks }] = await Promise.all([
    messagesOf(link.id),
    supabaseAdmin().from("screenings").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("paid", true),
  ]);
  const asked = msgs.some((m) => m.kind === "request");
  const d = link.doctor;
  return (
    <div className="max-w-3xl">
      <Link href="/account" className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> Home</Link>
      <PageHead eyebrow="My doctor" title={`Dr ${d.name}`} sub={[d.specialty, d.clinic, d.licence_no ? `Licence ${d.licence_no}` : null, d.consult_fee ? `Consultation fee ₦${d.consult_fee.toLocaleString("en-NG")}` : null].filter(Boolean).join(" · ") || undefined} />

      {sp.urgent === "1" && <p role="alert" className="mb-4 rounded-[var(--radius-md)] bg-act-bg px-4 py-3 font-semibold text-act-text">Your message was sent and marked urgent. But please don&apos;t wait for a reply: if you are very unwell, call 112 or go to the nearest hospital now.</p>}
      {paidNow && <p role="status" className="mb-4 rounded-[var(--radius-md)] bg-good-bg px-4 py-3 font-semibold text-good-text">Payment received. Dr {d.name} has your request and will reply here.</p>}
      {typeof sp.err === "string" && <p role="alert" className="mb-4 rounded-[var(--radius-md)] bg-act-bg px-4 py-3 text-[14px] font-semibold text-act-text">{sp.err}</p>}

      {(asked || !checks) && (
        <Link href="/check" className="mb-4 flex items-center gap-3 rounded-[var(--radius-lg)] bg-primary-soft p-4 hover:shadow-[var(--shadow-md)]">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-primary"><Icon name="clipboard" size={20} strokeWidth={2} /></span>
          <span className="min-w-0 flex-1"><b className="block">{checks ? "Dr " + d.name + " asked for your health check" : "Do your health check"}</b><span className="text-[13.5px] text-muted">Free. Then you can choose to share it with your doctor.</span></span>
          <Icon name="arrowRight" size={16} strokeWidth={2} />
        </Link>
      )}

      <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-5" aria-labelledby="tell">
        <h2 id="tell" className="text-lg font-semibold">Tell Dr {d.name} what&apos;s wrong</h2>
        <p className="mt-1 text-[13.5px] text-muted"><b className="text-act-text">Emergency?</b> Chest pain, trouble breathing, fainting, a stroke or heavy bleeding: call 112 now. Don&apos;t wait for a reply here.</p>
        <form action={sendAction} className="mt-3 flex flex-col gap-3">
          <input type="hidden" name="link" value={link.id} />
          <textarea name="body" required maxLength={2000} placeholder="Type your complaint or question: what you feel, since when, anything that makes it better or worse." className="min-h-[120px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface p-3 text-[16px] outline-none focus:border-primary" />
          <div className="flex flex-wrap gap-2">
            <button name="kind" value="complaint" className="min-h-[50px] rounded-full bg-ink px-6 text-[16px] font-semibold text-white">Send complaint</button>
            <button name="kind" value="question" className={`${quiet} min-h-[50px] px-5 text-[16px]`}>Ask a question</button>
            <button name="kind" value="appointment" className={`${quiet} min-h-[50px] px-5 text-[16px]`}>Request an appointment</button>
          </div>
        </form>
      </section>

      {d.consult_fee ? (
        <section className="mt-5 rounded-[var(--radius-xl)] border border-line bg-surface p-5" aria-labelledby="book">
          <h2 id="book" className="text-lg font-semibold">Book a consultation · ₦{d.consult_fee.toLocaleString("en-NG")}</h2>
          <p className="mt-1 text-[13.5px] text-muted">Messaging is free. Pay only if you want a proper consultation. You pay securely with Paystack, and Dr {d.name} is told straight away.</p>
          <form action={payAction} className="mt-3 flex flex-col gap-3">
            <input type="hidden" name="link" value={link.id} />
            <textarea name="reason" required maxLength={1500} placeholder="Why do you want to see the doctor?" className="min-h-[90px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface p-3 text-[16px] outline-none focus:border-primary" />
            <SubmitButton className="flex min-h-[52px] items-center justify-center rounded-full bg-ink px-6 text-[16px] font-semibold text-white">Pay ₦{d.consult_fee.toLocaleString("en-NG")} and book</SubmitButton>
          </form>
        </section>
      ) : null}

      <section className="mt-5" aria-labelledby="msgs">
        <h2 id="msgs" className="mb-2 text-lg font-semibold">Conversation</h2>
        {!msgs.length ? <p className="rounded-[var(--radius-lg)] bg-surface p-4 text-[15px] text-muted">Nothing yet.</p> : (
          <ul className="flex flex-col gap-2">
            {msgs.map((m) => (
              <li key={m.id} className={`max-w-[92%] rounded-[var(--radius-lg)] p-3.5 ${m.from_doctor ? "self-start bg-primary-soft" : "self-end border border-line bg-surface"}`}>
                <p className="text-[12px] font-semibold text-muted">{m.from_doctor ? `Dr ${d.name}` : "You"} · {KIND_LABEL[m.kind] ?? m.kind} · {when.format(new Date(m.created_at))}</p>
                {m.assessment && <p className="mt-1 text-[14px]"><b>What your doctor thinks may be going on:</b> {m.assessment}</p>}
                <p className="mt-1 text-[15px] whitespace-pre-wrap">{m.body}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-[12px] text-subtle">A doctor&apos;s note from a distance is guidance, not an examination. It does not replace seeing a doctor in person.</p>
      </section>

      <section className="mt-5 rounded-[var(--radius-xl)] border border-line bg-surface p-5" aria-labelledby="share">
        <h2 id="share" className="text-lg font-semibold">Your health check and Dr {d.name}</h2>
        <form action={shareAction} className="mt-3 flex items-start gap-3">
          <input type="hidden" name="link" value={link.id} />
          <label className="flex flex-1 items-start gap-3 text-[15px]"><input type="checkbox" name="share" defaultChecked={link.share_health} className="mt-1 h-5 w-5" />
            <span><b>Share my health check results with Dr {d.name}.</b><span className="block text-[13px] text-muted">Free. They see your results for heart, blood pressure, sugar, kidneys, weight, sleep, movement, mood, worry, alcohol and smoking. Never your raw answers. Untick any time.</span></span></label>
          <SubmitButton className={quiet}>Save</SubmitButton>
        </form>
        {link.share_health && <p className="mt-3 text-[13px] text-muted">{link.health_viewed_at ? `Dr ${d.name} last looked at your results on ${when.format(new Date(link.health_viewed_at))}.` : `Dr ${d.name} hasn't looked at your results yet.`}</p>}
        <div className="mt-4 border-t border-line pt-4">
          <form action={leaveAction}><input type="hidden" name="link" value={link.id} /><SubmitButton className={quiet}>Leave this doctor</SubmitButton></form>
          <p className="mt-2 text-[12.5px] text-subtle">Leaving stops all sharing straight away. Your own account and results stay with you. Dr {d.name} keeps the notes they wrote, as their own records.</p>
        </div>
      </section>
    </div>
  );
}
