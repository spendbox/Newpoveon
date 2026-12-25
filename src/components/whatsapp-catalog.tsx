import type { ReactNode } from "react";
import type { CatalogGroup } from "@/config/catalog";
import { whatsappLink } from "@/lib/whatsapp";
import { withMemberId } from "@/lib/bioage/member";
import { Icon, type IconName } from "./icons";
import { H2, PageHero, WRAP } from "./page-hero";
import { Reveal } from "./reveal";

const WA_GREEN = "bg-[#1FA855] hover:bg-[#178F47] text-white";

/** A big "Chat on WhatsApp" button. Falls back to a quiet note if the number isn't set yet. */
export function WhatsAppButton({ message, children, size = "lg", className = "" }: { message: string; children: ReactNode; size?: "lg" | "sm"; className?: string }) {
  const href = whatsappLink(message);
  const cls = size === "lg"
    ? "min-h-[56px] rounded-[var(--radius-md)] px-6 text-[15.5px] shadow-[var(--shadow-md)]"
    : "min-h-[44px] rounded-full px-4 text-[13px]";
  if (!href) return <p className={`text-sm opacity-70 ${className}`}>WhatsApp is being set up. Please check back soon.</p>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors ${WA_GREEN} ${cls} ${className}`}>
      <Icon name="whatsapp" size={size === "lg" ? 22 : 18} strokeWidth={2} />
      {children}
    </a>
  );
}

/** Lab tests and Medication pages: what we can arrange, then one tap to WhatsApp. No forms, no prices. */
export function WhatsAppCatalog({
  eyebrow, title, intro, groups, kind, highlight, children, steps, heroExtra, memberCode, photo,
}: {
  eyebrow: string; title: string; intro: string; icon: IconName; groups: CatalogGroup[]; kind: "lab test" | "medicine";
  highlight?: string | null; children?: ReactNode; steps: string[]; heroExtra?: ReactNode; photo?: { src: string; alt: string; position?: string };
  /** Logged-in people's messages carry their member ID, so the team can find the account. */
  memberCode?: string | null;
}) {
  const general = withMemberId(highlight ? `Hello, I'd like to ask about a ${kind}: ${highlight}.` : `Hello, I'd like to ask about a ${kind}.`, memberCode);
  const CHIPS = ["bg-[#FFD166]", "bg-[#8FD3BF]", "bg-[#D9452B]", "bg-[#1D2A4D]"];
  return (
    <main className="w-full pb-16">
      <PageHero eyebrow={eyebrow} title={title} intro={intro} photo={photo}>
        {highlight && (
          <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-sm font-medium text-ink"><Icon name="check" size={16} strokeWidth={2.4} /> {highlight}</p>
        )}
        <div className="flex flex-col gap-3 md:flex-row">
          <WhatsAppButton message={general} className="w-full md:w-auto">Request on WhatsApp</WhatsAppButton>
          {heroExtra}
        </div>
      </PageHero>

      {/* How it works, as three big numbered steps */}
      <section className={WRAP} aria-label="How it works">
        <ol className="grid gap-8 rounded-[28px] border border-white bg-sun-soft px-6 py-10 md:grid-cols-3 md:px-10 md:py-12">
          {steps.map((s, i) => (
            <Reveal as="li" key={s} delay={i * 120} className="border-t-2 border-[#161B22] pt-4">
              <span className="font-display text-[54.5px] leading-none font-bold md:text-[70.5px]">{i + 1}</span>
              <p className="mt-3 max-w-xs text-[16.5px] leading-snug font-semibold">{s}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <div className={WRAP}>
        {children}

        <h2 className={`mt-16 md:mt-24 ${H2}`}>{kind === "lab test" ? "Run any test, when it suits you." : "Get any medicine, delivered."}</h2>
        <p className="mt-4 max-w-2xl text-[15.5px] text-muted">
          {kind === "lab test"
            ? "Choose a test below, or send us a message with any test you or your doctor have in mind. We'll take your sample at home, or you can visit a lab near you."
            : "Choose below, or send us a message with the medicine's name or a photo of your prescription. We'll find it and bring it to your door."}
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((g, i) => (
            <Reveal key={g.key} delay={(i % 3) * 90} className="pv-lift flex flex-col overflow-hidden rounded-[24px] border border-ink/10 bg-surface">
              <span className={`h-2 ${CHIPS[i % CHIPS.length]}`} aria-hidden="true" />
              <div className="flex flex-1 flex-col p-6">
                <h3 className="font-display text-[22.5px] leading-tight font-bold tracking-tight">{g.title}</h3>
                <p className="mt-1 text-[14px] text-muted">{g.text}</p>
                <ul className="mt-4 grid gap-1.5 border-t border-ink/10 pt-4 text-[14px]">
                  {g.items.map((x) => <li key={x} className="flex gap-2"><Icon name="check" size={16} strokeWidth={2.4} className="mt-1 shrink-0 text-primary" />{x}</li>)}
                </ul>
                <WhatsAppButton size="sm" message={withMemberId(`Hello, I'd like to ask about a ${kind} (${g.title}).`, memberCode)} className="mt-6 self-start">Ask about this</WhatsAppButton>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </main>
  );
}
