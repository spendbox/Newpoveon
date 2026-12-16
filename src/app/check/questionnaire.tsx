"use client";
import { unlockSound } from "@/lib/sound";
import { homeHref } from "@/components/home-link";
import { useEffect, useMemo, useState } from "react";
import { HELP } from "@/lib/help";
import Link from "next/link";
import { useRouter } from "@/lib/router";
import { Icon } from "@/components/icons";
import { SupportScreen } from "@/components/support-screen";
import { chapterOf, CHAPTERS, type ChapterKey } from "@/lib/chapters";
import { sectionStates } from "@/lib/sections";
import { SectionHub } from "./section-hub";
import { BodyProgress } from "./body-progress";
import { type AnswerValue, QUESTIONS, pruneAnswers, visibleQuestions } from "@/lib/questions";
import { loadProgress, saveProgress, type Progress } from "@/lib/storage";
import { newCheckId, track, trackCheck } from "@/lib/track";
import { ChapterBreak } from "./chapter-break";
import { cleanName, GUIDE_NAME } from "@/lib/chat";
import { chatThread, isAnswered } from "@/lib/chat-thread";
import { ChatSection } from "@/components/chat/chat-section";
import { BotBubble, ChatDivider, ChatShell } from "@/components/chat/chat-ui";
import { TextReply } from "@/components/chat/composers";
import { useChatTheme } from "@/components/chat/themes";
import { useVoice, VoiceToggle } from "@/components/chat/voice";
import { HELLO } from "@/lib/voice/lines";
import { VoiceIntro } from "./voice-intro";

/** Which section a saved place belongs to (for progress saved before the check had sections). */
function sectionOfQuestion(id: string | null): ChapterKey | null {
  const q = id ? QUESTIONS.find((x) => x.id === id) : undefined;
  return q ? CHAPTERS[chapterOf(q.topic)].key : null;
}

export function Questionnaire() {
  const router = useRouter();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [support, setSupport] = useState(false);
  const [brk, setBrk] = useState<{ chapter: number; next: number } | null>(null);
  const voice = useVoice();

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
  }, []);

  const answers = useMemo(() => progress?.answers ?? {}, [progress]);
  const list = useMemo(() => visibleQuestions(answers), [answers]);
  const states = useMemo(() => sectionStates(answers), [answers]);
  const section = progress?.section ?? null;
  const sectionIndex = section ? CHAPTERS.findIndex((c) => c.key === section) : -1;
  /** The questions of the section being answered, in order. */
  const sectionQs = useMemo(() => (sectionIndex < 0 ? [] : list.filter((x) => chapterOf(x.topic) === sectionIndex)), [list, sectionIndex]);
  const q = chatThread(sectionQs, answers).current ?? undefined;
  const sectionAnswered = sectionQs.filter((x) => isAnswered(answers[x.id])).length;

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

  /** Save one reply from the chat. Every answer is checked before it gets here. */
  function answer(id: string, v: AnswerValue) {
    unlockSound();
    if (Object.keys(answers).length === 0) track("started");
    update({ answers: pruneAnswers({ ...answers, [id]: v }), currentId: id });
    // SAFETY RULE: PHQ-9 item 9 above "Not at all" → support screen straight away.
    if (id === "phq9" && v !== "0") setSupport(true);
  }

  function finish() {
    update({ finished: true });
    track("completed");
    if (progress?.sessionId) trackCheck(progress.sessionId, "completed");
    router.push("/results");
  }

  /** Open a section from the sections card. */
  function openSection(key: ChapterKey) {
    unlockSound();
    update({ section: key, currentId: null });
    window.scrollTo({ top: 0 });
  }

  /** Back to the sections card. */
  function toHub() {
    setBrk(null);
    update({ section: null, currentId: null });
    window.scrollTo({ top: 0 });
  }

  /** After the "section done" break: the results if everything's answered, otherwise the sections card. */
  function leaveBreak() {
    if (!brk) return;
    // The last break stays on screen while the results page opens, so the last question never flashes back.
    if (sectionStates(answers).every((x) => x.done)) return finish();
    toHub();
  }

  if (!progress) {
    return <div className="mx-auto min-h-[70vh] w-full max-w-[430px]" aria-busy="true" />;
  }

  // Before the check starts: Pove says hello and asks whether to continue with audio.
  if (voice.ready && voice.pref === null) return <VoiceIntro onClose={() => router.push(homeHref())} />;

  const shell = "mx-auto w-full max-w-[460px] px-5 pt-5 pb-8 md:my-10 md:rounded-[var(--radius-xl)] md:border md:border-line md:bg-surface md:px-8 md:pt-7 md:shadow-[var(--shadow-lg)]";

  const name = progress.name || undefined;

  // First visit: the guide says hello and asks what to call them (optional), then About you opens.
  if (progress.name === undefined && Object.keys(answers).length === 0) {
    return <Hello onDone={(n) => { unlockSound(); update({ name: n, section: "you", currentId: null }); }} onClose={() => router.push(homeHref())} />;
  }

  if (brk) {
    const up = states.find((x) => !x.done);
    return (
      <ChapterBreak key={brk.chapter} chapter={brk.chapter} done={states.map((x) => x.done)} answers={answers} onContinue={leaveBreak}
        onNext={up ? () => { setBrk(null); openSection(up.key); } : undefined} onBack={() => setBrk(null)} name={progress.name ?? ""} />
    );
  }

  // The sections card: what's done and what's left.
  if (!section || sectionQs.length === 0) {
    return <SectionHub states={states} answers={answers} name={name} shell={shell} onOpen={openSection} onResults={finish} onClose={() => router.push(homeHref())} />;
  }

  const pct = Math.round((sectionAnswered / sectionQs.length) * 100);
  return (
    <>
      {support && <SupportScreen onClose={() => setSupport(false)} />}
      <ChatSection key={section} fill questions={sectionQs} answers={answers} onAnswer={answer} title={CHAPTERS[sectionIndex].title} name={name}
        onDone={() => setBrk({ chapter: sectionIndex, next: 0 })} onLater={toHub}
        left={<button type="button" onClick={toHub} aria-label="Back to my sections" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5"><Icon name="arrowLeft" size={20} strokeWidth={2} /></button>}
        right={<Link href="/doctor" aria-label={HELP.label} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5"><Icon name={HELP.icon} size={19} strokeWidth={2} /></Link>}
        banner={
          <div className="flex items-center gap-2.5 px-4 py-1.5">
            <BodyProgress done={Object.fromEntries(states.map((x) => [x.key, x.done])) as Record<ChapterKey, boolean>} current={section} className="h-9 w-4 shrink-0" />
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`${CHAPTERS[sectionIndex].title}: ${pct}% done`}>
              <span className="block h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${pct}%` }} />
            </span>
            <span className="flex items-center gap-1 text-[11.5px] font-semibold opacity-70"><Icon name="shield" size={12} strokeWidth={2} /> Saved on this phone</span>
          </div>
        } />
    </>
  );
}

/** Pove says hello in the chat and asks for a first name. Skipping is fine; it's only used on this phone. */
function Hello({ onDone, onClose }: { onDone: (name: string) => void; onClose: () => void }) {
  const [theme, setTheme] = useChatTheme();
  const voice = useVoice();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- read the greeting once when the chat opens
  useEffect(() => { if (voice.ready && voice.pref === "on") voice.say([{ key: "hello", text: HELLO }]); }, [voice.ready, voice.pref]);
  return (
    <ChatShell fill theme={theme} onTheme={setTheme} subtitle="Your health check" scrollKey="hello"
      left={<button type="button" onClick={onClose} aria-label="Back to start" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5"><Icon name="close" size={20} strokeWidth={2} /></button>}
      right={voice.pref !== null ? <VoiceToggle on={voice.pref === "on"} dark={theme.dark} onToggle={() => voice.choose(voice.pref !== "on")} /> : undefined}
      composer={<TextReply theme={theme} label="Your first name" placeholder="Type your first name" autoComplete="given-name" clean={cleanName} onSend={(n) => { voice.stop(); onDone(n); }} onSkip={() => { voice.stop(); onDone(""); }} />}>
      <ChatDivider theme={theme}>Today</ChatDivider>
      <BotBubble theme={theme} animate>Hi! I&apos;m {GUIDE_NAME} 👋</BotBubble>
      <BotBubble theme={theme} animate>We&apos;ll have a quick chat about you, a few sections at a time. There are no wrong answers, and you can stop and come back whenever you like.</BotBubble>
      <BotBubble theme={theme} avatar animate><span className="font-semibold">First, what should I call you?</span></BotBubble>
      <p className="mt-2 text-center text-[12px] font-semibold" style={{ color: theme.meta }}>🔒 Your name and answers stay on this phone</p>
    </ChatShell>
  );
}
