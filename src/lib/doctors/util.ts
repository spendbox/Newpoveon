/** Small checks for the doctor feature that need no database (so they can be tested). */
export const DOCTOR_AGREEMENT_VERSION = "2026-12-d1";

export const KIND_LABEL: Record<string, string> = { complaint: "Complaint", question: "Question", appointment: "Appointment request", note: "Doctor's note", nudge: "Message from your doctor", request: "Health check requested" };

/** Words that suggest an emergency. We show the emergency notice and flag the message as urgent. */
const URGENT = [
  /chest (pain|tight|pressure)/i, /can'?t breathe|cannot breathe|difficulty breathing|short(ness)? of breath/i, /faint(ed|ing)?|collaps|unconscious|passed out/i,
  /stroke|face (is )?droop|slurred|weakness (on|in) one side/i, /severe (headache|bleeding|pain)/i, /seizure|convuls/i, /suicid|kill myself|end(ing)? my life|self[- ]harm/i,
  /vomit(ing)? blood|coughing (up )?blood|blood in (stool|urine)/i,
];
export const looksUrgent = (text: string) => URGENT.some((r) => r.test(text));

export const cleanBody = (s: unknown, max = 2000) => String(s ?? "").replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").trim().slice(0, max);
export const cleanFee = (s: unknown): number | null => { const n = Math.round(Number(String(s ?? "").replace(/[^\d.]/g, ""))); return Number.isFinite(n) && n > 0 && n <= 5_000_000 ? n : null; };

export const DOCTOR_AGREEMENT: { title: string; points: string[] }[] = [
  { title: "What joining means", points: [
    "You are joining as a patient of this doctor on Poveon. You can type your complaints and questions to them, and they can write you notes and advice.",
    "Your health data belongs to you. You decide what your doctor can see.",
  ] },
  { title: "What your doctor sees", points: [
    "Your name and email, and what you type to them.",
    "Your health check results, only if you choose to share them. It is free to share, and you can switch it off at any time.",
    "Never your raw answers, and never anything you have not chosen to share.",
  ] },
  { title: "What your doctor writes", points: [
    "Notes and advice, including what they think may be going on. This is guidance from a doctor who has not examined you in person. It does not replace a visit.",
    "The doctor keeps their own notes as part of their records. You can always see them.",
  ] },
  { title: "You are in charge", points: [
    "You can stop sharing your health check, or leave this doctor, at any time. They will no longer see anything new.",
    "You can see when your doctor last looked at your results.",
  ] },
  { title: "Emergencies", points: [
    "Your doctor will not always answer straight away. If you are very unwell, call 112 or go to the nearest hospital. Do not wait for a reply here.",
  ] },
];
export const DOCTOR_AGREE_LABEL = (doctor: string) => `I have read this. I agree to join ${doctor} as their patient.`;

/** A web-address-friendly name: "Dr. Ada Obi" becomes "dr-ada-obi". */
export function slugify(name: string): string {
  const s = name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return s.startsWith("dr-") ? s : `dr-${s || "doctor"}`;
}
export const SLUG_OK = /^[a-z0-9][a-z0-9-]{2,50}$/;

/** What Poveon keeps from a payment, in the same unit as the amount (kobo). */
export const platformShare = (amountKobo: number, percent: number) => Math.round((amountKobo * Math.min(50, Math.max(0, percent))) / 100);

export const cleanLine = (s: unknown, max = 80) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);
