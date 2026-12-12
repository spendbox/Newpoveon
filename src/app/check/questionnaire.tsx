"use client";
import { unlockSound } from "@/lib/sound";
import { useEffect, useMemo, useRef, useState } from "react";
import { HELP } from "@/lib/help";
import Link from "next/link";
import { useRouter } from "@/lib/router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AnswerTile } from "@/components/client";
import { QuestionArt } from "@/components/question-art";
import { DobInput } from "@/components/dob-input";
import { Icon } from "@/components/icons";
import { Button, inputCls } from "@/components/ui";
import { SupportScreen } from "@/components/support-screen";
import { buildScreens, chapterOf, CHAPTERS, minutesLeft, type ChapterKey } from "@/lib/chapters";
import { sectionStates } from "@/lib/sections";
import { SectionHub } from "./section-hub";
import { type Answers, type AnswerValue, type BpValue, type Question, QUESTIONS, pruneAnswers, visibleQuestions } from "@/lib/questions";
import { loadProgress, saveProgress, type Progress } from "@/lib/storage";
import { newCheckId, track, trackCheck } from "@/lib/track";
import { ChapterBreak } from "./chapter-break";
import { Guide } from "./guide";
import { cleanName, GUIDE_NAME, leadIn, reaction } from "@/lib/chat";

function cheerFor(f: number) {
  if (f <= 0) return "New section";
  if (f < 0.4) return "Nice, keep going";
  if (f < 0.6) return "Halfway through this section";
  if (f < 0.9) return "You're doing great";
  return "Section almost done!";
}

/** Progress through the section being answered. */
function SectionProgress({ fraction, title }: { fraction: number; title: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, fraction)) * 100);
  return (
    <div className="mt-4">
      <div className="relative h-2.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`${title}: ${pct}% done`}>
        <span className="absolute inset-y-0 left-0 rounded-full bg-ink transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-[13px] font-semibold text-muted">{cheerFor(fraction)}</p>
    </div>
  );
}

/** Which section a saved place belongs to (for progress saved before the check had sections). */
function sectionOfQuestion(id: string | null): ChapterKey | null {
  const q = id ? QUESTIONS.find((x) => x.id === id) : undefined;
  return q ? CHAPTERS[chapterOf(q.topic)].key : null;
}

/** Titles for screens that hold several questions. */
const GROUP_TITLE: Record<string, string> = {
  who5: "How have you been feeling?",
  freq: "How often have these bothered you?",
  phq: "A few more about your mood",
  gad: "A few more about worry",
  body: "About your body",
};

/** A simple face for the wellbeing scale: 5 = big smile, 0 = sad. */
function Face({ level, on }: { level: number; on: boolean }) {
  const mouth = ["M13 27 Q20 20 27 27", "M13 26 Q20 22 27 26", "M13 25 H27", "M13 24 Q20 27 27 24", "M13 23 Q20 29 27 23", "M12 22 Q20 32 28 22"][level];
  const fill = ["#F6D3CB", "#FBE0C8", "#FFF1C9", "#E6F4D7", "#CDEBDD", "#B6E3CF"][level];
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill={on ? fill : "#FFFFFF"} stroke={on ? "#161B22" : "#C9D6D0"} strokeWidth={on ? 2.5 : 1.5} />
      <circle cx="14" cy="16" r="2.2" fill="#161B22" /><circle cx="26" cy="16" r="2.2" fill="#161B22" />
      <path d={mouth} fill="none" stroke="#161B22" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Questionnaire() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [dir, setDir] = useState(1);
  const [support, setSupport] = useState(false);
  const [brk, setBrk] = useState<{ chapter: number; next: number } | null>(null);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load saved progress (after first render: browser storage isn't available on the server).
  useEffect(() => {
    const p = loadProgress();
    const now = new Date().toISOString();
    // A finished check re-opens with the old answers filled in, so people can change just one thing.
    // Each new attempt gets a random id for the anonymous drop-off report (re-opening a finished check is a new attempt).
    // Opening the check shows the sections card, unless they were part-way through a section.
    const section = (base: Progress): ChapterKey | null => {
      if (base.section !== undefined) return base.section;
      const st = sectionStates(base.answers);
      if (!st[0].done) return Object.keys(base.answers).length || base.name !== undefined ? "you" : null;
      return sectionOfQuestion(base.currentId);
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(p ? (p.finished ? { ...p, finished: false, currentId: null, section: null, startedAt: now, sessionId: newCheckId() } : { ...p, section: section(p), sessionId: p.sessionId ?? newCheckId() })
      : { answers: {}, currentId: null, section: null, startedAt: now, finished: false, sessionId: newCheckId() });
    return () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    };
  }, []);

  const answers = useMemo(() => progress?.answers ?? {}, [progress]);
  const list = useMemo(() => visibleQuestions(answers), [answers]);
  const states = useMemo(() => sectionStates(answers), [answers]);
  const section = progress?.section ?? null;
  const sectionIndex = section ? CHAPTERS.findIndex((c) => c.key === section) : -1;
  /** Only the screens of the section being answered. */
  const screens = useMemo(() => (sectionIndex < 0 ? [] : buildScreens(list).filter((s) => chapterOf(s[0].topic) === sectionIndex)), [list, sectionIndex]);
  const found = progress?.currentId ? screens.findIndex((s) => s.some((x) => x.id === progress.currentId)) : -1;
  // Opening a section starts at its first unanswered screen (or the start, if it's all answered).
  const firstOpenScreen = screens.findIndex((s) => s.some((x) => { const v = answers[x.id]; return v === undefined || (Array.isArray(v) && v.length === 0); }));
  const index = found >= 0 ? found : Math.max(0, firstOpenScreen);
  const screen = screens[index];
  const q = screen?.[0];
  const chapter = q ? chapterOf(q.topic) : 0;
  const sectionList = screens.flat();
  const questionsLeft = q ? sectionList.length - sectionList.indexOf(q) : 0;
  const isAnswered = (x: Question) => {
    const v = answers[x.id];
    return v !== undefined && !(Array.isArray(v) && v.length === 0);
  };
  // Sub-steps: on a screen with several questions, the next one appears once the one before is answered.
  const firstOpen = screen ? screen.findIndex((x) => !isAnswered(x)) : -1;
  const lastDone = screen ? screen.reduce((m, x, i) => (isAnswered(x) ? i : m), -1) : -1;
  const shown = !screen ? 0 : firstOpen === -1 ? screen.length : Math.max(firstOpen + 1, lastDone + 1);
  // Progress inside the section, counting answered sub-steps.
  const chapterFraction = screen ? (index + screen.filter(isAnswered).length / screen.length) / Math.max(1, screens.length) : 0;

  // Bring a newly revealed sub-step into view.
  const lastShownId = screen && shown > 1 ? screen[shown - 1].id : null;
  useEffect(() => {
    if (!lastShownId) return;
    const t = setTimeout(() => document.getElementById(`step-${lastShownId}`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }), 120);
    return () => clearTimeout(t);
  }, [lastShownId, reduce]);

  // Count how far this attempt gets: which question is on screen (no answers are sent).
  const sid = progress?.sessionId;
  useEffect(() => {
    if (sid && q) trackCheck(sid, "question", { id: q.id, index: list.indexOf(q) + 1, total: list.length });
  }, [sid, q, list]);

  function update(next: Partial<Progress>) {
    setProgress((prev) => {
      const merged = { ...(prev as Progress), ...next };
      saveProgress(merged);
      return merged;
    });
  }

  function setAnswer(id: string, v: AnswerValue | undefined) {
    const a: Answers = { ...answers };
    if (v === undefined) delete a[id];
    else a[id] = v;
    if (Object.keys(answers).length === 0) track("started");
    update({ answers: pruneAnswers(a), currentId: q?.id ?? id });
  }

  function finish() {
    update({ finished: true });
    track("completed");
    if (progress?.sessionId) trackCheck(progress.sessionId, "completed");
    router.push("/results");
  }

  /** The section's screens for a set of answers (visibility can change as people answer). */
  const screensFor = (a: Answers) => buildScreens(visibleQuestions(a)).filter((sc) => chapterOf(sc[0].topic) === sectionIndex);

  /** Open a section from the sections card. */
  function openSection(key: ChapterKey) {
    unlockSound();
    setDir(1);
    update({ section: key, currentId: null });
    window.scrollTo({ top: 0 });
  }

  /** Back to the sections card. */
  function toHub() {
    setBrk(null);
    update({ section: null, currentId: null });
    window.scrollTo({ top: 0 });
  }

  /** Move to a screen in this section. Going past the last one shows the "section done" break. */
  function goTo(i: number, a: Answers = answers, { pause = true } = {}) {
    unlockSound();
    const sc = screensFor(a);
    if (i < 0) return toHub();
    if (i >= sc.length) {
      if (pause) {
        setBrk({ chapter: sectionIndex, next: i });
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      } else toHub();
      return;
    }
    setDir(i > index ? 1 : -1);
    update({ currentId: sc[i][0].id });
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }

  /** After the "section done" break: the results if everything's answered, otherwise the sections card. */
  function leaveBreak() {
    if (!brk) return;
    // The last break stays on screen while the results page opens, so the last question never flashes back.
    if (sectionStates(answers).every((x) => x.done)) return finish();
    toHub();
  }

  function choose(question: Question, value: string, single: boolean) {
    unlockSound();
    const a = pruneAnswers({ ...answers, [question.id]: value });
    if (Object.keys(answers).length === 0) track("started");
    update({ answers: a, currentId: q?.id ?? question.id });
    // SAFETY RULE: PHQ-9 item 9 above "Not at all" → support screen straight away.
    if (question.id === "phq9" && value !== "0") {
      setSupport(true);
      return;
    }
    if (!single) return;
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advanceTimer.current = setTimeout(() => {
      const sc = screensFor(a);
      const i = sc.findIndex((s) => s.some((x) => x.id === question.id));
      goTo(i + 1, a);
    }, reduce ? 150 : 420);
  }

  if (!progress) {
    return <div className="mx-auto min-h-[70vh] w-full max-w-[430px]" aria-busy="true" />;
  }

  const shell = "mx-auto w-full max-w-[460px] px-5 pt-5 pb-8 md:my-10 md:rounded-[var(--radius-xl)] md:border md:border-line md:bg-surface md:px-8 md:pt-7 md:shadow-[var(--shadow-lg)]";

  const name = progress.name || undefined;

  // First visit: the guide says hello and asks what to call them (optional), then About you opens.
  if (progress.name === undefined && Object.keys(answers).length === 0) {
    return <Hello shell={shell} onDone={(n) => { unlockSound(); update({ name: n, section: "you", currentId: null }); }} onClose={() => router.push("/")} />;
  }

  if (brk) {
    const up = states.find((x) => !x.done);
    return (
      <ChapterBreak key={brk.chapter} chapter={brk.chapter} done={states.map((x) => x.done)} answers={answers} questionsLeft={up ? up.total - up.answered : 0} onContinue={leaveBreak} onBack={() => setBrk(null)} name={progress.name ?? ""} />
    );
  }

  // The sections card: what's done and what's left.
  if (!section || !q) {
    return <SectionHub states={states} name={name} shell={shell} onOpen={openSection} onResults={finish} onClose={() => router.push("/")} />;
  }

  // The guide replies to the last answer (when moving forward within a chapter), then leads into this one.
  const prev = index > 0 ? screens[index - 1] : null;
  const prevQ = prev ? [...prev].reverse().find(isAnswered) : undefined;
  const reply = dir === 1 && prevQ && chapterOf(prevQ.topic) === chapter ? reaction(prevQ.id, answers[prevQ.id], name) : null;
  const lead = leadIn(q.id, name);
  const chat = <div className="mb-5"><Guide key={q.id} lines={[reply, lead].filter((l): l is string => !!l)} replyFirst={!!reply} /></div>;

  const single = screen.length === 1;
  const value = answers[q.id];
  const answered = screen.every(isAnswered);
  const last = index === screens.length - 1;

  return (
    <div className={shell}>
      {support && <SupportScreen onClose={() => { setSupport(false); if (single) goTo(index + 1); }} />}
      <div className="flex h-11 items-center justify-between">
        {index === 0 ? (
          <button type="button" onClick={toHub} aria-label="Back to my sections" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface hover:bg-surface-2">
            <Icon name="arrowLeft" size={18} strokeWidth={2} />
          </button>
        ) : (
          <button type="button" onClick={() => goTo(index - 1, answers, { pause: false })} aria-label="Previous question" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface hover:bg-surface-2">
            <Icon name="arrowLeft" size={18} strokeWidth={2} />
          </button>
        )}
        <span className="text-center text-sm font-medium text-muted tabular">
          <span className="block text-xs font-semibold tracking-[0.06em] text-muted uppercase">{CHAPTERS[chapter].title}</span>
          About {minutesLeft(questionsLeft)} min left
        </span>
        <Link href="/doctor" aria-label={HELP.label} className="flex h-11 items-center gap-1.5 rounded-full border border-line bg-surface pr-3.5 pl-1.5 text-[13px] font-medium hover:bg-surface-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white"><Icon name={HELP.icon} size={16} strokeWidth={2} /></span>{HELP.short}
        </Link>
      </div>

      <SectionProgress fraction={chapterFraction} title={CHAPTERS[chapter].title} />

      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.section
          key={q.id}
          custom={dir}
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: 28 * dir }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: -20 * dir }}
          transition={{ duration: reduce ? 0.1 : 0.32, ease: [0.2, 0.8, 0.2, 1] }}
          aria-labelledby={`q-${q.id}`}
          className="mt-5"
        >
          {chat}
          {single ? (
            <>
              <QuestionArt id={q.id} fallback={q.illustration} />
              {q.help && (q.topic === "Mood" || q.topic === "Worry" || q.topic === "Wellbeing") && <p className="mt-5 text-sm text-muted">{q.help}</p>}
              <h1 id={`q-${q.id}`} className="mt-5 text-[26px] leading-[1.15] font-semibold">{q.title}</h1>
              {q.help && q.topic !== "Mood" && q.topic !== "Worry" && q.topic !== "Wellbeing" && <p className="mt-2 text-[15px] leading-snug text-muted">{q.help}</p>}
              <div className="mt-5"><QuestionInput q={q} value={value} onChoose={(v) => choose(q, v, true)} onSet={(v) => setAnswer(q.id, v)} /></div>
            </>
          ) : (
            <>
              <h1 id={`q-${q.id}`} className="text-[26px] leading-[1.15] font-semibold">{GROUP_TITLE[q.group ?? ""] ?? q.title}</h1>
              {q.help && q.kind === "choice" && <p className="mt-2 text-[15px] leading-snug text-muted">{q.help}</p>}
              <div className="mt-5 flex flex-col gap-4">
                {screen.slice(0, shown).map((x, i) => (
                  <motion.div key={x.id} id={`step-${x.id}`} className={`scroll-mt-24 rounded-[var(--radius-lg)] border bg-surface p-4 ${i === shown - 1 && !isAnswered(x) ? "border-primary/50 shadow-[var(--shadow-md)]" : "border-line"}`}
                    initial={reduce || i === 0 ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                    <p className="text-[12px] font-semibold text-subtle">{i + 1} of {screen.length}</p>
                    <p id={`q-${x.id}`} className="mt-0.5 text-[16px] leading-snug font-semibold">{x.title}</p>
                    {x.help && x.kind !== "choice" && <p className="mt-1 text-[13px] leading-snug text-muted">{x.help}</p>}
                    <div className="mt-3">
                      {x.kind === "choice" && x.group === "who5" ? (
                        <FaceScale q={x} value={answers[x.id]} onChoose={(v) => choose(x, v, false)} />
                      ) : x.kind === "choice" ? (
                        <div role="radiogroup" aria-labelledby={`q-${x.id}`} className="grid grid-cols-2 gap-2">
                          {x.options.map((o) => (
                            <button key={o.value} type="button" role="radio" aria-checked={answers[x.id] === o.value} onClick={() => choose(x, o.value, false)}
                              className={`min-h-[44px] rounded-[var(--radius-md)] border px-3 py-2 text-left text-[14px] font-medium leading-tight ${answers[x.id] === o.value ? "border-ink bg-primary-soft" : "border-line bg-surface hover:bg-surface-2"}`}>
                              {o.label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <QuestionInput q={x} value={answers[x.id]} onChoose={(v) => choose(x, v, false)} onSet={(v) => setAnswer(x.id, v)} />
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </>
          )}

          {(single ? q.kind !== "choice" || answered : answered) && (
            <Button className="mt-6 w-full" disabled={!answered} onClick={() => goTo(index + 1)} iconRight="arrowRight">
              {last ? "Finish this section" : "Continue"}
            </Button>
          )}
        </motion.section>
      </AnimatePresence>
      <button type="button" onClick={toHub} className="mx-auto mt-4 flex min-h-[44px] items-center gap-1.5 px-4 text-[14px] font-medium text-muted hover:text-ink">
        <Icon name="clock" size={16} strokeWidth={2} /> Finish later: back to my sections
      </button>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs text-subtle"><Icon name="shield" size={14} strokeWidth={2} /> Saved privately on this phone as you go</p>
    </div>
  );
}

/** The guide says hello and asks for a first name. Skipping is fine; it's only used on this phone. */
function Hello({ shell, onDone, onClose }: { shell: string; onDone: (name: string) => void; onClose: () => void }) {
  const [raw, setRaw] = useState("");
  const name = cleanName(raw);
  return (
    <div className={shell}>
      <div className="flex h-11 items-center">
        <button type="button" onClick={onClose} aria-label="Back to start" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface hover:bg-surface-2">
          <Icon name="close" size={18} strokeWidth={2} />
        </button>
      </div>
      <div className="mt-8">
        <Guide big lines={[`Hi! I'm ${GUIDE_NAME} 👋`, "I'll walk you through this. It's a quick chat about you, and there are no wrong answers.", "First, what should I call you?"]} />
      </div>
      <form className="mt-6 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (name) onDone(name); }}>
        <label htmlFor="first-name" className="text-[15px] font-semibold">Your first name</label>
        <input id="first-name" autoComplete="given-name" autoCapitalize="words" maxLength={40} className={inputCls} value={raw} onChange={(e) => setRaw(e.target.value)} placeholder="e.g. Ada" />
        <Button type="submit" className="w-full" disabled={!name} iconRight="arrowRight">{name ? `I'm ${name}` : "Continue"}</Button>
        <button type="button" onClick={() => onDone("")} className="mx-auto min-h-[44px] px-4 text-[15px] font-medium text-muted hover:text-ink">Skip</button>
      </form>
      <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-subtle"><Icon name="shield" size={14} strokeWidth={2} /> Your name stays on this phone</p>
    </div>
  );
}

/** Faces from sad to big smile, with the chosen answer's words underneath. */
function FaceScale({ q, value, onChoose }: { q: Extract<Question, { kind: "choice" }>; value: AnswerValue | undefined; onChoose: (v: string) => void }) {
  const opts = [...q.options].sort((a, b) => Number(a.value) - Number(b.value)); // 0 (sad) to 5 (happy)
  const chosen = q.options.find((o) => o.value === value);
  return (
    <div>
      <div role="radiogroup" aria-labelledby={`q-${q.id}`} className="flex justify-between gap-1">
        {opts.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={value === o.value} aria-label={o.label} onClick={() => onChoose(o.value)}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition-transform ${value === o.value ? "scale-110" : "hover:scale-105"}`}>
            <Face level={Number(o.value)} on={value === o.value} />
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-subtle" aria-hidden="true"><span>At no time</span><span>All of the time</span></div>
      <p className="mt-1 min-h-[20px] text-center text-[14px] font-semibold text-primary" aria-live="polite">{chosen?.label ?? ""}</p>
    </div>
  );
}

/** One question's answer area: tiles, ticks, a number, a reading or a date. */
function QuestionInput({ q, value, onChoose, onSet }: { q: Question; value: AnswerValue | undefined; onChoose: (v: string) => void; onSet: (v: AnswerValue | undefined) => void }) {
  if (q.kind === "choice") {
    const rows = q.layout === "rows" || q.options.length > 4;
    return (
      <div role="radiogroup" aria-labelledby={`q-${q.id}`} className={rows ? "flex flex-col gap-2" : `grid gap-2.5 ${q.options.length === 2 || q.options.length === 4 ? "grid-cols-2" : "grid-cols-3"}`}>
        {q.options.map((o) => (
          <AnswerTile key={o.value} label={o.label} icon={o.icon} selected={value === o.value} layout={rows ? "rows" : "grid"} onClick={() => onChoose(o.value)} />
        ))}
      </div>
    );
  }
  if (q.kind === "multi") {
    const cur = Array.isArray(value) ? value : [];
    return (
      <div role="group" aria-labelledby={`q-${q.id}`} className="flex flex-col gap-2.5">
        {q.options.map((o) => {
          const on = cur.includes(o.value);
          return (
            <AnswerTile
              key={o.value} multi layout="rows" label={o.label} icon={o.icon} selected={on}
              onClick={() => {
                let nextV: string[];
                if (o.value === q.noneValue) nextV = on ? [] : [o.value];
                else nextV = on ? cur.filter((x) => x !== o.value) : [...cur.filter((x) => x !== q.noneValue), o.value];
                onSet(nextV.length ? nextV : undefined);
              }}
            />
          );
        })}
      </div>
    );
  }
  if (q.kind === "number") return <NumberInput key={q.id} q={q} value={value} onChange={onSet} />;
  if (q.kind === "bp") return <BpInput key={q.id} value={value as BpValue | undefined} onChange={onSet} />;
  return <DobInput key={q.id} value={value as string | undefined} minAge={q.minAge} maxAge={q.maxAge} onChange={onSet} />;
}

function NumberInput({ q, value, onChange }: { q: Extract<Question, { kind: "number" }>; value: AnswerValue | undefined; onChange: (v: AnswerValue | undefined) => void }) {
  const [unit, setUnit] = useState<"cm" | "ft">("cm");
  const [text, setText] = useState(typeof value === "number" ? String(value) : "");
  const [ft, setFt] = useState("");
  const [inch, setInch] = useState("");
  const unknown = value === "unknown";
  const n = Number(text);
  const outOfRange = text !== "" && (!Number.isFinite(n) || n < q.min || n > q.max);

  function commit(raw: string) {
    setText(raw);
    const v = Number(raw);
    onChange(raw !== "" && Number.isFinite(v) && v >= q.min && v <= q.max ? Math.round(v * 10) / 10 : undefined);
  }
  function commitFeet(f: string, i: string) {
    setFt(f);
    setInch(i);
    const cm = (Number(f) * 12 + Number(i || 0)) * 2.54;
    onChange(f !== "" && cm >= q.min && cm <= q.max ? Math.round(cm) : undefined);
  }

  return (
    <div className="flex flex-col gap-3">
      {q.feetInches && (
        <div className="flex gap-2" role="group" aria-label="Units">
          {(["cm", "ft"] as const).map((u) => (
            <button key={u} type="button" aria-pressed={unit === u} onClick={() => { setUnit(u); onChange(undefined); setText(""); setFt(""); setInch(""); }}
              className={`min-h-[44px] rounded-full border px-4 text-sm font-semibold ${unit === u ? "border-ink bg-coral-soft" : "border-line bg-surface"}`}>
              {u === "cm" ? "Centimetres" : "Feet and inches"}
            </button>
          ))}
        </div>
      )}
      {unit === "cm" || !q.feetInches ? (
        <div className="flex items-center gap-3">
          <label htmlFor={`in-${q.id}`} className="sr-only">{q.title} ({q.unit})</label>
          <input id={`in-${q.id}`} inputMode="decimal" autoComplete="off" className={`${inputCls} text-xl font-medium tabular`} placeholder={q.placeholder} value={unknown ? "" : text} disabled={unknown} onChange={(e) => commit(e.target.value.replace(/[^\d.]/g, ""))} aria-invalid={outOfRange} />
          <span className="text-lg font-semibold">{q.unit}</span>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <label className="sr-only" htmlFor={`ft-${q.id}`}>Feet</label>
          <input id={`ft-${q.id}`} inputMode="numeric" className={`${inputCls} text-xl font-medium tabular`} placeholder="5" value={ft} onChange={(e) => commitFeet(e.target.value.replace(/\D/g, ""), inch)} />
          <span className="font-semibold">ft</span>
          <label className="sr-only" htmlFor={`inch-${q.id}`}>Inches</label>
          <input id={`inch-${q.id}`} inputMode="numeric" className={`${inputCls} text-xl font-medium tabular`} placeholder="8" value={inch} onChange={(e) => commitFeet(ft, e.target.value.replace(/\D/g, ""))} />
          <span className="font-semibold">in</span>
        </div>
      )}
      {outOfRange && <p className="text-sm font-medium text-check-text" role="alert">Please enter a number between {q.min} and {q.max}.</p>}
      {q.skipLabel && (
        <AnswerTile layout="rows" label={q.skipLabel} icon="question" selected={unknown} multi onClick={() => { setText(""); onChange(unknown ? undefined : "unknown"); }} />
      )}
    </div>
  );
}

function BpInput({ value, onChange }: { value: BpValue | undefined; onChange: (v: BpValue | undefined) => void }) {
  const [s, setS] = useState(value ? String(value.sbp) : "");
  const [d, setD] = useState(value ? String(value.dbp) : "");
  function commit(ns: string, nd: string) {
    setS(ns);
    setD(nd);
    const a = Number(ns), b = Number(nd);
    onChange(ns && nd && a >= 70 && a <= 260 && b >= 40 && b <= 160 && a > b ? { sbp: a, dbp: b } : undefined);
  }
  const bad = s !== "" && d !== "" && !(Number(s) > Number(d) && Number(s) >= 70 && Number(s) <= 260 && Number(d) >= 40 && Number(d) <= 160);
  return (
    <div>
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <label htmlFor="sbp" className="mb-1 block text-sm font-semibold">Top number</label>
          <input id="sbp" inputMode="numeric" className={`${inputCls} text-xl font-medium tabular`} placeholder="120" value={s} onChange={(e) => commit(e.target.value.replace(/\D/g, ""), d)} />
        </div>
        <span className="pb-3 font-display text-3xl font-semibold" aria-hidden="true">/</span>
        <div className="flex-1">
          <label htmlFor="dbp" className="mb-1 block text-sm font-semibold">Bottom number</label>
          <input id="dbp" inputMode="numeric" className={`${inputCls} text-xl font-medium tabular`} placeholder="80" value={d} onChange={(e) => commit(s, e.target.value.replace(/\D/g, ""))} />
        </div>
        <span className="pb-3 text-sm font-semibold">mmHg</span>
      </div>
      {bad && <p className="mt-2 text-sm font-medium text-check-text" role="alert">That reading doesn&apos;t look right. The top number is usually 90–200 and the bottom 50–120.</p>}
    </div>
  );
}
