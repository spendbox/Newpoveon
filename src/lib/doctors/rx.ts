/**
 * Reads a doctor's prescription as they'd write it on paper, one medicine per line, and says it in
 * plain English for the patient. "Amoxicillin 500mg po tds x 5/7" → "Amoxicillin 500mg: by mouth,
 * three times a day, for 5 days". Pure (no database), so it can be tested and used on the page as they type.
 */
export interface RxLine {
  /** The line as the doctor wrote it. */
  raw: string;
  drug: string;
  /** Strength, for example "500mg" or "5mg/5ml". */
  strength: string;
  /** How much each time, for example "2 tablets" or "10ml". */
  dose: string;
  route: string;
  /** How often, in plain words. */
  often: string;
  /** Before or after food, morning or night. */
  timing: string;
  /** How long, in plain words ("for 5 days"). */
  duration: string;
  /** Words we didn't read, kept as the doctor wrote them. */
  extra: string;
  /** The whole line in plain English. */
  plain: string;
  /** Things worth a second look (shown to the doctor only). */
  check: string[];
}

const FREQ: Record<string, string> = {
  od: "once a day", qd: "once a day", daily: "once a day", "o.d": "once a day", "o.d.": "once a day",
  bd: "twice a day", bid: "twice a day", "b.d": "twice a day", "b.d.": "twice a day", "b.i.d": "twice a day", "12hrly": "every 12 hours",
  tds: "three times a day", tid: "three times a day", "t.d.s": "three times a day", "t.d.s.": "three times a day", "t.i.d": "three times a day", "8hrly": "every 8 hours",
  qds: "four times a day", qid: "four times a day", "q.d.s": "four times a day", "q.i.d": "four times a day", "6hrly": "every 6 hours",
  nocte: "at night", on: "at night", hs: "at bedtime",
  mane: "in the morning", om: "in the morning",
  prn: "only when needed", sos: "only when needed",
  stat: "one dose straight away",
  weekly: "once a week", eod: "every other day", alt: "every other day",
};
const ROUTE: Record<string, string> = {
  po: "by mouth", oral: "by mouth", orally: "by mouth",
  im: "as an injection into the muscle", iv: "into a vein (drip or injection)", sc: "as an injection under the skin", sl: "under the tongue",
  pr: "into the back passage", pv: "into the vagina", top: "on the skin", topical: "on the skin", inh: "breathed in (inhaler)", neb: "through a nebuliser",
};
const TIMING: Record<string, string> = { ac: "before food", pc: "after food", cc: "with food" };
const UNITS: Record<string, [string, string]> = {
  tab: ["tablet", "tablets"], tabs: ["tablet", "tablets"], tablet: ["tablet", "tablets"], tablets: ["tablet", "tablets"],
  cap: ["capsule", "capsules"], caps: ["capsule", "capsules"], capsule: ["capsule", "capsules"], capsules: ["capsule", "capsules"],
  puff: ["puff", "puffs"], puffs: ["puff", "puffs"], drop: ["drop", "drops"], drops: ["drop", "drops"],
  sachet: ["sachet", "sachets"], sachets: ["sachet", "sachets"], amp: ["ampoule", "ampoules"], vial: ["vial", "vials"],
  tsp: ["teaspoon (5ml)", "teaspoons (5ml each)"], spoon: ["teaspoon (5ml)", "teaspoons (5ml each)"],
};
const NUM_WORD: Record<string, string> = { "½": "half a", "1/2": "half a" };
/** "Tab Paracetamol", "Cap Omeprazole", "Syr Amoxicillin": the form written before the name. */
const FORM: Record<string, string> = {
  tab: "tablet", tabs: "tablet", tablet: "tablet", tablets: "tablet", cap: "capsule", caps: "capsule", capsule: "capsule", capsules: "capsule",
  syr: "syrup", syrup: "syrup", susp: "suspension", suspension: "suspension", inj: "injection", injection: "injection", supp: "suppository", cream: "cream", oint: "ointment", gel: "gel",
};
/** Forms that are swallowed: when no route is written, these are taken by mouth. */
const SWALLOWED = /^(tablets?|capsules?|syrup|suspension|sachets?|teaspoons?)/;
/** Plain-English ways of saying how often, turned into the usual shorthand before reading. */
const WORDS: [RegExp, string][] = [
  [/\b(once|one time|1 time|1x)\s+(daily|a day|per day|each day)\b/gi, " od "],
  [/\b(twice|two times|2 times|2x)\s+(daily|a day|per day|each day)\b/gi, " bd "],
  [/\b(three times|thrice|3 times|3x)\s+(daily|a day|per day|each day)\b/gi, " tds "],
  [/\b(four times|4 times|4x)\s+(daily|a day|per day|each day)\b/gi, " qds "],
  [/\bevery\s+(\d{1,2})\s*(hours?|hrs?|h)\b/gi, " q$1h "],
  [/\b(at night|at bedtime|before bed)\b/gi, " nocte "],
  [/\b(in the morning|every morning)\b/gi, " mane "],
  [/\b(when needed|as needed|when required|as required|if needed)\b/gi, " prn "],
  [/\b(before (meals|food|eating))\b/gi, " ac "],
  [/\b(after (meals|food|eating))\b/gi, " pc "],
  [/\b(with (meals|food))\b/gi, " cc "],
  [/\bby mouth\b/gi, " po "],
];

const STRENGTH = /^\d+(\.\d+)?(mg|g|mcg|µg|ug|ml|mls|iu|units?|%)?(\/\d+(\.\d+)?)?(mg|g|mcg|ml|mls|iu|%)(\/\d+(\.\d+)?(mg|g|ml|mls))?$/i;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** "5/7" → 5 days, "2/52" → 2 weeks, "3/12" → 3 months. */
function slashDuration(t: string): string | null {
  const m = /^(?:x)?(\d{1,3})\/(7|52|12)$/i.exec(t);
  if (!m) return null;
  const n = Number(m[1]);
  return m[2] === "7" ? plural(n, "day") : m[2] === "52" ? plural(n, "week") : plural(n, "month");
}
/** "5d", "5days", "1wk", "2wks", "3mo". */
function wordDuration(n: number, unit: string): string | null {
  const u = unit.toLowerCase();
  if (/^d(ays?)?$/.test(u)) return plural(n, "day");
  if (/^(w|wks?|weeks?)$/.test(u)) return plural(n, "week");
  if (/^(mo|mths?|months?)$/.test(u)) return plural(n, "month");
  return null;
}

export function parseRxLine(rawLine: string): RxLine | null {
  const raw = rawLine.replace(/\s+/g, " ").trim();
  // Numbering or bullets at the start ("1.", "2)", "-", "•").
  let line = raw.replace(/^(\d{1,2}[.)]|[-*•])\s*/, "").replace(/^rx[:\s]+/i, "").trim();
  if (!line) return null;
  for (const [re, short] of WORDS) line = line.replace(re, short);
  line = line.replace(/\s+/g, " ").trim();
  // The form written first ("Tab Paracetamol ..."): kept aside, so the name is just the medicine.
  let form = "";
  const fm = /^([A-Za-z]+)\.?\s+(?=[A-Za-z])/.exec(line);
  if (fm && FORM[fm[1].toLowerCase()] && line.slice(fm[0].length).trim()) { form = FORM[fm[1].toLowerCase()]; line = line.slice(fm[0].length); }
  // Split numbers stuck to words the way doctors write them: "x5/7" stays, "1tab" → "1 tab", "q6h" stays.
  const toks = line.replace(/,/g, " ").replace(/(\d)(tabs?|caps?|puffs?|drops?|sachets?)\b/gi, "$1 $2").split(" ").filter(Boolean);

  let drugEnd = -1;
  let strength = "", dose = "", route = "", timing = "", duration = "";
  const often: string[] = [];
  const extra: string[] = [];
  const check: string[] = [];
  let i = 0;
  const known = (t: string) => {
    const k = t.toLowerCase().replace(/[.:;]+$/, "");
    return STRENGTH.test(k) || k in UNITS || k in FREQ || k in ROUTE || k in TIMING || /^q\d{1,2}h(rs?)?$/.test(k) || /^\d{1,2}hrly$/.test(k) || !!slashDuration(k) || /^x\d/.test(k) || k === "x" || k === "for";
  };
  // The drug name: the words before the first thing we recognise (at least one word).
  while (i < toks.length && (i === 0 || !known(toks[i])) && !(/^\d/.test(toks[i]) && i > 0)) i++;
  drugEnd = i;
  const drug = toks.slice(0, drugEnd).join(" ").replace(/^./, (c) => c.toUpperCase());

  for (; i < toks.length; i++) {
    const t = toks[i];
    const k = t.toLowerCase().replace(/[.:;]+$/, "");
    const next = toks[i + 1]?.toLowerCase().replace(/[.:;]+$/, "") ?? "";
    if (STRENGTH.test(k)) {
      // A strength right after the name, or a volume dose like "10ml" after the strength.
      if (!strength) strength = t.replace(/mls$/i, "ml");
      else if (!dose) dose = t.replace(/mls$/i, "ml");
      else extra.push(t);
      continue;
    }
    if (/^(\d+(\.\d+)?|½|1\/2)$/.test(k) && UNITS[next]) {
      const n = Number(k);
      dose = NUM_WORD[k] ? `${NUM_WORD[k]} ${UNITS[next][0]}` : n === 1 ? `1 ${UNITS[next][0]}` : `${k} ${UNITS[next][1]}`;
      i++;
      continue;
    }
    if (UNITS[k] && /^(\d+(\.\d+)?|½|1\/2)$/.test(next)) {
      // "tab 1", "caps 2": the form before the number.
      const n = Number(next);
      dose = NUM_WORD[next] ? `${NUM_WORD[next]} ${UNITS[k][0]}` : n === 1 ? `1 ${UNITS[k][0]}` : `${next} ${UNITS[k][1]}`;
      i++;
      continue;
    }
    if (k in FREQ) { const f = FREQ[k]; if (!often.includes(f)) often.push(f); continue; }
    let m = /^q(\d{1,2})h(rs?)?$/.exec(k) ?? /^(\d{1,2})hrly$/.exec(k);
    if (m) { often.push(`every ${m[1]} hours`); continue; }
    if (k in ROUTE) { route = ROUTE[k]; continue; }
    if (k in TIMING) { timing = TIMING[k]; continue; }
    const sd = slashDuration(k);
    if (sd) { duration = sd; continue; }
    if (k === "x" || k === "for") {
      // "x 5 days", "for 2 weeks", "x 5/7"
      const nd = slashDuration(next);
      if (nd) { duration = nd; i++; continue; }
      if (/^\d{1,3}$/.test(next)) {
        const wd = wordDuration(Number(next), toks[i + 2] ?? "");
        if (wd) { duration = wd; i += 2; continue; }
      }
      continue;
    }
    m = /^x?(\d{1,3})(d|days?|wks?|w|weeks?|mo|mths?|months?)$/.exec(k);
    if (m) { const wd = wordDuration(Number(m[1]), m[2]); if (wd) { duration = wd; continue; } }
    if (/^\d{1,3}$/.test(k)) {
      const wd = wordDuration(Number(k), next);
      if (wd) { duration = wd; i++; continue; }
    }
    extra.push(t);
  }

  if (!drug) return null;
  // Tablets, capsules and syrups are swallowed: say so when the route isn't written.
  if (!route && (SWALLOWED.test(form) || SWALLOWED.test(dose.replace(/^[\d.]+\s|^half an?\s/, "")) || (form === "" && /ml$/i.test(dose) && /\/\d*(ml)$/i.test(strength)))) route = "by mouth";
  if (!route && /puffs?$/.test(dose)) route = ROUTE.inh;
  if (!often.length) check.push("How often isn't clear (for example od, bd, tds, nocte, prn).");
  if (!duration && !often.includes("one dose straight away")) check.push("No length of course (for example 5/7 for five days).");
  if (/^\d/.test(drug)) check.push("The line should start with the medicine's name.");

  const parts = [dose && `take ${dose}`, route, often.join(", "), timing, duration && `for ${duration}`].filter(Boolean);
  const plainBody = parts.join(", ");
  const plain = `${drug}${strength ? ` ${strength}` : ""}${plainBody ? `: ${plainBody.replace(/^./, (c) => c.toUpperCase())}` : ""}${extra.length ? ` (${extra.join(" ")})` : ""}`;
  return { raw, drug, strength, dose, route, often: often.join(", "), timing, duration: duration ? `for ${duration}` : "", extra: extra.join(" "), plain, check };
}

/** Every line of a prescription, blank lines skipped. At most 20 medicines. */
export function parseRx(text: string): RxLine[] {
  return String(text ?? "").split(/\r?\n/).map(parseRxLine).filter((x): x is RxLine => !!x).slice(0, 20);
}
