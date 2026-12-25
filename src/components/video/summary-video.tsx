"use client";
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { PoveonMark } from "@/components/poveon-mark";
import { displayValue, type ResultCard, type Results } from "@/lib/scoring/results";
import { buildMemberSummary, buildSummary, type LabInput, type MemberInput, type SummaryPlan } from "@/lib/video/summary";
import { back, easeOut, prog } from "@/lib/video/timeline";
import { PlayGlyph, VideoPlayer, primeAudio } from "./player";

const C = { bg: "#161B22", ink: "#161B22", sun: "#FFD166", mint: "#8FD3BF", green: "#2FB67C", coral: "#FF7A59", white: "#FFFFFF" };
const RESULT_IDS = new Set(["wellbeing", "heart", "bp", "diabetes", "kidney", "body", "sleep", "mood", "anxiety", "alcohol", "smoking", "activity"]);
/** Health check values read best in the results page's own wording. */
const shownValue = (id: string, value: string) => (RESULT_IDS.has(id) ? displayValue({ id: id as ResultCard["id"], value }) : value);

/** A scene that rises in at its start and fades out at its end. */
function Scene({ t, at, children, style }: { t: number; at: [number, number]; children: ReactNode; style?: CSSProperties }) {
  const [a, b] = at;
  if (t < a - 0.05 || t > b + 0.05) return null;
  const i = easeOut(prog(t, a, a + 0.55)), o = prog(t, b - 0.35, b);
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-[9cqw] text-center" style={{ opacity: i * (1 - o), transform: `translateY(${(1 - i) * 4 - o * 3}cqh)`, ...style }}>
      {children}
    </div>
  );
}

const pop = (t: number, s: number, d = 0.5): CSSProperties => {
  const k = back(prog(t, s, s + d));
  return { opacity: prog(t, s, s + 0.2), transform: `translateY(${(1 - k) * 3}cqh) scale(${0.9 + 0.1 * k})` };
};

function Draw({ plan, t, name }: { plan: SummaryPlan; t: number; name?: string }) {
  const S = plan.timeline.scenes;
  const at = (k: string) => S[k];
  const eyebrow = "text-[3.4cqw] font-bold tracking-[0.14em] uppercase";
  return (
    <>
      {/* soft moving light */}
      <div className="absolute -top-[20cqh] -left-[30cqw] h-[70cqh] w-[110cqw] rounded-full opacity-40 blur-3xl" style={{ background: "radial-gradient(circle, #1E5B4C 0%, transparent 70%)", transform: `translate(${Math.sin(t / 4) * 8}cqw, ${Math.cos(t / 5) * 4}cqh)` }} />
      <div className="absolute top-[4.5cqh] left-[7cqw] flex items-center gap-[2cqw] text-white">
        <PoveonMark size={22} /><span className="font-display text-[4.4cqw] font-bold">Poveon</span>
      </div>

      <Scene t={t} at={at("intro")}>
        <div style={pop(t, at("intro")[0] + 0.1, 0.8)}><PoveonMark size={96} /></div>
        <p className={`${eyebrow} mt-[5cqh] text-[#8FD3BF]`} style={pop(t, at("intro")[0] + 0.4)}>{plan.who === "you" ? "Your results" : name ? `${name}'s results` : "Their results"}</p>
        <p className="mt-[1.5cqh] font-display text-[11cqw] leading-[1.02] font-bold text-white" style={pop(t, at("intro")[0] + 0.55)}>{plan.who === "you" ? <>Your health,<br />in one minute.</> : <>A quick look<br />at their health.</>}</p>
      </Scene>

      {plan.heart && at("heart") && (() => {
        const [a] = at("heart"), h = plan.heart;
        const n = Math.round(Math.max(18, h.value - 15) + (h.value - Math.max(18, h.value - 15)) * easeOut(prog(t, a + 0.4, a + 1.8)));
        const beat = 1 + 0.05 * Math.max(0, Math.sin(t * 7.5)) ** 8;
        const older = h.kind === "above" || (h.kind === "exact" && h.value > h.age);
        return (
          <Scene t={t} at={at("heart")}>
            <p className={`${eyebrow} text-white/65`}>Your heart age</p>
            <div className="relative mt-[3cqh] h-[52cqw] w-[58cqw]" style={{ transform: `scale(${beat})` }}>
              <svg viewBox="0 0 150 134" className="absolute inset-0 h-full w-full" aria-hidden="true"><path d="M75 128 C26 96 6 70 12 44 C18 18 50 8 75 34 C100 8 132 18 138 44 C144 70 124 96 75 128 Z" fill={C.coral} /></svg>
              <span className="absolute inset-0 flex items-center justify-center pb-[4cqw] font-display text-[21cqw] font-bold text-[#161B22] tabular-nums">{h.kind === "below" ? "<" : h.kind === "above" ? ">" : ""}{n}</span>
            </div>
            <p className="mt-[3cqh] text-[5cqw] font-semibold text-white" style={pop(t, a + 1.9)}>
              {plan.who === "you" ? "You're" : "They're"} {h.age}. {older ? <span className="text-[#FFD166]">It can come down.</span> : h.value === h.age && h.kind === "exact" ? <span className="text-[#FFD166]">Right on track.</span> : <span className="text-[#8FD3BF]">Lovely.</span>}
            </p>
          </Scene>
        );
      })()}

      {at("tally") && (() => {
        const [a] = at("tally");
        const k = easeOut(prog(t, a + 0.3, a + 1.4));
        return (
          <Scene t={t} at={at("tally")}>
            <p className={`${eyebrow} text-white/65`}>What we checked</p>
            <div className="mt-[4cqh] flex w-full flex-col gap-[2.5cqh]">
              {[{ n: plan.good, label: "looking good", c: C.green, s: a + 0.3 }, { n: plan.look, label: "to look at", c: C.sun, s: a + 0.6 }].map((r) => (
                <div key={r.label} className="flex items-center gap-[4cqw] rounded-[5cqw] bg-white/8 px-[6cqw] py-[3cqh]" style={pop(t, r.s)}>
                  <span className="font-display text-[17cqw] leading-none font-bold tabular-nums" style={{ color: r.c }}>{Math.round(r.n * k)}</span>
                  <span className="text-left text-[6cqw] leading-tight font-semibold text-white">{r.label}</span>
                </div>
              ))}
            </div>
          </Scene>
        );
      })()}

      {plan.items.map((it) => {
        const r = at(`item-${it.id}`); if (!r) return null;
        const tone = it.status === "act" ? { bg: C.coral, soft: "rgba(255,122,89,.18)", ink: "#FFB39E", label: "Act on this" }
          : it.status === "check" ? { bg: C.sun, soft: "rgba(255,209,102,.16)", ink: C.sun, label: "Worth checking" }
          : { bg: C.green, soft: "rgba(47,182,124,.18)", ink: "#8FE0B8", label: "Looking good" };
        return (
          <Scene key={it.id} t={t} at={r}>
            <span className="flex h-[24cqw] w-[24cqw] items-center justify-center rounded-full" style={{ background: tone.bg, color: C.ink, ...pop(t, r[0] + 0.1) }}>
              <Icon name={it.icon as IconName} size={48} strokeWidth={2.6} />
            </span>
            <span className="mt-[4cqh] rounded-full px-[4cqw] py-[1cqh] text-[3.6cqw] font-bold tracking-[0.08em] uppercase" style={{ background: tone.soft, color: tone.ink, ...pop(t, r[0] + 0.3) }}>
              {tone.label}
            </span>
            <p className="mt-[2cqh] text-[5cqw] font-semibold text-white/70" style={pop(t, r[0] + 0.4)}>{it.topic}</p>
            <p className="mt-[1cqh] font-display text-[10cqw] leading-[1.05] font-bold text-white" style={pop(t, r[0] + 0.5)}>{shownValue(it.id, it.value)}</p>
          </Scene>
        );
      })}

      {at("heartnote") && (
        <Scene t={t} at={at("heartnote")}>
          <p className={`${eyebrow} text-white/65`}>Your heart age</p>
          <span className="mt-[3cqh] flex h-[24cqw] w-[24cqw] items-center justify-center rounded-full bg-[#FF7A59] text-[#161B22]" style={pop(t, at("heartnote")[0] + 0.2)}><Icon name="heart" size={48} /></span>
          <p className="mt-[4cqh] font-display text-[9cqw] leading-[1.05] font-bold text-white" style={pop(t, at("heartnote")[0] + 0.4)}>{plan.heartNote === "young" ? <>Starts at 30</> : <>Ask a doctor</>}</p>
          <p className="mt-[2cqh] text-[5cqw] font-semibold text-[#8FD3BF]" style={pop(t, at("heartnote")[0] + 0.6)}>{plan.heartNote === "young" ? "Your other results still count." : "The chart only goes up to 80."}</p>
        </Scene>
      )}

      {plan.lab && at("lab") && (() => {
        const [a] = at("lab"), l = plan.lab;
        const n = Math.round(Math.max(18, l.bio - 12) + (l.bio - Math.max(18, l.bio - 12)) * easeOut(prog(t, a + 0.4, a + 1.6)));
        const d = l.bio - l.age;
        return (
          <Scene t={t} at={at("lab")}>
            <p className={`${eyebrow} text-white/65`}>Your blood test</p>
            <span className="mt-[3cqh] flex h-[46cqw] w-[46cqw] items-center justify-center rounded-full bg-[#8FD3BF] font-display text-[19cqw] font-bold text-[#161B22] tabular-nums">{n}</span>
            <p className="mt-[3cqh] text-[5cqw] font-semibold text-white" style={pop(t, a + 1.7)}>Biological age · real age {l.age}</p>
            <p className="mt-[1cqh] text-[5cqw] font-semibold" style={{ color: d > 0 ? C.sun : C.mint, ...pop(t, a + 1.9) }}>{d === 0 ? "About the same" : `${Math.abs(d)} year${Math.abs(d) === 1 ? "" : "s"} ${d < 0 ? "younger" : "older"}`}</p>
          </Scene>
        );
      })()}

      {plan.genotype && at("genotype") && (
        <Scene t={t} at={at("genotype")}>
          <p className={`${eyebrow} text-white/65`}>Genotype</p>
          <p className="mt-[2cqh] font-display text-[26cqw] leading-none font-bold text-[#FFD166]" style={pop(t, at("genotype")[0] + 0.2)}>{plan.genotype}</p>
          <p className="mt-[3cqh] text-[5cqw] leading-snug font-semibold text-white" style={pop(t, at("genotype")[0] + 0.5)}>Regular care at a sickle cell clinic helps prevent crises.</p>
        </Scene>
      )}

      {at("support") && (
        <Scene t={t} at={at("support")}>
          <span className="flex h-[24cqw] w-[24cqw] items-center justify-center rounded-full bg-[#8FD3BF] text-[#161B22]"><Icon name="heart" size={48} /></span>
          <p className="mt-[4cqh] font-display text-[9cqw] leading-[1.05] font-bold text-white">You don&apos;t have to<br />carry it alone.</p>
          <p className="mt-[2cqh] text-[5cqw] font-semibold text-[#8FD3BF]">Support is on this page.</p>
        </Scene>
      )}

      {plan.dueCount !== null && at("due") && (() => {
        const [a] = at("due");
        return (
          <Scene t={t} at={at("due")}>
            <p className={`${eyebrow} text-white/65`}>Check-ups due</p>
            <p className="mt-[1.5cqh] font-display text-[22cqw] leading-none font-bold text-[#FFD166] tabular-nums" style={pop(t, a + 0.2)}>{plan.dueCount}</p>
            <ul className="mt-[3cqh] flex w-full flex-col gap-[1.4cqh]">
              {plan.due.map((d, i) => (
                <li key={d.title} className="flex items-center gap-[3cqw] rounded-[4cqw] bg-white/8 px-[4cqw] py-[1.8cqh] text-left" style={pop(t, a + 0.6 + i * 0.25)}>
                  <span className="h-[5cqw] w-[5cqw] shrink-0 rounded-full border-2" style={{ borderColor: d.urgent ? C.coral : "rgba(255,255,255,.5)" }} />
                  <span className="text-[4.6cqw] leading-tight font-semibold text-white">{d.title}</span>
                </li>
              ))}
            </ul>
          </Scene>
        );
      })()}

      {at("plan") && (() => {
        const [a] = at("plan");
        const cards = [{ l: "New habit", c: C.sun, r: -8 }, { l: "Food swap", c: C.mint, r: 2 }, { l: "Quick win", c: C.coral, r: 10 }];
        return (
          <Scene t={t} at={at("plan")}>
            <p className={`${eyebrow} text-white/65`}>{plan.who === "you" ? "Your plan" : "Their plan"}</p>
            <div className="relative mt-[4cqh] h-[40cqw] w-[80cqw]">
              {cards.map((c, i) => {
                const k = back(prog(t, a + 0.3 + i * 0.2, a + 0.9 + i * 0.2));
                return (
                  <div key={c.l} className="absolute top-0 left-1/2 flex h-[40cqw] w-[30cqw] flex-col justify-between rounded-[4cqw] p-[3cqw] text-left text-[#161B22] shadow-[0_10px_30px_rgba(0,0,0,.3)]"
                    style={{ background: c.c, opacity: prog(t, a + 0.3 + i * 0.2, a + 0.5 + i * 0.2), transform: `translateX(${-50 + (i - 1) * 85 * k}%) rotate(${c.r * k}deg) translateY(${(1 - k) * 20}cqw)` }}>
                    <span className="text-[3cqw] font-bold tracking-[0.06em] uppercase">{c.l}</span>
                    <span className="h-[1.6cqw] w-[60%] rounded-full bg-[#161B22]/25" />
                  </div>
                );
              })}
            </div>
            <p className="mt-[5cqh] font-display text-[8.5cqw] leading-[1.05] font-bold text-white" style={pop(t, a + 1.2)}>Small, real steps.</p>
            <p className="mt-[1.2cqh] text-[4.8cqw] font-semibold text-[#8FD3BF]" style={pop(t, a + 1.4)}>{plan.who === "you" ? "Built around what you keep." : "One week at a time."}</p>
          </Scene>
        );
      })()}

      {at("outro") && (() => {
        const [a] = at("outro");
        return (
          <Scene t={t} at={at("outro")}>
            <div style={pop(t, a + 0.1, 0.7)}><PoveonMark size={96} /></div>
            <p className="mt-[3cqh] font-display text-[12cqw] leading-none font-bold text-white" style={pop(t, a + 0.35)}>Poveon</p>
            <p className="mt-[2cqh] font-display text-[7cqw] font-bold whitespace-nowrap text-[#8FD3BF]" style={pop(t, a + 0.6)}>See it before it hurts.</p>
          </Scene>
        );
      })()}
    </>
  );
}

function WatchButton({ plan, label, sub, name, className = "" }: { plan: SummaryPlan; label: string; sub: string; name?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => { primeAudio(); setOpen(true); }}
        className={`group flex w-full items-center gap-3 rounded-[var(--radius-xl)] bg-[#161B22] p-3 pr-5 text-left text-white shadow-[var(--shadow-md)] transition hover:shadow-[var(--shadow-lg)] ${className}`}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFD166] text-[#161B22] transition group-hover:scale-105"><PlayGlyph size={20} /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15.5px] font-semibold whitespace-nowrap">{label}</span>
          <span className="block truncate text-[12.5px] text-white/70">{sub}</span>
        </span>
      </button>
      {open && <VideoPlayer timeline={plan.timeline} label={label} onClose={() => setOpen(false)} render={(t) => <Draw plan={plan} t={t} name={name} />} />}
    </>
  );
}

const length = (secs: number) => (secs < 75 ? "about a minute" : `${Math.round(secs / 60)} minutes`);

/** "Watch your summary": your results (and latest blood test, on your account), narrated. */
export function SummaryVideo({ results, lab = null, className = "" }: { results: Results; lab?: LabInput | null; className?: string }) {
  const plan = useMemo(() => buildSummary(results, { lab }), [results, lab]);
  return <WatchButton plan={plan} className={className} label="Watch your summary" sub={`Your results in ${length(plan.timeline.duration)}, with sound`} />;
}

/** A family member's summary, for the person who looks after them. */
export function MemberSummaryVideo({ name, input, className = "" }: { name: string; input: MemberInput; className?: string }) {
  const plan = useMemo(() => buildMemberSummary(input), [input]);
  return <WatchButton plan={plan} className={className} name={name} label={`Watch ${name}'s summary`} sub={`Their latest checks in ${length(plan.timeline.duration)}, with sound`} />;
}
