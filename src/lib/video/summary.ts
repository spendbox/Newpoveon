/**
 * Builds a person's results summary video from their results, using only the pre-written lines
 * in lines.ts. Same results, same video. Says "you", never a name.
 */
import type { ResultCard, Results } from "../scoring/results";
import { NUMBER_MAX, NUMBER_MIN, SUMMARY_LINES, numberKey, type SummaryKey } from "./lines";
import { clip, layout, type Clip, type Line, type Timeline } from "./timeline";

const say = (k: SummaryKey): Clip => clip("summary", k, SUMMARY_LINES[k]);
const num = (n: number): Clip => (n >= NUMBER_MIN && n <= NUMBER_MAX ? clip("summary", numberKey(n), String(n)) : { src: null, dur: 0.6 });
const text = (k: SummaryKey) => SUMMARY_LINES[k];

/** Most important first, for choosing which results to talk about. */
const IMPORTANCE: ResultCard["id"][] = ["heart", "bp", "diabetes", "smoking", "mood", "anxiety", "wellbeing", "alcohol", "sleep", "kidney", "body", "activity"];

/** Which line describes a result that needs a look, or null if there's nothing to say. */
export function lineFor(c: ResultCard): SummaryKey | null {
  if (c.status === "good") return null;
  switch (c.id) {
    case "heart": return c.value === "Keep up reviews" ? "heart-history" : c.value === "Needs a BP reading" ? "heart-needbp" : c.status === "act" ? "heart-act" : "heart-check";
    case "bp": return c.status === "act" ? "bp-act" : "bp-check";
    case "diabetes": return c.value === "Diagnosed" ? "diabetes-diagnosed" : c.status === "act" ? "diabetes-act" : "diabetes-check";
    case "kidney": return c.value === "Kidney disease" ? "kidney-disease" : "kidney-check";
    case "body": return c.status === "act" ? "body-act" : "body-check";
    case "sleep": return /high/i.test(c.value) ? "sleep-act" : /medium/i.test(c.value) ? "sleep-apnoea-medium" : "sleep-check";
    case "mood": return c.status === "act" ? "mood-act" : "mood-check";
    case "anxiety": return c.status === "act" ? "anxiety-act" : "anxiety-check";
    case "wellbeing": return c.status === "act" ? "wellbeing-act" : "wellbeing-check";
    case "alcohol": return "alcohol-check";
    case "smoking": return "smoking-act";
    case "activity": return "activity-check";
  }
}

export type SummaryItem = { card: ResultCard; key: SummaryKey };
export type SummaryPlan = {
  timeline: Timeline;
  heart: { value: number; kind: "exact" | "below" | "above"; age: number } | null;
  good: number;
  look: number;
  items: SummaryItem[];
  due: { title: string; urgent: boolean }[];
  dueCount: number;
  support: boolean;
};

export function buildSummary(r: Results): SummaryPlan {
  const lines: Line[] = [{ scene: "intro", text: text("intro"), clips: [say("intro")] }];

  // Heart age
  let heart: SummaryPlan["heart"] = null;
  if (r.heart) {
    const ha = r.heart.heartAge;
    heart = { value: ha.value, kind: ha.kind, age: r.age };
    const lead: SummaryKey = ha.kind === "below" ? "heart-under" : ha.kind === "above" ? "heart-over" : "heart-is";
    lines.push({ scene: "heart", text: `${text(lead)} ${ha.value}.`, clips: [say(lead), num(ha.value)] });
    const diff = ha.value - r.age;
    const rel: SummaryKey = ha.kind === "below" ? "heart-younger" : ha.kind === "above" ? "heart-older" : diff > 0 ? "heart-older" : diff < 0 ? "heart-younger" : "heart-same";
    lines.push({ scene: "heart", text: text(rel), clips: [say(rel)] });
  }

  // How many look good, and how many need a look
  const good = r.cards.filter((c) => c.status === "good").length;
  const look = r.cards.length - good;
  if (look === 0) {
    lines.push({ scene: "tally", text: text("all-good"), clips: [say("all-good")] });
  } else {
    if (good > 0) {
      const k: SummaryKey = good === 1 ? "good-one" : "good-many";
      lines.push({ scene: "tally", text: `${good} ${text(k)}`, clips: [num(good), say(k)] });
    }
    if (look === 1) lines.push({ scene: "tally", text: text("look-one"), clips: [say("look-one")] });
    else lines.push({ scene: "tally", text: `${good > 0 ? "And " : ""}${look} ${text("look-many")}`, clips: [...(good > 0 ? [say("look-and")] : []), num(look), say("look-many")] });
  }

  // Up to three results that need a look, most important first. If someone may be at risk,
  // mood results are replaced by a gentle pointer to the support on the page.
  const sensitiveMind = new Set<ResultCard["id"]>(["mood", "anxiety", "wellbeing"]);
  const ranked = r.cards
    .filter((c) => c.status !== "good" && !(r.selfHarmFlag && sensitiveMind.has(c.id)))
    .sort((a, b) => (a.status === b.status ? 0 : a.status === "act" ? -1 : 1) || IMPORTANCE.indexOf(a.id) - IMPORTANCE.indexOf(b.id))
    .map((card) => ({ card, key: lineFor(card) }))
    .filter((x): x is SummaryItem => !!x.key);
  const items = ranked.slice(0, 3);
  items.forEach((it) => lines.push({ scene: `item-${it.card.id}`, text: text(it.key), clips: [say(it.key)] }));
  if (ranked.length > items.length) lines.push({ scene: `item-${items[items.length - 1].card.id}`, text: text("rest-below"), clips: [say("rest-below")] });
  if (r.selfHarmFlag) lines.push({ scene: "support", text: text("support"), clips: [say("support")] });

  // Check-ups due
  const open = r.reminders.filter((x) => !x.done).sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent));
  const dueCount = open.length;
  if (dueCount === 0) lines.push({ scene: "due", text: text("due-none"), clips: [say("due-none")] });
  else if (dueCount === 1) lines.push({ scene: "due", text: text("due-one"), clips: [say("due-one")] });
  else lines.push({ scene: "due", text: `${text("due-many-a")} ${dueCount} ${text("due-many-b")}`, clips: [say("due-many-a"), num(dueCount), say("due-many-b")] });
  if (open.some((x) => x.urgent)) lines.push({ scene: "due", text: text("due-urgent"), clips: [say("due-urgent")] });

  lines.push({ scene: "plan", text: text("plan"), clips: [say("plan")] });
  lines.push({ scene: "outro", text: text("outro"), clips: [say("outro")] });

  return {
    timeline: layout(lines, { tail: 2.2 }),
    heart, good, look, items, support: r.selfHarmFlag,
    due: open.slice(0, 3).map((x) => ({ title: x.title, urgent: !!x.urgent })), dueCount,
  };
}
