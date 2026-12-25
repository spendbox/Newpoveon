"use client";
import { useEffect, useRef, useState } from "react";
import { DobInput } from "@/components/dob-input";
import { Icon, type IconName } from "@/components/icons";
import { inputCls } from "@/components/ui";
import { checkBp, checkNumber, feetToCm, toggleMulti } from "@/lib/chat-thread";
import type { AnswerValue, BpValue, Question } from "@/lib/questions";
import type { ChatTheme } from "./themes";

/** Puts the cursor in a box when it appears, without making the page jump. */
function useFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return ref;
}

/**
 * The answer area at the bottom of the chat, one kind per type of question. A reply can only be
 * sent once it is a valid answer, using the same limits as before, so nothing wrong is ever saved.
 */
export function Composer({ q, value, theme, disabled, onSend }: { q: Question; value: AnswerValue | undefined; theme: ChatTheme; disabled?: boolean; onSend: (v: AnswerValue) => void }) {
  if (q.kind === "choice") return <ChoiceReplies q={q} value={value} theme={theme} disabled={disabled} onSend={onSend} />;
  if (q.kind === "multi") return <MultiReplies q={q} value={value} theme={theme} disabled={disabled} onSend={onSend} />;
  if (q.kind === "number") return <NumberReply key={q.id} q={q} value={value} theme={theme} disabled={disabled} onSend={onSend} />;
  if (q.kind === "bp") return <BpReply key={q.id} value={value as BpValue | undefined} theme={theme} disabled={disabled} onSend={onSend} />;
  return <DobReply key={q.id} q={q} value={value as string | undefined} theme={theme} disabled={disabled} onSend={onSend} />;
}

const chip = (on: boolean, theme: ChatTheme) =>
  `flex min-h-[46px] items-center gap-2 rounded-[18px] border px-3.5 py-2 text-left text-[14px] leading-snug font-semibold transition-[transform,background] active:scale-[0.98] disabled:opacity-50 ${
    on ? "border-transparent text-white" : theme.dark ? "border-white/15 bg-white/5 text-white hover:bg-white/10" : "border-line bg-white text-ink hover:border-line-strong"}`;

function ChoiceReplies({ q, value, theme, disabled, onSend }: { q: Extract<Question, { kind: "choice" }>; value: AnswerValue | undefined; theme: ChatTheme; disabled?: boolean; onSend: (v: string) => void }) {
  const short = q.options.length <= 4 && q.options.every((o) => o.label.length <= 22);
  const faces = q.group === "who5";
  return (
    <div role="radiogroup" aria-label={q.title} className={`max-h-[42dvh] overflow-y-auto ${short ? "flex flex-wrap justify-end gap-2" : "flex flex-col gap-2"}`}>
      {q.options.map((o) => {
        const on = value === o.value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} disabled={disabled} onClick={() => onSend(o.value)}
            className={`${chip(on, theme)} ${short ? "" : "w-full"}`} style={on ? { background: theme.me } : undefined}>
            {faces ? <Face level={Number(o.value)} /> : o.icon ? <ChipIcon name={o.icon} on={on} dark={theme.dark} /> : null}
            <span className="flex-1">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function ChipIcon({ name, on, dark }: { name: IconName; on: boolean; dark?: boolean }) {
  return <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${on ? "bg-white/20" : dark ? "bg-white/10" : "bg-surface-2"}`}><Icon name={name} size={15} strokeWidth={2} /></span>;
}

/** Faces from sad (0) to big smile (5), for the wellbeing questions. */
function Face({ level }: { level: number }) {
  const mouth = ["M13 27 Q20 20 27 27", "M13 26 Q20 22 27 26", "M13 25 H27", "M13 24 Q20 27 27 24", "M13 23 Q20 29 27 23", "M12 22 Q20 32 28 22"][level] ?? "M13 25 H27";
  const fill = ["#F6D3CB", "#FBE0C8", "#FFF1C9", "#E6F4D7", "#CDEBDD", "#B6E3CF"][level] ?? "#FFF1C9";
  return (
    <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true" className="shrink-0">
      <circle cx="20" cy="20" r="18" fill={fill} stroke="#161B22" strokeWidth="2" />
      <circle cx="14" cy="16" r="2.2" fill="#161B22" /><circle cx="26" cy="16" r="2.2" fill="#161B22" />
      <path d={mouth} fill="none" stroke="#161B22" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function SendButton({ ok, theme, disabled, onClick, label = "Send" }: { ok: boolean; theme: ChatTheme; disabled?: boolean; onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={!ok || disabled} aria-label={label}
      className="flex h-[52px] min-w-[52px] shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-[14px] font-bold text-white transition-[transform,opacity] active:scale-95 disabled:opacity-35"
      style={{ background: theme.me }}>
      {label === "Send" ? <Icon name="arrowRight" size={20} strokeWidth={2.4} /> : <>{label} <Icon name="arrowRight" size={16} strokeWidth={2.4} /></>}
    </button>
  );
}

function MultiReplies({ q, value, theme, disabled, onSend }: { q: Extract<Question, { kind: "multi" }>; value: AnswerValue | undefined; theme: ChatTheme; disabled?: boolean; onSend: (v: string[]) => void }) {
  const [cur, setCur] = useState<string[]>(Array.isArray(value) ? value : []);
  return (
    <div>
      <p className={`mb-2 text-[12.5px] font-semibold ${theme.dark ? "text-white/70" : "text-muted"}`}>Tick all that apply</p>
      <div role="group" aria-label={q.title} className="flex max-h-[38dvh] flex-col gap-2 overflow-y-auto">
        {q.options.map((o) => {
          const on = cur.includes(o.value);
          return (
            <button key={o.value} type="button" role="checkbox" aria-checked={on} disabled={disabled} onClick={() => setCur(toggleMulti(q, cur, o.value))}
              className={`${chip(on, theme)} w-full`} style={on ? { background: theme.me } : undefined}>
              <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${on ? "border-white bg-white/25" : "border-line-strong"}`}>{on && <Icon name="check" size={12} strokeWidth={3} />}</span>
              <span className="flex-1">{o.label}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-2.5 flex justify-end"><SendButton ok={cur.length > 0} theme={theme} disabled={disabled} onClick={() => onSend(cur)} label={cur.length ? `Send (${cur.length})` : "Send"} /></div>
    </div>
  );
}

function NumberReply({ q, value, theme, disabled, onSend }: { q: Extract<Question, { kind: "number" }>; value: AnswerValue | undefined; theme: ChatTheme; disabled?: boolean; onSend: (v: AnswerValue) => void }) {
  const [unit, setUnit] = useState<"cm" | "ft">("cm");
  const [text, setText] = useState(typeof value === "number" ? String(value) : "");
  const [ft, setFt] = useState("");
  const [inch, setInch] = useState("");
  const checked = checkNumber(q, text);
  const ready = unit === "ft" && q.feetInches ? feetToCm(q, ft, inch) : checked.value;
  const send = () => { if (ready !== undefined && !disabled) onSend(ready); };
  const focus = useFocus<HTMLInputElement>();
  const field = `${inputCls} h-[52px] text-lg font-semibold tabular ${theme.dark ? "border-white/15 bg-white/5 text-white placeholder:text-white/40" : ""}`;
  return (
    <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex flex-col gap-2">
      {q.feetInches && (
        <div className="flex gap-2" role="group" aria-label="Units">
          {(["cm", "ft"] as const).map((u) => (
            <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)}
              className={`min-h-[36px] rounded-full border px-3.5 text-[12.5px] font-semibold ${unit === u ? "border-transparent text-white" : theme.dark ? "border-white/15 text-white" : "border-line bg-white"}`} style={unit === u ? { background: theme.me } : undefined}>
              {u === "cm" ? "Centimetres" : "Feet and inches"}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2">
        {unit === "ft" && q.feetInches ? (
          <>
            <label className="sr-only" htmlFor={`c-ft-${q.id}`}>Feet</label>
            <input id={`c-ft-${q.id}`} inputMode="numeric" className={field} placeholder="5 ft" value={ft} onChange={(e) => setFt(e.target.value.replace(/\D/g, "").slice(0, 1))} />
            <label className="sr-only" htmlFor={`c-in-${q.id}`}>Inches</label>
            <input id={`c-in-${q.id}`} inputMode="numeric" className={field} placeholder="8 in" value={inch} onChange={(e) => setInch(e.target.value.replace(/\D/g, "").slice(0, 2))} />
          </>
        ) : (
          <div className="relative flex-1">
            <label className="sr-only" htmlFor={`c-${q.id}`}>{q.title} ({q.unit})</label>
            <input ref={focus} id={`c-${q.id}`} inputMode="decimal" autoComplete="off" className={`${field} pr-14`} placeholder={q.placeholder ?? "Type a number"} value={text}
              onChange={(e) => setText(e.target.value.replace(/[^\d.]/g, ""))} aria-invalid={!!checked.problem} />
            <span className={`pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[14px] font-bold ${theme.dark ? "text-white/60" : "text-muted"}`}>{q.unit}</span>
          </div>
        )}
        <SendButton ok={ready !== undefined} theme={theme} disabled={disabled} onClick={send} />
      </div>
      {checked.problem && unit === "cm" && <p className="text-[12.5px] font-semibold text-check-text" role="alert">{checked.problem}</p>}
      {q.skipLabel && (
        <button type="button" disabled={disabled} onClick={() => onSend("unknown")} className={`${chip(false, theme)} self-start`}>
          <Icon name="question" size={16} strokeWidth={2} /> {q.skipLabel}
        </button>
      )}
    </form>
  );
}

function BpReply({ value, theme, disabled, onSend }: { value: BpValue | undefined; theme: ChatTheme; disabled?: boolean; onSend: (v: BpValue) => void }) {
  const [s, setS] = useState(value ? String(value.sbp) : "");
  const [d, setD] = useState(value ? String(value.dbp) : "");
  const ready = checkBp(s, d);
  const bad = s !== "" && d.length >= 2 && !ready;
  const focus = useFocus<HTMLInputElement>();
  const field = `${inputCls} h-[52px] text-center text-lg font-semibold tabular ${theme.dark ? "border-white/15 bg-white/5 text-white placeholder:text-white/40" : ""}`;
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ready && !disabled) onSend(ready); }} className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="c-sbp">Top number</label>
        <input ref={focus} id="c-sbp" inputMode="numeric" className={field} placeholder="Top 120" value={s} onChange={(e) => setS(e.target.value.replace(/\D/g, "").slice(0, 3))} />
        <span className="text-2xl font-bold" aria-hidden="true">/</span>
        <label className="sr-only" htmlFor="c-dbp">Bottom number</label>
        <input id="c-dbp" inputMode="numeric" className={field} placeholder="Bottom 80" value={d} onChange={(e) => setD(e.target.value.replace(/\D/g, "").slice(0, 3))} />
        <SendButton ok={!!ready} theme={theme} disabled={disabled} onClick={() => ready && onSend(ready)} />
      </div>
      {bad && <p className="text-[12.5px] font-semibold text-check-text" role="alert">That reading doesn&apos;t look right. The top number is usually 90–200 and the bottom 50–120.</p>}
    </form>
  );
}

function DobReply({ q, value, theme, disabled, onSend }: { q: Extract<Question, { kind: "dob" }>; value: string | undefined; theme: ChatTheme; disabled?: boolean; onSend: (v: string) => void }) {
  const [v, setV] = useState<string | undefined>(value);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (v && !disabled) onSend(v); }} className={`flex flex-col gap-2 ${theme.dark ? "[&_label]:text-white/80" : ""}`}>
      <DobInput idPrefix={`c-${q.id}`} value={value} minAge={q.minAge} maxAge={q.maxAge} onChange={setV} />
      <div className="flex justify-end"><SendButton ok={!!v} theme={theme} disabled={disabled} onClick={() => v && onSend(v)} label="Send date" /></div>
    </form>
  );
}

/** A free-text reply (used for a first name). */
export function TextReply({ theme, label, placeholder, autoComplete, onSend, onSkip, clean }: {
  theme: ChatTheme; label: string; placeholder: string; autoComplete?: string; onSend: (v: string) => void; onSkip?: () => void; clean: (raw: string) => string;
}) {
  const [raw, setRaw] = useState("");
  const v = clean(raw);
  const focus = useFocus<HTMLInputElement>();
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (v) onSend(v); }} className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="c-text">{label}</label>
        <input ref={focus} id="c-text" autoComplete={autoComplete} autoCapitalize="words" maxLength={40} className={`${inputCls} h-[52px] text-[15px] ${theme.dark ? "border-white/15 bg-white/5 text-white placeholder:text-white/40" : ""}`}
          placeholder={placeholder} value={raw} onChange={(e) => setRaw(e.target.value)} />
        <SendButton ok={!!v} theme={theme} onClick={() => v && onSend(v)} />
      </div>
      {onSkip && <button type="button" onClick={onSkip} className={`self-center px-4 py-1.5 text-[13px] font-semibold ${theme.dark ? "text-white/70" : "text-muted"} hover:underline`}>Skip</button>}
    </form>
  );
}
