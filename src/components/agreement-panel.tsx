"use client";
import { motion, useReducedMotion } from "framer-motion";
import { DOCTOR_AGREEMENT } from "@/lib/doctors/util";
import { SCENES } from "./doctor-scenes";

/** The plain-words agreement, each part with its own little animated picture. */
export function AgreementPanel() {
  const calm = useReducedMotion();
  return (
    <div className="flex flex-col gap-4">
      {DOCTOR_AGREEMENT.map((p, i) => {
        const Scene = SCENES[i] ?? SCENES[0];
        return (
          <motion.section key={p.title} initial={calm ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ type: "spring", stiffness: 120, damping: 18 }}
            className="overflow-hidden rounded-[var(--radius-xl)] border border-line bg-surface">
            <div className="bg-[linear-gradient(160deg,#eef3fb,#e6f4ee)] px-4 pt-3"><Scene /></div>
            <div className="p-5">
              <p className="text-[12.5px] font-bold tracking-wide text-brand uppercase">{i + 1} of {DOCTOR_AGREEMENT.length}</p>
              <h3 className="text-[19px] font-bold">{p.title}</h3>
              <ul className="mt-2 list-disc pl-5 text-[15px] text-muted">{p.points.map((x) => <li key={x} className="mt-1">{x}</li>)}</ul>
            </div>
          </motion.section>
        );
      })}
    </div>
  );
}
