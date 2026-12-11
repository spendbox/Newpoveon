/**
 * Tinnitus Relief: a 6-week CBT programme for tinnitus (ringing, buzzing or hissing in the ears).
 * CBT is the treatment with the best evidence for how much tinnitus bothers people (NICE NG155,
 * 2020; Cochrane review, Fuller 2020). Internet CBT works too (Beukes 2018).
 *
 * The "bother check" is our own short check (5 questions, 0 to 10 each), not a licensed scale.
 */

export const CHECK = [
  { id: "loud", q: "How loud is your tinnitus, most of the time?", low: "Very quiet", high: "Very loud" },
  { id: "bother", q: "How much does it bother or upset you?", low: "Not at all", high: "All the time" },
  { id: "sleep", q: "How much does it get in the way of your sleep?", low: "Not at all", high: "Every night" },
  { id: "focus", q: "How much does it make it hard to concentrate?", low: "Not at all", high: "All the time" },
  { id: "worry", q: "How much does it make you worried, low or irritable?", low: "Not at all", high: "All the time" },
] as const;
export type CheckId = (typeof CHECK)[number]["id"];

/** 0 to 100: the average of the five answers, times ten. */
export function botherScore(a: Partial<Record<CheckId, number>>): number {
  const vals = CHECK.map((c) => Math.max(0, Math.min(10, a[c.id] ?? 0)));
  return Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 10);
}

export type Band = "low" | "some" | "high";
export function botherBand(score: number): Band {
  return score < 30 ? "low" : score < 60 ? "some" : "high";
}
export const BAND_TEXT: Record<Band, { word: string; tone: "good" | "check" | "act"; line: string }> = {
  low: { word: "Bothers you a little", tone: "good", line: "Good news: you're already coping well. This plan helps keep it that way." },
  some: { word: "Bothers you quite a lot", tone: "check", line: "This plan is made for you. Most people feel a real difference in 6 weeks." },
  high: { word: "Bothers you a lot", tone: "act", line: "This is hard, and you don't have to put up with it. Use this plan, and see a doctor or hearing specialist too." },
};

/** Signs that need a doctor before (or alongside) self-help. */
export const RED_FLAGS = [
  { id: "sudden", label: "Sudden hearing loss, in the last few days", urgent: true },
  { id: "pulse", label: "It pulses in time with my heartbeat" },
  { id: "one", label: "It's only in one ear" },
  { id: "dizzy", label: "Dizziness or the room spinning" },
  { id: "face", label: "Weakness or numbness in my face" },
  { id: "injury", label: "It started after a head injury" },
  { id: "pain", label: "Ear pain, or fluid coming from the ear" },
] as const;
export type FlagId = (typeof RED_FLAGS)[number]["id"];

export function flagAdvice(flags: FlagId[]): { level: "none" | "soon" | "urgent"; text: string } {
  if (flags.includes("sudden") || flags.includes("face")) return { level: "urgent", text: "Please see a doctor today. Sudden hearing loss is an emergency: treatment works best within 3 days. You can still use the calming sounds while you wait." };
  if (flags.length) return { level: "soon", text: "Please see a doctor or ear specialist in the next few weeks to check the cause. You can start this plan now; it helps whatever the cause." };
  return { level: "none", text: "" };
}

export interface Week { title: string; lesson: string; practice: string }
export const WEEKS: Week[] = [
  { title: "Understand it", practice: "Play a calming sound at the 'mixing point' for at least an hour a day.",
    lesson: "Tinnitus is very common, and it's rarely a sign of anything dangerous. The sound comes from your brain turning up the volume when your ears send it less. When the brain treats the sound as a threat, it listens harder, and the sound seems louder. The goal isn't silence. It's teaching your brain the sound is not important, so it fades into the background, like a fan you stop noticing." },
  { title: "Relax your body", practice: "Do the 3-minute slow breathing once or twice a day.",
    lesson: "Stress makes tinnitus louder, and loud tinnitus makes you stressed. Relaxing your body breaks that circle. Slow breathing, about 6 breaths a minute, calms your nervous system. Practise when you're calm, so it works when you're not." },
  { title: "Catch the thoughts", practice: "When the tinnitus bothers you, catch the thought and write a kinder, truer one.",
    lesson: "It's often not the sound that upsets us, but what we tell ourselves about it: 'It will never stop', 'I can't cope', 'I'll never sleep'. These thoughts turn up the alarm. Catching them and answering back with something more balanced turns the alarm down." },
  { title: "Move your attention", practice: "Do the 2-minute attention exercise once a day.",
    lesson: "Your attention is like a torch. Tinnitus pulls the torch onto itself. This week you'll practise moving it: to a sound you choose, to your breath, to your body, and back. Each time you move it, your brain learns the tinnitus isn't important." },
  { title: "Sleep with it", practice: "Use a quiet sound at night with the sleep timer, and follow the sleep tips.",
    lesson: "Tinnitus often seems loudest at night, because the room is quiet. A soft sound in the background helps. Going to bed only when sleepy, and getting up if you've been awake for a long time, keeps your bed for sleep, not for listening." },
  { title: "Keep going", practice: "Write your plan for bad days, so you know what to do.",
    lesson: "Tinnitus can have good and bad days: after a cold, a loud place, or a stressful week. That's normal and it passes. Your plan for bad days reminds you what works for you." },
];

export const THOUGHTS = [
  { worry: "It will never stop.", better: "It may not go away, but most people find it bothers them much less over time. My brain can learn to ignore it." },
  { worry: "I can't cope with this.", better: "I've coped every day so far. I have tools now: sounds, breathing and moving my attention." },
  { worry: "I'll never sleep tonight.", better: "A soft sound helps. Even if I sleep less tonight, my body will catch up." },
  { worry: "It's getting louder. Something is wrong.", better: "It seems louder when I'm stressed or it's quiet. That doesn't mean my ears are worse." },
  { worry: "Everyone else has peace and quiet.", better: "About 1 in 7 adults has tinnitus. I'm not alone, and many live well with it." },
] as const;

export const SLEEP_TIPS = [
  "Play a soft sound at night, a little quieter than your tinnitus",
  "Go to bed only when you feel sleepy",
  "If you've been awake for about 20 minutes, get up and do something calm",
  "Get up at the same time every day",
  "No caffeine after 2pm",
  "Do the slow breathing in bed",
];

export const BAD_DAY_HELPS = ["Play a calming sound", "Slow breathing", "Move my attention", "Go for a walk", "Talk to someone", "Read my kinder thoughts", "Do something absorbing", "Avoid very quiet rooms"];
export const BAD_DAY_TRIGGERS = ["Stress", "Poor sleep", "Loud places", "A cold or blocked ears", "Too much caffeine", "Very quiet rooms", "Being tired", "Worrying about it"];

/** Which week of the 6 they're in (0 to 5), from their start day. */
export function weekOf(daysSinceStart: number) {
  return Math.max(0, Math.min(5, Math.floor(daysSinceStart / 7)));
}
