/** Pure helpers for Dr Pove calls (no database), so they can be tested. */
export type Role = "user" | "assistant";
export interface Turn { role: Role; text: string; at: string }
export type SeeDoctor = "emergency" | "soon" | "routine" | "not_needed";

export interface Summary {
  headline: string;
  told_me: string[];
  may_be: string[];
  can_do: string[];
  warning_signs: string[];
  /** Tests a doctor may consider (older calls don't have this). */
  tests?: string[];
  see_doctor: SeeDoctor;
  see_doctor_reason: string;
  questions_for_doctor: string[];
}

export const SEE_DOCTOR: Record<SeeDoctor, { label: string; tone: "act" | "check" | "good" }> = {
  emergency: { label: "Get help now: call 112 or go to the nearest hospital", tone: "act" },
  soon: { label: "See a doctor urgently: today or within a day", tone: "check" },
  routine: { label: "Book a routine visit with a doctor", tone: "check" },
  not_needed: { label: "No doctor visit needed right now, if things stay as they are", tone: "good" },
};

export const POVE_GREETING = "Hello, I'm Dr Pove, an AI doctor model, trained to take your history and give you health guidance. I'm not a human doctor and I can't examine you, so I'll tell you if you need to see one. Our calls help me keep improving. If this is an emergency, hang up and call 112 now. What's bothering you today? Or ask me about your health check.";

/** Short sounds Dr Pove makes the moment someone stops talking, so the call never feels silent while he thinks. */
export const POVE_ACKS = ["Okay.", "Mm-hmm.", "I see.", "Alright.", "Right."] as const;

/** How Dr Pove's voice should say things: 112 is "one one two", Poveon is "Pov-eon". */
export const forSpeech = (t: string) => t.replace(/\b112\b/g, "one-one-two").replace(/Poveon/g, "Pov-eon");

export const MAX_TURNS = 60;
export const cleanUtterance = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 1200);

/** Seconds left, counting a short grace period at the end so a reply in progress isn't cut off. */
export function secondsLeft(startedAt: string | null, minutes: number, now = Date.now()): number {
  if (!startedAt) return minutes * 60;
  return Math.max(0, Math.round((new Date(startedAt).getTime() + minutes * 60_000 - now) / 1000));
}
export const expired = (startedAt: string | null, minutes: number, now = Date.now()) => !!startedAt && now > new Date(startedAt).getTime() + minutes * 60_000 + 60_000;

export const asSummary = (x: unknown): Summary | null => {
  const s = x as Summary | null;
  return s && typeof s === "object" && typeof s.headline === "string" && Array.isArray(s.told_me) ? s : null;
};

/** Take whole sentences off the front of `buf` (the rest is still arriving). With `all`, take everything. Exported for tests. */
export function takeSentences(buf: string, all = false): { out: string[]; rest: string } {
  const out: string[] = [];
  let rest = buf;
  // A sentence ends at . ! ? or … followed by a space and more words. One-word bits ("Okay.") join the next.
  const ends = /[.!?…]\s+(?=\S)/g;
  let from = 0, m: RegExpExecArray | null;
  while ((m = ends.exec(rest))) {
    const piece = rest.slice(from, m.index + 1).trim();
    if (piece.split(/\s+/).length < 2) continue;
    out.push(piece);
    from = m.index + m[0].length;
  }
  rest = rest.slice(from);
  if (all && rest.trim()) { out.push(rest.trim()); rest = ""; }
  return { out, rest };
}
