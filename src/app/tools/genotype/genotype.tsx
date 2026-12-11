"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { Card, Hint } from "@/components/tools/ui";
import { GENOTYPES, MEANING, children, disease, type Genotype } from "@/lib/tools/genotype";
import { whatsappShareLink } from "@/lib/whatsapp";
import { site } from "@/config/site";

const colour = (g: Genotype) => (disease(g) ? "bg-act-bg text-act-text" : g === "AA" ? "bg-good-bg text-good-text" : g === "CC" ? "bg-check-bg text-check-text" : "bg-lavender-soft text-[#4B3FC2]");

function Picker({ label, value, onChange }: { label: string; value: Genotype | null; onChange: (g: Genotype) => void }) {
  return (
    <div>
      <p className="mb-2 text-[15px] font-semibold">{label}</p>
      <div className="grid grid-cols-6 gap-1.5" role="radiogroup" aria-label={label}>
        {GENOTYPES.map((g) => <button key={g} type="button" role="radio" aria-checked={value === g} onClick={() => onChange(g)} className={`min-h-[48px] rounded-[var(--radius-md)] border font-display text-[17px] font-bold transition active:scale-95 ${value === g ? "border-ink bg-ink text-white" : "border-line-strong bg-surface"}`}>{g}</button>)}
      </div>
    </div>
  );
}

export function Genotype() {
  const [a, setA] = useState<Genotype | null>(null);
  const [b, setB] = useState<Genotype | null>(null);
  const res = a && b ? children(a, b) : null;
  const sick = res ? res.odds.filter((o) => disease(o.g)).reduce((s, o) => s + o.n, 0) : 0;

  return (
    <div className="flex flex-col gap-5">
      <Picker label="Your genotype" value={a} onChange={setA} />
      <Picker label="Your partner's genotype" value={b} onChange={setB} />

      {res && a && b && (
        <>
          <Card className={sick ? "!bg-act-bg" : "!bg-good-bg"}>
            <p className={`inline-flex items-center gap-1.5 text-[14px] font-bold ${sick ? "text-act-text" : "text-good-text"}`}><Icon name={sick ? "alert" : "check"} size={16} strokeWidth={2.6} />{a} + {b}</p>
            <h2 className="mt-2 text-[24px] leading-tight font-bold">{sick ? <>In every pregnancy, a <span className="text-act-text">{sick} in 4</span> chance of a child with sickle cell disease.</> : "No child can have sickle cell disease."}</h2>
            <p className="mt-2 text-[15px] leading-6 text-muted">{sick ? "The chance is the same for every pregnancy. It doesn't change because an earlier child was healthy." : res.odds.some((o) => o.g !== "AA") ? "Some children may be carriers, like one of you. Carriers are healthy." : "All children will be AA."}</p>
          </Card>

          <Card>
            <h3 className="text-[17px] font-bold">The four possibilities</h3>
            <p className="mt-1 text-[14px] text-muted">Each child gets one gene from each parent. These four are equally likely.</p>
            <div className="mt-4 grid grid-cols-[40px_1fr_1fr] gap-1.5 text-center">
              <span />
              {[...b].map((g, i) => <span key={i} className="flex h-9 items-center justify-center rounded-[10px] bg-surface-2 font-display font-bold">{g}</span>)}
              {[...a].map((m, i) => (
                <div key={i} className="contents">
                  <span className="flex items-center justify-center rounded-[10px] bg-surface-2 font-display font-bold">{m}</span>
                  {[0, 1].map((j) => { const g = res.grid[i * 2 + j]; return <span key={j} className={`flex h-16 items-center justify-center rounded-[12px] font-display text-[22px] font-bold ${colour(g)}`}>{g}</span>; })}
                </div>
              ))}
            </div>
            <ul className="mt-5 flex flex-col gap-2.5">
              {res.odds.map((o) => (
                <li key={o.g} className="flex items-center gap-3">
                  <span className={`flex h-10 w-12 shrink-0 items-center justify-center rounded-[10px] font-display font-bold ${colour(o.g)}`}>{o.g}</span>
                  <div className="min-w-0 flex-1"><p className="text-[15px] font-semibold">{o.n * 25}% chance</p><p className="text-[13px] leading-snug text-muted">{MEANING[o.g]}</p></div>
                </li>
              ))}
            </ul>
          </Card>

          {sick > 0 && <Hint icon="stethoscope" title="You have options">Many couples in this situation still have healthy children. Talk to a doctor about testing in pregnancy (from about 10 weeks) and other options. A genetic counsellor can help you decide together.</Hint>}
          <a href={whatsappShareLink(`Genotype match: ${a} + ${b}. ${sick ? `${sick} in 4 chance of sickle cell disease in each pregnancy.` : "No child can have sickle cell disease."} Check yours: ${site.siteUrl}/tools/genotype`)} target="_blank" rel="noreferrer" className="flex min-h-[54px] items-center justify-center gap-2 rounded-[var(--radius-md)] border border-line-strong bg-surface text-[16px] font-semibold"><Icon name="whatsapp" size={20} strokeWidth={2} />Share with your partner</a>
        </>
      )}
      <Hint icon="flask" title="Not sure of your genotype?">Do the Hb electrophoresis test at a good lab, about ₦3,000 to ₦5,000. Quick &ldquo;strip&rdquo; tests can be wrong, especially for AS and AC.</Hint>
    </div>
  );
}
