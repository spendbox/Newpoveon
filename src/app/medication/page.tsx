import type { Metadata } from "next";
import { MED_GROUPS, NAFDAC_CHECK_URL } from "@/config/catalog";
import { Icon } from "@/components/icons";
import { ButtonLink } from "@/components/ui";
import { NafdacDemo } from "@/components/nafdac-demo";
import { WhatsAppCatalog } from "@/components/whatsapp-catalog";
import { EYEBROW, H2 } from "@/components/page-hero";
import { currentMemberCode } from "@/lib/bioage/server";
import { consultsOn, HELP } from "@/lib/help";

export const metadata: Metadata = { title: "Medication delivery" };

export const dynamic = "force-dynamic";

export default async function MedicationPage() {
  const memberCode = await currentMemberCode();
  return (
    <WhatsAppCatalog
      memberCode={memberCode}
      eyebrow="Medication delivery"
      title="Any medicine, delivered. Even the hard-to-find ones."
      intro="From your regular blood pressure tablets to rare and imported medicines, our pharmacy partners can source it and deliver it to your door. Just ask on WhatsApp."
      icon="box"
      photo={{ src: "/photos/phone-woman.jpg", alt: "A woman smiling at her phone on a sofa" }}
      kind="medicine"
      groups={MED_GROUPS}
      heroExtra={
        <a href="#verify" className="inline-flex min-h-[44px] items-center justify-center gap-1.5 self-center rounded-full border border-line-strong bg-surface px-4 text-[14px] font-semibold text-ink hover:bg-surface-2 md:self-auto">
          <Icon name="shield" size={18} strokeWidth={2} /> Verify a drug
        </a>
      }
      steps={["Send us the medicine name or a photo of your prescription", "We find it and confirm the price", "We deliver it to your door"]}
    >
      <section id="verify" className="mt-16 scroll-mt-6 md:mt-24" aria-labelledby="verify-title">
        <p className={`${EYEBROW} text-primary`}>Stay safe</p>
        <h2 id="verify-title" className={`mt-4 ${H2}`}>Is your medicine real?</h2>
        <p className="mt-4 max-w-2xl text-[15px] text-muted">Every genuine medicine sold in Nigeria has a NAFDAC number on the pack. Check it on NAFDAC&apos;s website in under a minute. Here&apos;s how:</p>
        <div className="mt-5"><NafdacDemo /></div>
        <a href={NAFDAC_CHECK_URL} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-6 text-[15.5px] font-semibold text-white shadow-[var(--shadow-sm)] hover:bg-primary-hover md:w-auto">
          Open the NAFDAC website <Icon name="arrowRight" size={18} strokeWidth={2} />
        </a>
        <p className="mt-2 text-[12.5px] text-subtle">Opens registration.nafdac.gov.ng in a new tab. The demo above is our own drawing of the steps.</p>
      </section>

      <div className="mt-12 rounded-[24px] bg-[#1D2A4D] p-6 text-white md:p-10">
        <h2 className="font-display text-[24.5px] font-bold text-white md:text-[30.5px]">Prescription medicines</h2>
        <p className="mt-2 max-w-2xl text-[15px] text-white/75">We only supply prescription medicines with a valid prescription. {consultsOn ? <>No prescription? One of our doctors can see you and prescribe if it&apos;s right for you.</> : <>No prescription? Chat with our team and we&apos;ll point you to a doctor who can see you.</>}</p>
        <ButtonLink href="/doctor" variant="secondary" className="mt-6 border-transparent!">{consultsOn ? "See a doctor" : HELP.label}</ButtonLink>
      </div>
    </WhatsAppCatalog>
  );
}
