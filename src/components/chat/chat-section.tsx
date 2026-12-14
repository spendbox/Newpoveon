"use client";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { Icon } from "@/components/icons";
import { answerText, chatThread, helpFor, stemFor } from "@/lib/chat-thread";
import { leadIn, reaction } from "@/lib/chat";
import type { AnswerValue, Answers, Question } from "@/lib/questions";
import { BotBubble, ChatDivider, ChatShell, MeBubble, Typing } from "./chat-ui";
import { Composer } from "./composers";
import { useChatTheme } from "./themes";
import { hasClip, useVoice } from "./voice";
import { PRIVATE_TOPICS, VOICE_INTRO, spokenQuestion, stemKey } from "@/lib/voice/lines";

/** Calm, short replies when answering for someone else (the usual replies talk to "you"). */
const OTHER_REPLIES = ["Got it.", "Thanks.", "Noted.", "Okay, thanks."];

/**
 * One section of the check as a chat with Pove. Each question is a message, each answer is your
 * reply, and tapping a reply lets you change it. The conversation is worked out from the saved
 * answers every time (see lib/chat-thread), so it always shows exactly what is saved.
 */
export function ChatSection({ questions, answers, onAnswer, title, name, other, intro = [], left, right, banner, onDone, onLater, doneLabel = "Finish this section", fill = false }: {
  questions: Question[];
  answers: Answers;
  /** Save one answer. Called once per reply. */
  onAnswer: (id: string, v: AnswerValue) => void;
  title: string;
  /** The person's first name, when answering for themselves. */
  name?: string;
  /** The family member's name, when answering for someone else. */
  other?: string;
  intro?: string[];
  left?: ReactNode; right?: ReactNode; banner?: ReactNode;
  onDone: () => void; onLater: () => void; doneLabel?: string; fill?: boolean;
}) {
  const reduce = useReducedMotion();
  const [theme, setTheme] = useChatTheme();
  const { past, current } = chatThread(questions, answers);
  const [editing, setEditing] = useState<string | null>(null);
  const editQ = editing ? past.find((q) => q.id === editing) : undefined;
  const asking = editQ ?? current;

  // Pove "types" for a moment before each new question. While typing, the answer area is locked,
  // so a quick second tap can never land on the next question by mistake.
  const step = current?.id ?? "done";
  const [shownStep, setShownStep] = useState(step);
  const typing = !reduce && shownStep !== step;
  useEffect(() => {
    if (shownStep === step) return;
    const t = setTimeout(() => setShownStep(step), reduce ? 0 : 750);
    return () => clearTimeout(t);
  }, [step, shownStep, reduce]);

  // The question a reply was just sent for. Until the chat moves on, the answer area stays locked.
  const [sentFor, setSentFor] = useState<string | null>(null);
  const sent = sentFor === step;
  // Never stay locked: if nothing moved on (it always should), unlock after a moment.
  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSentFor(null), 1500);
    return () => clearTimeout(t);
  }, [sent]);

  // Pove reads each new question aloud when the person has said yes. Private topics wait for a tap.
  const voice = useVoice(!other);
  const lineFor = (q: Question) => {
    const stem = stemFor(q, past[past.length - 1]);
    return [...(stem ? [{ key: stemKey(stem), text: stem }] : []), { key: `q-${q.id}`, text: spokenQuestion(q) }];
  };
  const chose = useRef(false); // the person just said yes: the greeting already leads into the question
  const voiceKey = current && !typing ? current.id : null;
  useEffect(() => {
    if (!voiceKey || voice.pref !== "on" || !current || editing) return;
    if (chose.current) { chose.current = false; return; }
    if (PRIVATE_TOPICS.has(current.topic)) return;
    voice.say(lineFor(current));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read the new question once when it appears
  }, [voiceKey, voice.pref]);

  function send(q: Question, v: AnswerValue) {
    if (sent || typing) return;
    voice.stop();
    const changing = editing === q.id;
    setEditing(null);
    // Answering the current question moves the chat on (and unlocks after Pove's next message).
    // Changing an old answer keeps you where you were.
    if (!changing) setSentFor(step);
    onAnswer(q.id, v);
  }

  const replyTo = (q: Question, i: number) => (other ? OTHER_REPLIES[i % OTHER_REPLIES.length] : reaction(q.id, answers[q.id], name));
  const lead = (q: Question) => (other ? (q.id === "dob" || q.id === "who1" ? null : leadIn(q.id)) : leadIn(q.id, name));

  /** Pove asks a question: an optional friendly lead-in, then the question in its own words. */
  const ask = (q: Question, prev: Question | undefined, animate: boolean) => {
    const l = lead(q);
    const stem = stemFor(q, prev);
    const help = helpFor(q);
    return (
      <>
        {l && <BotBubble theme={theme} animate={animate}>{l}</BotBubble>}
        <BotBubble theme={theme} avatar animate={animate}>
          {stem && <span className="mb-1 block text-[13px] font-semibold opacity-70">{stem}</span>}
          <span id={`cq-${q.id}`} className="block font-semibold">{q.title}</span>
          {help && <span className="mt-1 block text-[13.5px] opacity-70">{help}</span>}
        </BotBubble>
      </>
    );
  };

  const doneNow = !current;
  const lastPast = past[past.length - 1];
  // The newest reply and Pove's answer to it wait while Pove is "typing".
  const hideTail = typing;

  return (
    <ChatShell theme={theme} onTheme={setTheme} left={left} right={<>{!other && voice.pref !== null && (
      <button type="button" onClick={() => (voice.pref === "on" ? voice.choose(false) : voice.choose(true))} aria-label={voice.pref === "on" ? "Turn the voice off" : "Turn the voice on"} aria-pressed={voice.pref === "on"}
        className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${theme.dark ? "hover:bg-white/10" : "hover:bg-surface-2"} ${voice.pref === "on" ? "" : "opacity-60"}`}>
        <Icon name="sound" size={20} strokeWidth={2} />{voice.pref !== "on" && <span className="absolute h-[2px] w-6 rotate-45 rounded bg-current" aria-hidden="true" />}
      </button>
    )}{right}</>} subtitle={title} typing={typing} banner={banner} fill={fill}
      scrollKey={`${past.length}-${step}-${typing}-${editing ?? ""}`}
      composer={
        editQ ? (
          <div>
            <div className={`mb-2 flex items-center gap-2 rounded-[14px] px-3 py-2 text-[13px] font-semibold ${theme.dark ? "bg-white/10 text-white" : "bg-sun-soft text-ink"}`}>
              <Icon name="edit" size={14} strokeWidth={2.4} /><span className="min-w-0 flex-1 truncate">Changing: {editQ.title}</span>
              <button type="button" onClick={() => setEditing(null)} className="shrink-0 underline">Cancel</button>
            </div>
            <Composer key={`edit-${editQ.id}`} q={editQ} value={answers[editQ.id]} theme={theme} onSend={(v) => send(editQ, v)} />
          </div>
        ) : typing ? (
          <p className={`py-3 text-center text-[14px] font-semibold ${theme.dark ? "text-white/60" : "text-muted"}`}>Pove is typing…</p>
        ) : asking ? (
          <div>
            <Composer key={asking.id} q={asking} value={answers[asking.id]} theme={theme} disabled={sent} onSend={(v) => send(asking, v)} />
            <button type="button" onClick={onLater} className={`mx-auto mt-1.5 flex min-h-[36px] items-center gap-1.5 px-3 text-[13px] font-semibold ${theme.dark ? "text-white/60" : "text-muted"} hover:underline`}>
              <Icon name="clock" size={14} strokeWidth={2} /> Finish later
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <button type="button" onClick={onDone} className="flex h-[54px] items-center justify-center gap-2 rounded-full text-[16px] font-bold text-white active:scale-[0.99]" style={{ background: theme.me }}>
              {doneLabel} <Icon name="arrowRight" size={18} strokeWidth={2.4} />
            </button>
            <button type="button" onClick={onLater} className={`min-h-[36px] text-center text-[13px] font-semibold ${theme.dark ? "text-white/60" : "text-muted"} hover:underline`}>Later: back to the sections</button>
          </div>
        )
      }>
      <ChatDivider theme={theme}>{title}</ChatDivider>
      {intro.map((l, i) => <BotBubble key={`intro-${i}`} theme={theme} avatar={i === intro.length - 1}>{l}</BotBubble>)}
      {voice.canAsk && (
        <BotBubble theme={theme} avatar animate>
          <span className="block font-semibold">Want me to read the questions out to you?</span>
          <span className="mt-0.5 block text-[13.5px] opacity-70">It feels like a quick phone call. You can switch it off any time.</span>
          <span className="mt-2.5 flex gap-2">
            <button type="button" onClick={() => { chose.current = true; voice.choose(true); voice.say([{ key: "intro", text: VOICE_INTRO }, ...(current && !PRIVATE_TOPICS.has(current.topic) ? lineFor(current) : [])]); }} className="flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-[14px] font-bold whitespace-nowrap text-white" style={{ background: theme.me }}><Icon name="sound" size={15} strokeWidth={2.2} />Yes, please</button>
            <button type="button" onClick={() => voice.choose(false)} className={`min-h-[40px] rounded-full px-4 text-[14px] font-semibold whitespace-nowrap ${theme.dark ? "bg-white/10" : "bg-surface-2"}`}>Not now</button>
          </span>
        </BotBubble>
      )}

      {past.map((q, i) => {
        const prev = past[i - 1];
        const tail = q === lastPast && hideTail;
        const reply = replyTo(q, i);
        return (
          <Fragment key={q.id}>
            {(!prev || prev.topic !== q.topic) && i > 0 && <ChatDivider theme={theme}>{q.topic}</ChatDivider>}
            {ask(q, prev, false)}
            <MeBubble theme={theme} text={answerText(q, answers[q.id])} label={q.title} editing={editing === q.id} animate={q === lastPast}
              onEdit={sent || typing ? undefined : () => setEditing(editing === q.id ? null : q.id)} />
            {reply && !tail && <BotBubble theme={theme} animate={q === lastPast}>{reply}</BotBubble>}
          </Fragment>
        );
      })}

      {typing ? <Typing theme={theme} /> : current ? (
        <Fragment key={current.id}>
          {lastPast && lastPast.topic !== current.topic && <ChatDivider theme={theme}>{current.topic}</ChatDivider>}
          {ask(current, lastPast, past.length > 0)}
          {!other && !typing && voice.pref !== null && hasClip(`q-${current.id}`, spokenQuestion(current)) && (
            <button type="button" onClick={() => (voice.playing ? voice.stop() : voice.say(lineFor(current)))}
              className={`ml-11 inline-flex min-h-[36px] items-center gap-1.5 self-start rounded-full px-3 text-[13px] font-semibold ${theme.dark ? "bg-white/10 text-white" : "bg-white/80 text-ink shadow-sm"}`}>
              <Icon name="sound" size={15} strokeWidth={2.2} />{voice.playing ? "Stop" : "Listen"}
            </button>
          )}
        </Fragment>
      ) : doneNow && (
        <BotBubble theme={theme} avatar animate>
          <span className="font-semibold">That&apos;s {title} done{name && !other ? `, ${name}` : ""}! 🎉</span>
          <span className="mt-1 block text-[14px] opacity-75">Tap any answer above if you want to change it.</span>
        </BotBubble>
      )}
    </ChatShell>
  );
}
