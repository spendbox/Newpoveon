import { site } from "@/config/site";
import { Icon } from "@/components/icons";
import { PageHero, WRAP } from "@/components/page-hero";
import { WhatsAppButton } from "@/components/whatsapp-catalog";
import { withMemberId } from "@/lib/bioage/member";

/** What brought them here, so the first WhatsApp message already says it. */
const OPENERS: Record<string, string> = {
  support: "Hello, I'd like to talk to someone about how I've been feeling.",
  "results-review": "Hello, I have a question about my health check results.",
  "see-doctor": "Hello, Dr. Pove said I should see a doctor soon. Can you help me see one?",
  physician: "Hello, I'd like to speak with a licensed physician about my call with Dr. Pove.",
  tests: "Hello, Dr. Pove suggested some tests. Can you collect my sample?",
  pharmacist: "Hello, Dr. Pove sent me a medicine plan. Can a pharmacist check it with me?",
};

/**
 * While doctor consults are paused: one clear way to get help. Our team answers on WhatsApp, helps arrange
 * tests and medicines, and points people to the right doctor or clinic when they need one.
 */
export function TeamChat({ topic, memberCode }: { topic: string | null; memberCode: string | null }) {
  const opener = (topic && OPENERS[topic]) || (topic ? "Hello, I have a question about my health." : "Hello, I have a question.");
  const message = withMemberId(opener, memberCode);
  return (
    <main className="w-full pb-16">
      <PageHero eyebrow="Get help" title={<>Chat with <span className="text-subtle">our team.</span></>}
        intro="A question about your results, a symptom, a test or a medicine? Send us a message. A member of our team will reply, help you arrange tests or medicines, and point you to the right doctor or clinic when you need one."
        photo={{ src: "/photos/phone-woman.jpg", alt: "A woman smiling at her phone on a sofa" }}>
        <WhatsAppButton message={message} className="w-full md:w-auto">Chat on WhatsApp</WhatsAppButton>
        {memberCode && <p className="mt-3 text-[14px] text-muted">Your message includes your Poveon ID, <b className="font-mono text-ink">{memberCode}</b>, so we can see your results.</p>}
        <p className="mt-4 text-[15px] text-muted">Or call us on <a href={`tel:${site.legal.phoneIntl}`} className="font-semibold text-ink underline">{site.legal.phone}</a>.</p>
      </PageHero>
      <div className={`${WRAP} mt-10 md:mt-14`}>
        <p className="flex max-w-3xl gap-3 rounded-[24px] bg-[#D9452B] p-5 text-[16px] text-white md:p-6">
          <Icon name="alert" size={22} strokeWidth={2.2} className="mt-0.5 shrink-0" />
          <span>Chest pain, trouble breathing, signs of a stroke, heavy bleeding or thoughts of harming yourself? <b>Call 112 or go to the nearest hospital now.</b></span>
        </p>
      </div>
    </main>
  );
}
