export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { myDoctors } from "@/lib/doctors/server";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getUser } from "../data";
import { PageHead } from "../panels";

export const metadata: Metadata = { title: "My doctors", robots: { index: false } };

export default async function MyDoctorsPage() {
  if (!supabaseConfigured()) redirect("/account");
  const user = await getUser();
  const docs = await myDoctors(user.id).catch(() => []);
  if (docs.length === 1) redirect(`/account/doctors/${docs[0].id}`);
  return (
    <div className="max-w-3xl">
      <PageHead eyebrow="Care" title="My doctors" sub="Doctors who have invited you. Message them, get their advice, and choose what to share." />
      {!docs.length ? <p className="rounded-[var(--radius-lg)] bg-surface p-5 text-[14px] text-muted">No doctors yet. When a doctor invites you, they will show up here.</p> : (
        <ul className="flex flex-col gap-2">
          {docs.map((d) => (
            <li key={d.id}><Link href={`/account/doctors/${d.id}`} className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-4 hover:shadow-[var(--shadow-md)]">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-primary"><Icon name="stethoscope" size={20} strokeWidth={2} /></span>
              <span className="min-w-0 flex-1"><b className="block truncate">Dr {d.doctor.name}</b>{d.unread > 0 && <span className="text-[12.5px] font-semibold text-primary">{d.unread} new {d.unread === 1 ? "message" : "messages"}</span>}</span>
              <Icon name="arrowRight" size={16} strokeWidth={2} />
            </Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}
