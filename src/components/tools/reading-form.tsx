"use client";
/** Blood pressure or blood sugar entry, shared by Family Watch and its "add readings" link. */
import { useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/buttons";
import { Choices, Stepper } from "@/components/tools/ui";
import { PhotoButton } from "@/components/tools/photo-button";
import { sugarToMgdl, type SugarWhen } from "@/lib/tools/watch";
import type { BpReadingT } from "@/lib/tools/read-photo";

export type ReadingInput = { kind: "bp"; sys: number; dia: number; pulse?: number } | { kind: "sugar"; sugar: number; sugar_when: SugarWhen };

export function ReadingForm({ tracks, onSubmit, busy }: { tracks: string[]; onSubmit: (r: ReadingInput) => void | Promise<void>; busy?: boolean }) {
  const [kind, setKind] = useState<"bp" | "sugar">(tracks.includes("bp") ? "bp" : "sugar");
  const [sys, setSys] = useState<number | null>(null);
  const [dia, setDia] = useState<number | null>(null);
  const [pulse, setPulse] = useState<number | null>(null);
  const [sugar, setSugar] = useState<number | null>(null);
  const [unit, setUnit] = useState<"mg/dL" | "mmol/L">("mg/dL");
  const [when, setWhen] = useState<SugarWhen | null>(null);
  const ok = kind === "bp" ? !!sys && !!dia && sys > dia : !!sugar && !!when;
  const submit = async () => {
    if (kind === "bp") await onSubmit({ kind, sys: sys!, dia: dia!, pulse: pulse ?? undefined });
    else await onSubmit({ kind, sugar: sugarToMgdl(sugar!, unit), sugar_when: when! });
    setSys(null); setDia(null); setPulse(null); setSugar(null); setWhen(null);
  };
  return (
    <div>
      {tracks.length > 1 && (
        <div className="mb-4 flex rounded-full bg-surface-2 p-1" role="tablist">
          {(["bp", "sugar"] as const).map((k) => <button key={k} role="tab" type="button" aria-selected={kind === k} onClick={() => setKind(k)} className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full text-[15px] font-semibold ${kind === k ? "bg-surface shadow-[var(--shadow-sm)]" : "text-muted"}`}><Icon name={k === "bp" ? "gauge" : "drop"} size={16} strokeWidth={2} />{k === "bp" ? "Blood pressure" : "Blood sugar"}</button>)}
        </div>
      )}
      {kind === "bp" ? (
        <>
          <PhotoButton<BpReadingT> kind="bp" label="Snap the monitor screen" className="mb-4" onResult={(r) => { if (r.systolic) setSys(r.systolic); if (r.diastolic) setDia(r.diastolic); if (r.pulse) setPulse(r.pulse); }} />
          <div className="grid grid-cols-2 gap-3">
            <Stepper id="w-sys" label="Top (SYS)" value={sys} onChange={setSys} min={70} max={250} unit="mmHg" />
            <Stepper id="w-dia" label="Bottom (DIA)" value={dia} onChange={setDia} min={40} max={150} unit="mmHg" />
          </div>
          <div className="mt-3"><Stepper id="w-pulse" label="Pulse (optional)" value={pulse} onChange={setPulse} min={30} max={200} unit="bpm" /></div>
        </>
      ) : (
        <>
          <div className="flex items-end gap-2">
            <div className="flex-1"><Stepper id="w-sugar" label="Blood sugar" value={sugar} onChange={setSugar} min={unit === "mg/dL" ? 20 : 1} max={unit === "mg/dL" ? 600 : 33} step={unit === "mg/dL" ? 1 : 0.1} /></div>
            <select aria-label="Unit" value={unit} onChange={(e) => { setUnit(e.target.value as "mg/dL"); setSugar(null); }} className="h-[56px] rounded-[var(--radius-md)] border border-line-strong bg-surface px-2 text-[15px] font-semibold"><option>mg/dL</option><option>mmol/L</option></select>
          </div>
          <p className="mt-4 mb-2 text-sm font-semibold">When was it taken?</p>
          <Choices label="When" cols={2} value={when} onChange={setWhen} options={[{ value: "fasting", label: "Before eating", sub: "Morning, no food" }, { value: "random", label: "Any other time" }]} />
        </>
      )}
      <Button className="mt-4 w-full" icon="check" disabled={!ok} loading={busy} onClick={submit}>Save reading</Button>
    </div>
  );
}
