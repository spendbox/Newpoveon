"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/buttons";
import { Card, PlusGate, SavedHere, Stepper } from "@/components/tools/ui";
import { PhotoButton } from "@/components/tools/photo-button";
import { today, useToolState } from "@/lib/tools/store";
import type { PlateReadingT } from "@/lib/tools/read-photo";

type Group = "veg" | "protein" | "starch";
const FOODS: Record<Group, string[]> = {
  starch: ["Rice", "Jollof rice", "Eba", "Amala", "Pounded yam", "Fufu", "Semo", "Boiled yam", "Fried plantain", "Bread", "Spaghetti", "Garri (drink)"],
  protein: ["Fish", "Chicken", "Beef", "Goat meat", "Eggs", "Beans", "Moi moi", "Turkey", "Suya", "Ponmo", "Snail", "Crayfish"],
  veg: ["Efo riro", "Ugwu", "Okra", "Ewedu", "Bitter leaf", "Garden egg", "Salad", "Cabbage", "Carrots", "Vegetable soup", "Spinach", "Afang"],
};
const G: Record<Group, { name: string; color: string; target: number; tip: string }> = {
  veg: { name: "Vegetables", color: "#2FA383", target: 0.5, tip: "Half your plate" },
  protein: { name: "Protein", color: "#FF8A6B", target: 0.25, tip: "A quarter" },
  starch: { name: "Starch", color: "#FFC23D", target: 0.25, tip: "A quarter" },
};
const SIZES = [{ v: 1, l: "Small" }, { v: 2, l: "Medium" }, { v: 3, l: "Large" }];

interface Item { name: string; group: Group; size: number }
interface Data { plates: { day: string; veg: number; protein: number; starch: number }[]; cubes: number | null; people: number | null }

export function NaijaPlate() {
  const [items, setItems] = useState<Item[]>([]);
  const [group, setGroup] = useState<Group>("starch");
  const [d, setD, ready, reset] = useToolState<Data>("naija-plate", { plates: [], cubes: 4, people: 4 });
  const total = items.reduce((s, i) => s + i.size, 0) || 1;
  const share = (g: Group) => items.filter((i) => i.group === g).reduce((s, i) => s + i.size, 0) / total;
  const sh = { veg: share("veg"), protein: share("protein"), starch: share("starch") };
  const score = items.length ? Math.round(100 - (Math.abs(sh.veg - 0.5) + Math.abs(sh.protein - 0.25) + Math.abs(sh.starch - 0.25)) * 100) : 0;
  const toggle = (name: string) => setItems((xs) => xs.some((x) => x.name === name) ? xs.filter((x) => x.name !== name) : [...xs, { name, group, size: 2 }]);

  const advice = !items.length ? null
    : sh.veg < 0.35 ? { t: "Add more vegetables", s: "Add a big scoop of efo, ugwu or salad, and take a little less starch. That's the single best change for your sugar and weight." }
    : sh.starch > 0.4 ? { t: "Too much starch", s: "Make the swallow or rice smaller, about the size of your fist. Fill the space with vegetables." }
    : sh.protein < 0.15 ? { t: "Add some protein", s: "Fish, beans, eggs or chicken keep you full for longer." }
    : { t: "That's a great plate", s: "Balanced plates like this help keep blood sugar steady and weight healthy." };

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="flex items-center gap-5">
          <Plate sh={sh} empty={!items.length} />
          <div className="min-w-0 flex-1">
            {(["veg", "protein", "starch"] as Group[]).map((g) => (
              <div key={g} className="mb-2 last:mb-0">
                <div className="flex items-baseline justify-between text-[13px]"><span className="inline-flex items-center gap-1.5 font-semibold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: G[g].color }} />{G[g].name}</span><span className="tabular text-muted">{Math.round(sh[g] * 100)}%</span></div>
                <p className="text-[11px] text-subtle">Aim: {G[g].tip}</p>
              </div>
            ))}
          </div>
        </div>
        {advice && (
          <div className={`mt-4 rounded-[var(--radius-lg)] p-3.5 ${score >= 80 ? "bg-good-bg" : "bg-check-bg"}`}>
            <p className={`inline-flex items-center gap-1.5 text-[15px] font-bold ${score >= 80 ? "text-good-text" : "text-check-text"}`}><Icon name={score >= 80 ? "check" : "warning"} size={16} strokeWidth={2.6} />{advice.t}</p>
            <p className="mt-1 text-[14px] leading-6">{advice.s}</p>
          </div>
        )}
      </Card>

      <div>
        <p className="mb-2 text-[16px] font-semibold">What&rsquo;s on your plate?</p>
        <div className="mb-3 flex rounded-full bg-surface-2 p-1" role="tablist">
          {(["starch", "protein", "veg"] as Group[]).map((g) => <button key={g} role="tab" type="button" aria-selected={group === g} onClick={() => setGroup(g)} className={`min-h-[44px] flex-1 rounded-full text-[15px] font-semibold ${group === g ? "bg-surface shadow-[var(--shadow-sm)]" : "text-muted"}`}>{G[g].name}</button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          {FOODS[group].map((f) => {
            const on = items.some((i) => i.name === f);
            return <button key={f} type="button" aria-pressed={on} onClick={() => toggle(f)} className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-[15px] font-medium transition active:scale-95 ${on ? "border-transparent text-white" : "border-line-strong bg-surface"}`} style={on ? { background: G[group].color } : undefined}>{on ? <Icon name="check" size={14} strokeWidth={3} /> : <Icon name="plus" size={14} strokeWidth={2.4} className="text-muted" />}{f}</button>;
          })}
        </div>
      </div>

      {items.length > 0 && (
        <Card>
          <p className="mb-3 text-[16px] font-semibold">How much of each?</p>
          <ul className="flex flex-col gap-3">
            {items.map((it) => (
              <li key={it.name} className="flex items-center gap-3">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: G[it.group].color }} />
                <span className="min-w-0 flex-1 text-[15px] font-medium">{it.name}</span>
                <div className="flex rounded-full bg-surface-2 p-0.5">{SIZES.map((s) => <button key={s.v} type="button" aria-pressed={it.size === s.v} onClick={() => setItems(items.map((x) => x.name === it.name ? { ...x, size: s.v } : x))} className={`min-h-[36px] rounded-full px-2.5 text-[13px] font-semibold ${it.size === s.v ? "bg-ink text-white" : "text-muted"}`}>{s.l}</button>)}</div>
              </li>
            ))}
          </ul>
          <Button variant="secondary" className="mt-4 w-full" icon="check" onClick={() => { setD({ ...d, plates: [...d.plates, { day: today(), ...sh }].slice(-30) }); setItems([]); }}>Save this plate</Button>
        </Card>
      )}

      <Cubes cubes={d.cubes} people={d.people} onChange={(cubes, people) => setD({ ...d, cubes, people })} />

      {ready && (
        <PlusGate what="Plate photos and your week of plates" compact>
          <div className="flex flex-col gap-4">
            <PhotoButton<PlateReadingT> kind="plate" label="Snap your plate instead" onResult={(r) => setItems(r.foods.filter((f) => f.group === "veg" || f.group === "protein" || f.group === "starch").map((f) => ({ name: f.name.replace(/^\w/, (c) => c.toUpperCase()), group: f.group as Group, size: f.share >= 0.4 ? 3 : f.share >= 0.2 ? 2 : 1 })))} />
            <Week plates={d.plates} />
          </div>
        </PlusGate>
      )}
      <SavedHere onClear={reset} />
    </div>
  );
}

function Plate({ sh, empty }: { sh: Record<Group, number>; empty: boolean }) {
  const R = 46, C = 2 * Math.PI * R;
  let off = 0;
  return (
    <svg width="132" height="132" viewBox="0 0 120 120" className="shrink-0" role="img" aria-label="Your plate">
      <circle cx="60" cy="60" r="58" fill="#fff" stroke="#E1E9E5" strokeWidth="2" />
      <circle cx="60" cy="60" r={R} fill="none" stroke="#EFF4F2" strokeWidth="22" />
      {!empty && (["veg", "protein", "starch"] as Group[]).map((g) => {
        const len = sh[g] * C;
        const el = <circle key={g} cx="60" cy="60" r={R} fill="none" stroke={G[g].color} strokeWidth="22" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 60 60)" style={{ transition: "stroke-dasharray .5s, stroke-dashoffset .5s" }} />;
        off += len;
        return el;
      })}
      <circle cx="60" cy="60" r="33" fill="#fff" />
      <text x="60" y="65" textAnchor="middle" className="font-display" fontSize="14" fontWeight="700" fill="#10221D">{empty ? "Empty" : "Plate"}</text>
    </svg>
  );
}

function Cubes({ cubes, people, onChange }: { cubes: number | null; people: number | null; onChange: (c: number | null, p: number | null) => void }) {
  // A 4 g seasoning cube has about 2.4 g of salt; WHO advises under 5 g of salt a day.
  const salt = cubes && people ? (cubes * 2.4) / people : 0;
  const pct = Math.min(100, (salt / 5) * 100);
  return (
    <Card tone="soft">
      <h3 className="text-[18px] font-bold">Seasoning cube counter</h3>
      <p className="mt-1 text-[14px] text-muted">Cubes are mostly salt, and salt raises blood pressure.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Stepper id="cubes" label="Cubes in the pot" value={cubes} onChange={(c) => onChange(c, people)} min={0} max={20} />
        <Stepper id="people" label="People eating" value={people} onChange={(p) => onChange(cubes, p)} min={1} max={20} />
      </div>
      {salt > 0 && (
        <div className="mt-4">
          <p className="text-[15px]">Each person gets about <b>{salt.toFixed(1)} g of salt</b> from cubes alone. That&rsquo;s <b>{Math.round(pct)}%</b> of the whole day&rsquo;s limit, before the salt in the pot.</p>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full ${pct > 50 ? "bg-coral" : "bg-primary"}`} style={{ width: `${pct}%` }} /></div>
          <p className="mt-3 text-[14px] leading-6 text-muted"><b className="text-ink">Try:</b> use half the cubes and add crayfish, onions, scent leaf, ginger or garlic for taste.</p>
        </div>
      )}
    </Card>
  );
}

function Week({ plates }: { plates: Data["plates"] }) {
  const last = plates.slice(-7);
  if (!last.length) return <p className="text-center text-[14px] text-muted">Save plates to see your week here.</p>;
  const avgVeg = last.reduce((s, p) => s + p.veg, 0) / last.length;
  return (
    <Card>
      <div className="flex items-baseline justify-between"><h3 className="text-[17px] font-bold">Your last {last.length} plates</h3><p className="text-[14px] text-muted">Veg average <b className="text-ink">{Math.round(avgVeg * 100)}%</b></p></div>
      <div className="mt-3 flex gap-1.5">
        {last.map((p, i) => (
          <div key={i} className="flex h-24 flex-1 flex-col overflow-hidden rounded-[8px]" title={p.day}>
            <div style={{ flex: p.starch, background: G.starch.color }} /><div style={{ flex: p.protein, background: G.protein.color }} /><div style={{ flex: p.veg, background: G.veg.color }} />
          </div>
        ))}
      </div>
    </Card>
  );
}
