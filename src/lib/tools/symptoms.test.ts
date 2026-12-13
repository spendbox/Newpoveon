import { describe, expect, it } from "vitest";
import { SYMPTOMS, findSymptoms, liveAnswers, questionsFor, screenResult, symptomById, triage, type Ctx, type Answers, type Level } from "./symptoms";

const adult: Ctx = { band: "adult", sex: "male", pregnant: false, conds: [] };
const run = (id: string, a: Answers, c: Ctx = adult): Level => triage(symptomById(id)!, a, c).level;
const mild: Answers = { dur: "days", sev: "mild" };
const rank = (l: Level) => ["home", "soon", "today", "emergency"].indexOf(l);

describe("symptom check: safety screen", () => {
  it("any emergency sign means emergency", () => expect(screenResult(["breath"])?.level).toBe("emergency"));
  it("none means carry on", () => expect(screenResult([])).toBeNull());
  it("self-harm gets its own, kinder steps", () => expect(screenResult(["harm"])?.now[0]).toMatch(/not alone/));
});

describe("symptom check: red flags", () => {
  it("worst-ever headache is an emergency", () => expect(run("headache", { ...mild, thunder: "yes" })).toBe("emergency"));
  it("fever + stiff neck in a headache is an emergency", () => expect(run("headache", { ...mild, stiff: "yes", fever: "yes" })).toBe("emergency"));
  it("chest pressure with sweating is an emergency", () => expect(run("chest", { ...mild, crush: "yes", sweat: "yes" })).toBe("emergency"));
  it("a fever in a baby under 3 months is an emergency", () => expect(run("fever", mild, { ...adult, band: "baby" })).toBe("emergency"));
  it("fever in sickle cell disease is an emergency", () => expect(run("fever", { ...mild, temp: "mid" }, { ...adult, conds: ["sickle"] })).toBe("emergency"));
  it("back pain with leg weakness is an emergency", () => expect(run("back", { ...mild, legweak: "yes" })).toBe("emergency"));
  it("can't pass urine is an emergency", () => expect(run("urine", { ...mild, stuck: "yes" })).toBe("emergency"));
  it("swollen face with trouble breathing, in a rash, is an emergency", () => expect(run("rash", { ...mild, swell: "yes" })).toBe("emergency"));
  it("thoughts of self-harm is an emergency", () => expect(run("mood", { ...mild, harm: "yes" })).toBe("emergency"));
  it("severe symptoms are at least 'today'", () => expect(rank(run("cough", { dur: "days", sev: "severe" }))).toBeGreaterThanOrEqual(rank("today")));
  it("more than 2 weeks is at least 'soon'", () => expect(rank(run("rash", { dur: "long", sev: "mild" }))).toBeGreaterThanOrEqual(rank("soon")));
});

describe("symptom check: low risk gets home care", () => {
  it("a mild tension headache", () => expect(run("headache", { ...mild, thunder: "no", stiff: "no", vision: "no", head: "no", fever: "no", bp: "ok" })).toBe("home"));
  it("a mild cold", () => expect(run("cough", { ...mild, choke: "no", fast: "no", sob: "no", blood: "no", fever: "no", phlegm: "no" })).toBe("home"));
  it("fever always asks for a malaria test", () => expect(rank(run("fever", { ...mild, temp: "low", stiff: "no", spots: "no", drink: "no", also: "none" }))).toBeGreaterThanOrEqual(rank("soon")));
});

describe("symptom check: how it behaves", () => {
  it("the more worrying answer never lowers the level", () => {
    for (const s of SYMPTOMS) {
      const yes: Answers = { dur: "days", sev: "mild" };
      for (const q of s.qs) if (q.options.length === 2 && q.options[0].v === "yes") yes[q.id] = "no";
      const base = rank(triage(s, yes, adult).level);
      for (const q of s.qs) {
        // "Burning after meals" is the one reassuring answer: it can lower chest pain to home care.
        if (q.options.length !== 2 || q.options[0].v !== "yes" || (s.id === "chest" && q.id === "burn")) continue;
        const worse = rank(triage(s, { ...yes, [q.id]: "yes" }, adult).level);
        expect(worse, `${s.id}.${q.id}`).toBeGreaterThanOrEqual(base);
      }
    }
  });
  it("every symptom has questions, causes, warnings and things to tell the doctor", () => {
    expect(SYMPTOMS.length).toBe(15);
    for (const s of SYMPTOMS) {
      expect(s.qs.length).toBeGreaterThanOrEqual(4);
      expect(s.causes.length).toBeGreaterThanOrEqual(4);
      expect(s.watch.length).toBeGreaterThanOrEqual(3);
      expect(s.home.length).toBeGreaterThanOrEqual(3);
      expect(s.tell.length).toBeGreaterThanOrEqual(3);
      expect(new Set(s.qs.map((q) => q.id)).size).toBe(s.qs.length);
    }
  });
  it("every symptom gives a result with causes even with no answers beyond the basics", () => {
    for (const s of SYMPTOMS) { const r = triage(s, mild, adult); expect(r.causes.length, s.id).toBeGreaterThan(0); expect(r.now.length).toBeGreaterThan(0); }
  });
  it("answers to questions no longer asked are ignored", () => {
    const s = symptomById("headache")!;
    // "vomit" is only asked after a head injury; a stale "yes" must not count.
    const a = { ...mild, head: "no", vomit: "yes" };
    expect(liveAnswers(s, a, adult).vomit).toBeUndefined();
    expect(triage(s, a, adult).level).not.toBe("emergency");
  });
  it("pregnancy questions only appear when pregnancy is possible", () => {
    const s = symptomById("stomach")!;
    expect(questionsFor(s, {}, adult).some((q) => q.id === "bleed")).toBe(false);
    expect(questionsFor(s, {}, { ...adult, sex: "female", pregnant: true }).some((q) => q.id === "bleed")).toBe(true);
  });
  it("the same answers always give the same result", () => expect(triage(symptomById("fever")!, mild, adult)).toEqual(triage(symptomById("fever")!, mild, adult)));
});

describe("symptom check: finding a symptom by words", () => {
  const top = (t: string) => findSymptoms(t)[0]?.id;
  it("understands everyday and Nigerian words", () => {
    expect(top("belle pain")).toBe("stomach");
    expect(top("my body dey hot")).toBe("fever");
    expect(top("running stomach")).toBe("vomdiarr");
    expect(top("my head is paining me")).toBe("headache");
    expect(top("pain when peeing")).toBe("urine");
    expect(top("waist pain")).toBe("back");
    expect(top("i am so anxious")).toBe("mood");
  });
  it("returns nothing for gibberish", () => expect(findSymptoms("zzzz")).toEqual([]));
});
