"use client";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Button } from "@/components/buttons";
import { Breather, Card, Choices, Hint, PATTERNS, Progress, SavedHere, SoundToggle, StepTitle } from "@/components/tools/ui";
import { say, startBed, stopBed } from "@/lib/tools/sound";
import { today, uid, useToolState } from "@/lib/tools/store";

type Kit = "breathe" | "ground" | "unclench" | "worry";
const KITS: { id: Kit; name: string; sub: string; icon: IconName; time: string }[] = [
  { id: "breathe", name: "Breathe", sub: "Slow your body down", icon: "wind", time: "1–3 min" },
  { id: "ground", name: "5-4-3-2-1", sub: "Come back to the room", icon: "eye", time: "2 min" },
  { id: "unclench", name: "Unclench", sub: "Let go of tight muscles", icon: "user", time: "3 min" },
  { id: "worry", name: "Worry time", sub: "Park your worries for later", icon: "clock", time: "5 min" },
];

export function CalmKit() {
  const [kit, setKit] = useState<Kit | null>(null);
  if (!kit) return (
    <div className="flex flex-col gap-4">
      <p className="text-[15px] font-semibold">What do you need right now?</p>
      <div className="grid grid-cols-2 gap-3">
        {KITS.map((k) => (
          <button key={k.id} type="button" onClick={() => setKit(k.id)}
            className="flex min-h-[150px] flex-col justify-between rounded-[var(--radius-xl)] border border-line bg-surface p-4 text-left transition hover:border-line-strong hover:shadow-[var(--shadow-md)] active:scale-[.98]">
            <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-primary-soft text-primary"><Icon name={k.icon} size={22} strokeWidth={2} /></span>
            <span><span className="block text-[16.5px] leading-tight font-bold">{k.name}</span><span className="mt-0.5 block text-[13px] leading-snug text-muted">{k.sub}</span><span className="mt-2 block text-[12px] font-semibold text-subtle">{k.time}</span></span>
          </button>
        ))}
      </div>
      <Hint icon="wind" title="Not sure? Start with Breathe.">Two minutes of slow breathing is the quickest way to calm your body.</Hint>
    </div>
  );
  return (
    <div>
      <button type="button" onClick={() => setKit(null)} className="mb-4 inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-primary"><Icon name="arrowLeft" size={16} strokeWidth={2.4} />All calm tools</button>
      {kit === "breathe" && <Breathe />}
      {kit === "ground" && <Ground />}
      {kit === "unclench" && <Unclench />}
      {kit === "worry" && <Worry />}
    </div>
  );
}

function Breathe() {
  const [pattern, setPattern] = useState<"slow" | "sigh" | "box">("sigh");
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <div>
      <StepTitle title="Breathe with the circle" sub="Breathe in as it grows. Breathe out as it shrinks." />
      {!running && <div className="mb-5"><Choices label="Breathing" value={pattern} onChange={(p) => { setPattern(p); setDone(false); }} options={(["sigh", "slow", "box"] as const).map((p) => ({ value: p, label: PATTERNS[p].name, sub: PATTERNS[p].sub }))} /></div>}
      <div className="rounded-[var(--radius-xl)] bg-[#161B22] px-4 py-8">
        <Breather pattern={pattern} totalSeconds={120} running={running} dark color="#5B7FBF" onDone={() => { setRunning(false); setDone(true); }} />
      </div>
      {done && <p className="mt-4 rounded-[var(--radius-lg)] bg-good-bg p-4 text-[14px] font-semibold text-good-text">Well done. Notice how your shoulders and jaw feel now.</p>}
      <Button className="mt-5 w-full" variant={running ? "secondary" : "primary"} icon={running ? "pause" : "play"} onClick={() => { setRunning((r) => !r); setDone(false); }}>{running ? "Stop" : done ? "Again" : "Start, 2 minutes"}</Button>
    </div>
  );
}

const SENSES: { n: number; what: string; hint: string; icon: IconName }[] = [
  { n: 5, what: "things you can see", hint: "A cup, a window, the colour of a wall…", icon: "eye" },
  { n: 4, what: "things you can feel", hint: "Your feet on the floor, your clothes, the chair…", icon: "user" },
  { n: 3, what: "things you can hear", hint: "A fan, a car outside, your own breath…", icon: "mic" },
  { n: 2, what: "things you can smell", hint: "Food, soap, the air. Or two smells you like.", icon: "leaf" },
  { n: 1, what: "thing you can taste", hint: "Or one kind thing you can say to yourself.", icon: "heart" },
];

function Ground() {
  const [i, setI] = useState(0);
  const [ticks, setTicks] = useState(0);
  const s = SENSES[i];
  // The calm voice reads each step, over quiet music.
  useEffect(() => { void startBed(0.45); return () => stopBed(); }, []);
  useEffect(() => { void say(i < SENSES.length ? `ground-${SENSES[i].n}` : "ground-end"); if (i >= SENSES.length) stopBed(5); }, [i]);
  if (i >= SENSES.length) return (
    <Card className="!bg-good-bg text-center">
      <Icon name="check" size={32} strokeWidth={2.6} className="mx-auto text-good-text" />
      <h2 className="mt-2 text-[22.5px] font-bold">You&rsquo;re here, now.</h2>
      <p className="mt-1 text-[14px] text-muted">Take one slow breath before you carry on.</p>
      <Button variant="secondary" className="mt-5 w-full" icon="refresh" onClick={() => { setI(0); setTicks(0); }}>Do it again</Button>
    </Card>
  );
  return (
    <div>
      <Progress value={i / SENSES.length} label={`${i + 1} of 5`} />
      <div className="mt-6 text-center">
        <p className="font-display text-[86.5px] leading-none font-bold text-primary">{s.n}</p>
        <h2 className="mt-2 text-[24.5px] font-bold">{s.what}</h2>
        <p className="mt-2 text-[14px] text-muted">{s.hint}</p>
      </div>
      <p className="mt-6 text-center text-[13px] font-semibold text-muted">Tap a dot as you name each one, in your head or out loud.</p>
      <div className="mt-3 flex justify-center"><SoundToggle /></div>
      <div className="mt-3 flex justify-center gap-3">
        {Array.from({ length: s.n }, (_, k) => (
          <button key={k} type="button" aria-label={`Found ${k + 1}`} onClick={() => setTicks(Math.max(ticks, k + 1))}
            className={`flex h-12 w-12 items-center justify-center rounded-full border-2 transition active:scale-90 ${k < ticks ? "border-primary bg-primary text-white" : "border-line-strong bg-surface"}`}>
            {k < ticks && <Icon name="check" size={20} strokeWidth={3} />}
          </button>
        ))}
      </div>
      <Button className="mt-8 w-full" disabled={ticks < s.n} iconRight="arrowRight" onClick={() => { setI(i + 1); setTicks(0); }}>{i === 4 ? "Finish" : "Next"}</Button>
    </div>
  );
}

const BODY = [
  ["Your forehead", "Raise your eyebrows high. Hold… and let them drop."],
  ["Your jaw", "Clench your teeth gently. Hold… now let your mouth hang a little open."],
  ["Your shoulders", "Lift them up to your ears. Hold… and drop them down."],
  ["Your hands", "Make tight fists. Hold… and open your fingers wide, then relax."],
  ["Your belly", "Pull your tummy in tight. Hold… and let it go soft."],
  ["Your legs and feet", "Press your feet into the floor. Hold… and let them rest."],
] as const;

function Unclench() {
  const [i, setI] = useState(-1);
  const [phase, setPhase] = useState<"tense" | "relax">("tense");
  const [left, setLeft] = useState(5);
  useEffect(() => () => stopBed(), []);
  useEffect(() => {
    if (i < 0) return;
    if (i >= BODY.length) { void say("unclench-end"); stopBed(5); return; }
    if (left === 5 && phase === "tense" && i === 0) void startBed(0.45);
    if (left === (phase === "tense" ? 5 : 10)) {
      void say(phase === "tense" ? `tense-${i}` : "relax");
    }
    if (left > 0) { const t = setTimeout(() => setLeft((l) => l - 1), 1000); return () => clearTimeout(t); }
    try { navigator.vibrate?.(30); } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- timed sequence
    if (phase === "tense") { setPhase("relax"); setLeft(10); } else { setI(i + 1); setPhase("tense"); setLeft(5); }
  }, [i, left, phase]);
  if (i < 0) return (
    <div>
      <StepTitle title="Unclench" sub="Stress hides in your muscles. Tighten each part for 5 seconds, then let go for 10. It takes 90 seconds." />
      <Button className="w-full" icon="play" onClick={() => setI(0)}>Start</Button>
      <div className="mt-3 flex justify-center"><SoundToggle /></div>
    </div>
  );
  if (i >= BODY.length) return (
    <Card className="!bg-good-bg text-center">
      <h2 className="text-[22.5px] font-bold">Notice the difference.</h2>
      <p className="mt-1 text-[14px] text-muted">Your body knows how to relax. Come back any time.</p>
      <Button variant="secondary" className="mt-5 w-full" icon="refresh" onClick={() => { setI(0); setPhase("tense"); setLeft(5); }}>Again</Button>
    </Card>
  );
  const [part, how] = BODY[i];
  return (
    <div>
      <Progress value={i / BODY.length} label={`${i + 1} of ${BODY.length}`} />
      <div className={`mt-6 rounded-[var(--radius-xl)] p-6 text-center transition-colors duration-700 ${phase === "tense" ? "bg-coral-soft" : "bg-primary-soft"}`}>
        <p className={`text-[13px] font-bold tracking-[0.08em] uppercase ${phase === "tense" ? "text-act-text" : "text-good-text"}`}>{phase === "tense" ? "Tighten" : "Let go"}</p>
        <h2 className="mt-2 text-[26.5px] font-bold">{part}</h2>
        <p className="mt-2 text-[15px] leading-6 text-muted">{phase === "tense" ? how.split("…")[0] + "…" : how.split("…").slice(1).join("…").trim() || "Let it go."}</p>
        <p className="tabular mt-5 font-display text-[54.5px] leading-none font-bold" aria-live="polite">{left}</p>
      </div>
    </div>
  );
}

interface WorryData { items: { id: string; text: string; day: string; done: boolean }[]; time: string }

function Worry() {
  const [d, setD, ready, reset] = useToolState<WorryData>("calm-kit-worry", { items: [], time: "18:00" });
  const [text, setText] = useState("");
  const open = d.items.filter((w) => !w.done);
  const add = () => { if (!text.trim()) return; setD({ ...d, items: [...d.items, { id: uid(), text: text.trim(), day: today(), done: false }] }); setText(""); };
  return (
    <div>
      <StepTitle title="Worry time" sub="When a worry pops up, write it down and park it here. Then worry about it only at your set time, for 15 minutes. It trains your mind to let go." />
      <Card>
        <label htmlFor="worry" className="text-[14px] font-semibold">What&rsquo;s on your mind?</label>
        <textarea id="worry" value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="e.g. School fees for next term"
          className="mt-2 w-full rounded-[var(--radius-md)] border border-line-strong bg-surface p-3 text-[15px] focus:border-primary focus:outline-none" />
        <Button className="mt-3 w-full" icon="plus" disabled={!text.trim()} onClick={add}>Park it for later</Button>
      </Card>
      <div className="mt-4 flex items-center justify-between gap-3 rounded-[var(--radius-lg)] bg-surface-2 p-4">
        <label htmlFor="wt" className="text-[14px] font-semibold">My worry time each day</label>
        <input id="wt" type="time" value={d.time} onChange={(e) => setD({ ...d, time: e.target.value })} className="h-11 rounded-[var(--radius-sm)] border border-line-strong bg-surface px-2 text-[15px] font-semibold" />
      </div>
      {ready && open.length > 0 && (
        <div className="mt-5">
          <h3 className="text-[15.5px] font-bold">Parked ({open.length})</h3>
          <p className="mt-1 text-[13px] text-muted">At {d.time}, go through them. For each one: can I do something about it? If yes, plan one step. If not, let it go.</p>
          <ul className="mt-3 flex flex-col gap-2">
            {open.map((w) => (
              <li key={w.id} className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-3">
                <p className="min-w-0 flex-1 text-[14px]">{w.text}</p>
                <button type="button" onClick={() => setD({ ...d, items: d.items.map((x) => x.id === w.id ? { ...x, done: true } : x) })} className="min-h-[44px] shrink-0 rounded-full bg-primary-soft px-4 text-[13px] font-semibold text-primary">Let it go</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {ready && d.items.some((w) => w.done) && <p className="mt-4 text-center text-[13px] text-good-text"><Icon name="check" size={14} strokeWidth={3} className="inline" /> {d.items.filter((w) => w.done).length} worries let go so far</p>}
      <SavedHere onClear={reset} />
    </div>
  );
}
