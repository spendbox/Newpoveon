import { MinutesPicker } from "@/components/landing/minutes-picker";
import { Icon } from "@/components/icons";

/** The "talk to Pove about this" block on the symptom guides: what to have ready, and the shared pay form. */
export function TalkPanel({ price, signedIn, tellPove }: { price: number; signedIn: boolean; tellPove?: string[] }) {
  return (
    <section id="start" className="scroll-mt-6 rounded-[28px] bg-[#0F1A17] p-6 text-white md:p-10" aria-labelledby="talk-h">
      <div className="grid items-center gap-8 md:grid-cols-[1fr_400px]">
        <div>
          <h2 id="talk-h" className="font-display text-[30.5px] leading-[1.04] font-bold tracking-[-0.02em] text-white md:text-[42.5px]">Not sure what to do? Talk to Pove.</h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">Pove asks the right questions, tells you what to do next and how soon to be seen. A real doctor on the Poveon team reviews every call. Day or night, from your phone.</p>
          {tellPove && (
            <>
              <p className="mt-6 text-[12.5px] font-semibold tracking-[0.12em] text-white/55 uppercase">Have this ready</p>
              <ul className="mt-2 grid gap-1.5">
                {tellPove.map((x) => <li key={x} className="flex gap-2.5 text-[14px] text-white/85"><Icon name="check" size={18} strokeWidth={2.4} className="mt-0.5 shrink-0 text-[#34D399]" />{x}</li>)}
              </ul>
            </>
          )}
          <p className="mt-6 text-[12.5px] text-white/55">Pove is an AI health assistant, not a doctor. Guidance, not a diagnosis. In an emergency, call <a href="tel:112" className="underline">112</a>.</p>
        </div>
        <div><MinutesPicker price={price} signedIn={signedIn} dark id="talk" /></div>
      </div>
    </section>
  );
}
