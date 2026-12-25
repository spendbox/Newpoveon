import type { ReactNode } from "react";
import { site } from "@/config/site";
import { PageHero, WRAP } from "./page-hero";

/** Shared layout for the privacy notice and terms: title, contents list, sections, company details. */
export function LegalPage({ title, intro, sections }: { title: string; intro: ReactNode; sections: { id: string; title: string; body: ReactNode }[] }) {
  const L = site.legal;
  return (
    <main className="w-full pb-16">
      <PageHero size="md" eyebrow={`Effective ${L.effective}`} title={title} intro={<><div className="[&_a]:text-white [&_a]:underline [&_strong]:text-white">{intro}</div><p className="mt-3 text-[13px] text-white/50">{L.name}, {L.rc}</p></>} />
      <div className={`${WRAP} max-w-3xl!`}>

      <nav aria-label="On this page" className="mt-10 rounded-[24px] border border-ink/10 bg-surface p-6">
        <p className="text-[12.5px] font-semibold tracking-[0.06em] text-subtle uppercase">On this page</p>
        <ol className="mt-2 grid gap-1.5 text-[14px] sm:grid-cols-2">
          {sections.map((s, i) => (
            <li key={s.id}><a href={`#${s.id}`} className="text-primary hover:underline">{i + 1}. {s.title}</a></li>
          ))}
        </ol>
      </nav>

      <article className="mt-8 flex flex-col gap-10 text-[15px] leading-relaxed text-ink/85 [&_a]:text-primary [&_a]:underline [&_li]:mt-1.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_p+p]:mt-3 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
        {sections.map((s, i) => (
          <section key={s.id} id={s.id} className="scroll-mt-6">
            <h2 className="mb-3 font-display text-[24.5px] leading-tight font-bold tracking-tight text-ink">{i + 1}. {s.title}</h2>
            {s.body}
          </section>
        ))}
      </article>

      <aside className="mt-12 rounded-[24px] bg-[#FFD166] p-6 text-[14px]">
        <p className="font-semibold text-ink">{L.name}</p>
        <p className="text-ink/80">{L.rc} · {L.address}</p>
        <p className="mt-2 text-ink/80">Email: <a href={`mailto:${L.email}`} className="text-primary underline">{L.email}</a> · Phone: <a href={`tel:${L.phoneIntl}`} className="text-primary underline">{L.phone}</a></p>
      </aside>
      </div>
    </main>
  );
}
