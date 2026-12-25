export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { doctorBySlug, linkWith } from "@/lib/doctors/card";
import { currentUser, supabaseConfigured } from "@/lib/supabase/server";
import { CardView } from "./card-view";

export const metadata: Metadata = { title: "Add your doctor", robots: { index: false, follow: false } };

/** A doctor's virtual business card. Scan the QR code or open the link, then add the doctor to your network. */
export default async function DoctorCardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ok = supabaseConfigured();
  const doc = ok ? await doctorBySlug(slug).catch(() => null) : null;
  if (!doc) {
    return (
      <main className="mx-auto w-full max-w-[520px] px-5 pt-5 pb-16">
        <Logo />
        <div className="mt-8 rounded-[var(--radius-xl)] bg-surface-2 p-6 text-center">
          <h1 className="text-[22.5px] font-bold">We couldn&apos;t find this doctor</h1>
          <p className="mt-2 text-[14px] text-muted">The link may be wrong, or the doctor&apos;s card is switched off.</p>
          <Link href="/" className="mt-4 inline-block text-[14px] font-semibold text-primary underline">Go to Poveon</Link>
        </div>
      </main>
    );
  }
  const user = await currentUser().catch(() => null);
  const linkId = user ? await linkWith(slug, user.id).catch(() => null) : null;
  return (
    <CardView
      slug={doc.slug ?? slug}
      doctor={{ name: doc.name, specialty: doc.specialty, clinic: doc.clinic, bio: doc.bio, licence: doc.licence_no, fee: doc.consult_fee, accepting: doc.accepting }}
      state={linkId ? "joined" : user ? "signed" : "anon"}
      linkId={linkId}
    />
  );
}
