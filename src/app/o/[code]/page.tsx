import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pove } from "@/app/check/pove";
import { Icon, type IconName } from "@/components/icons";
import { MinutesPicker } from "@/components/landing/minutes-picker";
import { SiteHeader } from "@/components/page-hero";
import { kindLabel } from "@/lib/network";
import { isPartnerCode, partnerByCode } from "@/lib/partners";
import { pricingFor } from "@/lib/pove-call/server";
import { currentCaller } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const code = (await params).code.toLowerCase();
  const org = isPartnerCode(code) ? await partnerByCode(code).catch(() => null) : null;
  return { title: org?.active ? `Talk to Pove with ${org.name}` : "Talk to Pove", robots: { index: false, follow: true } };
}

/**
 * An organisation's own page in the Poveon Network (poveon.com/o/<code>; its QR code opens it).
 * Pove at its price per minute, chats at the same price as a few minutes, and the payment is
 * credited to it (and split with it) when someone pays here.
 */
export default async function OrgPage({ params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toLowerCase();
  if (!isPartnerCode(code)) notFound();
  const org = await partnerByCode(code).catch(() => null);
  if (!org?.active) notFound();
  const caller = await currentCaller().catch(() => null);
  const signedIn = !!caller && !caller.is_anonymous;
  const { price, chatMinutes } = await pricingFor(caller?.id ?? null, org.code).catch(() => ({ price: 0, chatMinutes: 3 }));
  const steps: [IconName, string, string][] = [
    ["phone", "Call or chat", "Talk to Pove, or type if you prefer. He asks the right questions, like a doctor would."],
    ["clipboard", "Get your plan", "A short summary and checklist of what to do next."],
    ["stethoscope", "A doctor checks it", "A licensed doctor on the Poveon team reviews every call and chat."],
  ];

  return (
    <main className="min-h-dvh bg-[#FFF8EF]">
      <SiteHeader light />
      <div className="mx-auto grid max-w-5xl gap-6 px-4 pb-16 md:grid-cols-[1.1fr_1fr] md:items-start md:gap-10 md:px-6 md:pt-4">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-surface py-1.5 pr-3.5 pl-1.5 text-[12.5px] font-bold ring-1 ring-line">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EAF4EF] text-[#136F58]"><Icon name="check" size={13} strokeWidth={3} /></span>
            {kindLabel(org.kind ?? "pharmacy")} in the Poveon Network
          </p>
          <h1 className="mt-3 font-display text-[34px] leading-[1.02] font-bold tracking-[-0.03em] text-balance md:text-[52px]">Talk to Pove with <span className="text-[#136F58]">{org.name}</span></h1>
          {org.area && <p className="mt-2 flex items-center gap-1.5 text-[14px] font-semibold text-muted"><Icon name="location" size={15} strokeWidth={2.2} />{org.area}</p>}
          {org.about && <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">{org.about}</p>}

          <div className="mt-5 flex items-center gap-3 rounded-[22px] bg-surface p-4 ring-1 ring-line">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF]"><Pove size={44} happy /></span>
            <div className="min-w-0 flex-1 leading-snug">
              <b className="block text-[15px]">Pove, your AI health assistant</b>
              <span className="text-[13px] text-muted">Offered by {org.name} · powered by Poveon</span>
            </div>
          </div>
          {price > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-[20px] bg-surface p-4 ring-1 ring-line"><span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-muted"><Icon name="phone" size={14} strokeWidth={2.4} />Call</span><b className="mt-1 block text-[20px] tabular-nums">{naira(price)}</b><span className="text-[12.5px] text-muted">a minute, only the time you talk</span></div>
              <div className="rounded-[20px] bg-surface p-4 ring-1 ring-line"><span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-muted"><Icon name="chat" size={14} strokeWidth={2.4} />Chat</span><b className="mt-1 block text-[20px] tabular-nums">{naira(price * chatMinutes)}</b><span className="text-[12.5px] text-muted">for as long as you need ({chatMinutes} minutes)</span></div>
            </div>
          )}
          <ol className="mt-6 grid gap-3">
            {steps.map(([icon, t, d], i) => (
              <li key={t} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#136F58] text-white"><Icon name={icon} size={17} strokeWidth={2.3} /></span>
                <span className="leading-snug"><b className="block text-[14.5px]">{i + 1}. {t}</b><span className="text-[13.5px] text-muted">{d}</span></span>
              </li>
            ))}
          </ol>
        </div>

        <div className="md:sticky md:top-6">
          <MinutesPicker price={price} signedIn={signedIn} id="org" chatMinutes={chatMinutes} org={org.code} />
          <p className="mt-3 text-center text-[12.5px] text-muted">Unused minutes are saved for next time. <Link href="/terms#dr-pove" className="underline">Terms</Link></p>
          <p className="mt-4 rounded-2xl bg-act-bg px-4 py-3 text-[13px] font-semibold text-act-text">Pove is an AI health assistant, not a doctor. In an emergency, call 112 or go to the nearest hospital.</p>
        </div>
      </div>
    </main>
  );
}
