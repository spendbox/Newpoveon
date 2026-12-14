import { describe, expect, it } from "vitest";
import { adultQuestions, scoreAdult } from "./adult";
import { cleanElder, scoreElder, STEADI } from "./elder";
import { computeEntry } from "./entries";
import { lms, percentile, scoreGrowth, valueAtZ, zScore } from "./growth";
import { habitsFor, scoreHabits, sleepRange } from "./habits";
import { ageInMonths, cleanMember, extendPaidUntil, memberActive, toolsFor, type Member } from "./members";
import { cleanDraft } from "./payment";
import { familyPlan, weekOf } from "./plan";
import { checkpointFor, CHECKPOINTS, scoreMilestones } from "./milestones";
import { PSC_ITEMS, scorePsc } from "./psc17";
import { vaccineStatus, vaccineSummary } from "./vaccines";
import type { Answers, Question } from "@/lib/questions";

const today = new Date(2026, 11, 7);

describe("WHO growth", () => {
  it("matches published WHO medians and SD lines", () => {
    expect(lms("weight", "male", 12)?.[1]).toBeCloseTo(9.646, 3); // boys 12 months median 9.6 kg
    expect(valueAtZ(lms("weight", "male", 12)!, -2)).toBeCloseTo(7.7, 1); // -2 SD 7.7 kg
    expect(valueAtZ(lms("weight", "female", 12)!, 2)).toBeCloseTo(11.5, 1); // girls 12 months +2 SD 11.5 kg
    expect(lms("height", "female", 24)?.[1]).toBeCloseTo(86.4, 1); // girls 24 months length median 86.4 cm
    expect(lms("height", "male", 60)?.[1]).toBeCloseTo(110.0, 0);
  });
  it("gives z = 0 at the median and is continuous at +3 SD for weight", () => {
    expect(zScore("weight", "male", 12, 9.646)).toBe(0);
    const sd3 = valueAtZ(lms("weight", "male", 12)!, 3);
    expect(zScore("weight", "male", 12, sd3)).toBeCloseTo(3, 1);
    expect(zScore("weight", "male", 12, sd3 + 1)!).toBeGreaterThan(3);
  });
  it("interpolates between months", () => {
    const a = lms("weight", "female", 6)![1], b = lms("weight", "female", 7)![1];
    expect(lms("weight", "female", 6.5)![1]).toBeCloseTo((a + b) / 2, 6);
  });
  it("turns z-scores into percentiles", () => {
    expect(percentile(0)).toBe(50);
    expect(percentile(-1.881)).toBeCloseTo(3, 0);
    expect(percentile(1.036)).toBeCloseTo(85, 0);
  });
  it("classifies short height and high BMI", () => {
    const short = valueAtZ(lms("height", "male", 36)!, -2.5);
    const r = scoreGrowth("male", 36, { date: "2026-01-01", height: short });
    expect(r.readings[0].status).toBe("check");
    const tall = lms("height", "female", 96)![1];
    const heavy = valueAtZ(lms("bmi", "female", 96)!, 2.5) * (tall / 100) ** 2;
    const h = scoreGrowth("female", 96, { date: "2026-01-01", weight: heavy, height: tall });
    expect(h.readings.find((x) => x.measure === "bmi")?.status).toBe("act");
  });
});

describe("vaccines", () => {
  it("shows what's due and what to catch up", () => {
    const rows = vaccineStatus("2026-10-19", "female", [], "2026-12-07"); // 7 weeks old
    expect(rows.find((r) => r.visit.id === "birth")?.state).toBe("overdue");
    expect(rows.find((r) => r.visit.id === "w6")?.state).toBe("due");
    expect(rows.find((r) => r.visit.id === "w10")?.state).toBe("later");
    expect(vaccineSummary(rows).status).toBe("act");
    const done = vaccineStatus("2026-10-19", "female", ["bcg", "opv0", "hepb0"], "2026-12-07");
    expect(vaccineSummary(done).status).toBe("check");
  });
  it("only shows HPV for girls", () => {
    expect(vaccineStatus("2015-01-01", "male", [], "2026-12-07").some((r) => r.visit.id === "hpv")).toBe(false);
    expect(vaccineStatus("2015-01-01", "female", [], "2026-12-07").find((r) => r.visit.id === "hpv")?.state).toBe("due");
  });
});

describe("milestones", () => {
  it("picks the checklist for age, with corrected age for prematurity", () => {
    expect(checkpointFor(13)?.months).toBe(12);
    expect(checkpointFor(13, 8)?.months).toBe(9);
    expect(checkpointFor(1)).toBeNull();
    expect(checkpointFor(70)?.months).toBe(60);
  });
  it("flags not-yet and lost skills", () => {
    const c = CHECKPOINTS.find((x) => x.months === 24)!;
    const yes = Object.fromEntries(c.items.map((i) => [i.id, "yes" as const]));
    expect(scoreMilestones({ checkpoint: 24, answers: yes, lostSkills: false, weeksEarly: 0 })?.status).toBe("good");
    expect(scoreMilestones({ checkpoint: 24, answers: { ...yes, [c.items[0].id]: "not_yet" }, lostSkills: false, weeksEarly: 0 })?.status).toBe("check");
    expect(scoreMilestones({ checkpoint: 24, answers: yes, lostSkills: true, weeksEarly: 0 })?.status).toBe("act");
  });
});

describe("PSC-17", () => {
  it("scores subscales with the published cut-offs", () => {
    const all = (v: number) => Object.fromEntries(PSC_ITEMS.map((i) => [i.id, v]));
    expect(scorePsc(all(0)).status).toBe("good");
    const r = scorePsc(all(2));
    expect(r.scores).toEqual({ attention: 10, internalising: 10, externalising: 14, total: 34 });
    expect(r.flagged).toEqual(["attention", "internalising", "externalising"]);
    // Internalising alone at 5 is enough.
    const inner = { ...all(0), psc2: 2, psc6: 2, psc9: 1 };
    expect(scorePsc(inner).flagged).toEqual(["internalising"]);
  });
});

describe("elder", () => {
  const base = { fatigue: "none", stairs: false, walk: false, illnesses: [], steadi: Object.fromEntries(STEADI.map(([id]) => [id, false])), meds: "1-4", seeing: false, hearing: false };
  it("scores FRAIL and STEADI", () => {
    expect(scoreElder(cleanElder(base)!).frail).toBe(0);
    const worst = cleanElder({ ...base, fatigue: "most", stairs: true, walk: true, illnesses: ["hypertension", "diabetes", "asthma", "arthritis", "stroke"], weightNow: 60, weightYearAgo: 66, steadi: Object.fromEntries(STEADI.map(([id]) => [id, true])) })!;
    const r = scoreElder(worst);
    expect(r.frail).toBe(5);
    expect(r.falls).toBe(14);
    expect(r.parts.find((p) => p.id === "falls")?.status).toBe("act");
    const fell = cleanElder({ ...base, steadi: { ...base.steadi, s1: true, s2: true } })!;
    expect(scoreElder(fell).falls).toBe(4);
  });
  it("rejects incomplete answers", () => {
    expect(cleanElder({ ...base, steadi: {} })).toBeNull();
  });
});

describe("habits", () => {
  it("uses age-right sleep ranges and questions", () => {
    expect(sleepRange(6)).toEqual([12, 16]);
    expect(sleepRange(100)).toEqual([9, 12]);
    expect(habitsFor(6).map((h) => h.id)).toContain("tummy");
    expect(habitsFor(6).map((h) => h.id)).not.toContain("deworm");
    const list = habitsFor(100);
    const good = Object.fromEntries(list.map((h) => [h.id, h.good]));
    expect(scoreHabits(100, { sleep: 10, answers: good }).tips).toHaveLength(0);
    expect(scoreHabits(100, { sleep: 6, answers: good }).tips).toHaveLength(1);
  });
});

describe("members", () => {
  it("validates details", () => {
    expect(cleanMember({ name: " Mama ", relation: "mother", dob: "1958-03-01", sex: "female" }, today)?.name).toBe("Mama");
    expect(cleanMember({ name: "Baby", relation: "child", dob: "2027-01-01", sex: "male" }, today)).toBeNull();
    expect(cleanMember({ name: "X", relation: "boss", dob: "2000-01-01", sex: "male" }, today)).toBeNull();
    expect(cleanMember({ name: "X", relation: "child", dob: "2020-02-30", sex: "male" }, today)).toBeNull();
  });
  it("offers tools by age", () => {
    expect(toolsFor({ dob: "1958-03-01", sex: "female" }, today)).toEqual(["adult", "elder"]);
    expect(toolsFor({ dob: "1990-03-01", sex: "male" }, today)).toEqual(["adult"]);
    expect(toolsFor({ dob: "2026-06-01", sex: "male" }, today)).toEqual(["growth", "vaccines", "milestones", "habits"]);
    expect(toolsFor({ dob: "2016-06-01", sex: "female" }, today)).toEqual(["growth", "vaccines", "psc", "habits"]);
    expect(ageInMonths("2026-06-08", today)).toBe(5);
  });
});

/** Answer every question with its first option, or a middle number. */
function fill(mode: "proxy" | "together", m: Pick<Member, "dob" | "sex">): Answers {
  let a: Answers = { dob: m.dob, sex: m.sex };
  for (let n = 0; n < 200; n++) {
    const q = adultQuestions(a, mode).find((x: Question) => a[x.id] === undefined);
    if (!q) break;
    a = { ...a, [q.id]: q.kind === "choice" ? q.options[q.options.length - 1].value : q.kind === "multi" ? [q.options[q.options.length - 1].value] : q.kind === "number" ? Math.round((q.min + q.max) / 2) : q.kind === "bp" ? { sbp: 120, dbp: 80 } : m.dob };
  }
  return a;
}

describe("adult check for a family member", () => {
  const mama = { dob: "1960-05-05", sex: "female" as const };
  it("answering for someone leaves out feelings questions and results", () => {
    expect(adultQuestions({ ...mama }, "proxy").some((q) => ["Wellbeing", "Mood", "Worry"].includes(q.topic))).toBe(false);
    const r = scoreAdult(fill("proxy", mama), mama, "proxy")!;
    expect(r).not.toBeNull();
    expect(r.results.cards.some((c) => ["mood", "anxiety", "wellbeing"].includes(c.id))).toBe(false);
  });
  it("doing it together shows feelings results but never saves them", () => {
    const a = fill("together", mama);
    const r = scoreAdult(a, mama, "together")!;
    expect(r.results.cards.some((c) => c.id === "mood")).toBe(true);
    expect(r.savedResults.cards.some((c) => ["mood", "anxiety", "wellbeing"].includes(c.id))).toBe(false);
    expect(Object.keys(r.saved).some((k) => /^(who|phq|gad)\d$/.test(k))).toBe(false);
  });
  it("won't save tools that don't fit the person's age", () => {
    const child: Member = { id: "x", name: "Tolu", relation: "child", dob: "2020-01-01", sex: "male", genotype: null };
    expect(computeEntry("adult", fill("proxy", mama), child, "proxy", today)).toBeNull();
    expect(computeEntry("growth", { date: "2026-12-01", weight: 20, height: 110 }, child, "proxy", today)?.status).toBeDefined();
  });
});

describe("paying per family member", () => {
  it("adds a month, on top of any time left", () => {
    expect(extendPaidUntil(null, "2026-12-07")).toBe("2027-01-07");
    expect(extendPaidUntil("2026-11-01", "2026-12-07")).toBe("2027-01-07"); // ended: from today
    expect(extendPaidUntil("2026-12-20", "2026-12-07")).toBe("2027-01-20"); // early renewal keeps the days
    expect(extendPaidUntil(null, "2027-01-31")).toBe("2027-02-28"); // short months
  });
  it("knows when checks are open", () => {
    expect(memberActive({ paid_until: "2026-12-07" }, "2026-12-07")).toBe(true);
    // Checks and results are free now, so a family member is always open.
    expect(memberActive({ paid_until: "2026-12-06" }, "2026-12-07")).toBe(true);
    expect(memberActive({ paid_until: null }, "2026-12-07")).toBe(true);
  });
  it("only accepts a complete draft started without an account", () => {
    const papa = { name: "Papa", relation: "father", dob: "1955-02-02", sex: "male" };
    const ok = cleanDraft({ member: papa, kind: "adult", mode: "proxy", data: fill("proxy", { dob: "1955-02-02", sex: "male" }) });
    expect(ok?.member.name).toBe("Papa");
    expect(cleanDraft({ member: papa, kind: "adult", mode: "proxy", data: {} })).toBeNull();
    expect(cleanDraft({ member: papa, kind: "growth", mode: "proxy", data: { date: "2026-12-01", weight: 70 } })).toBeNull(); // not for adults
  });
  it("keeps every section of a child's full check, paid for once", () => {
    const kid = { name: "Tolu", relation: "child", dob: "2020-06-01", sex: "female" };
    const psc = { kind: "psc", mode: "proxy", data: { answers: Object.fromEntries(PSC_ITEMS.map((i) => [i.id, 0])) } };
    const growth = { kind: "growth", mode: "proxy", data: { date: "2026-12-01", weight: 20 } };
    expect(cleanDraft({ member: kid, ...growth, more: [psc] })?.more?.map((e) => e.kind)).toEqual(["psc"]);
    expect(cleanDraft({ member: kid, ...growth, more: [growth] })).toBeNull(); // the same section twice
    expect(cleanDraft({ member: kid, ...growth, more: [{ kind: "psc", mode: "proxy", data: { answers: {} } }] })).toBeNull(); // unfinished section
  });
});

describe("family plan", () => {
  const day = "2026-12-08";
  const kid: Member = { id: "k1", name: "Tolu", relation: "child", dob: "2026-01-10", sex: "female", genotype: "AA" } as Member;
  const dad: Member = { id: "d1", name: "Dad", relation: "father", dob: "1955-02-02", sex: "male", genotype: null } as Member;
  it("starts with the first check when nothing is saved", () => {
    const p = familyPlan(kid, {}, day);
    expect(p).toHaveLength(1);
    expect(p[0].href).toBe("/account/family/k1/check");
  });
  it("puts a baby's overdue vaccines first and asks for a monthly weigh-in", () => {
    const p = familyPlan(kid, { vaccines: { data: { given: [] }, result: null, created_at: "2026-11-01" }, growth: { data: { date: "2026-10-01" }, result: { status: "good" }, created_at: "2026-10-01" } }, day);
    expect(p[0]).toMatchObject({ id: "vax", tone: "act" });
    expect(p.some((x) => x.id === "growth-measure")).toBe(true);
    expect(p.some((x) => x.id === "genotype")).toBe(false); // genotype known
  });
  it("gives a parent 60+ strength, falls and eye steps from their answers", () => {
    const parts = [
      { id: "frail", title: "", status: "check", value: "", summary: "" }, { id: "falls", title: "", status: "act", value: "", summary: "" },
      { id: "meds", title: "", status: "good", value: "", summary: "" }, { id: "senses", title: "", status: "check", value: "", summary: "" },
    ];
    const p = familyPlan(dad, { elder: { data: { seeing: true, hearing: false }, result: { parts }, created_at: "2026-12-01" } }, day, 10);
    expect(p.map((x) => x.id)).toEqual(expect.arrayContaining(["sit-stand", "home-safe", "falls-doctor", "eyes", "genotype"]));
    expect(p.some((x) => x.id === "ears")).toBe(false);
    expect(p[0].tone).toBe("act");
  });
  it("starts weeks on Monday", () => {
    expect(weekOf("2026-12-08")).toBe("2026-12-07");
    expect(weekOf("2026-12-13")).toBe("2026-12-07");
  });
});

describe("elder chat", () => {
  it("turns chat answers into a valid elder check, same score as the form", async () => {
    const { elderQuestions, elderFromAnswers, elderPrefill } = await import("./elder-chat");
    const { cleanElder, scoreElder } = await import("./elder");
    const qs = elderQuestions("proxy", "Mama", { weight: 70 });
    expect(qs.some((q) => q.id === "el-wnow")).toBe(false);
    const a: Record<string, string | number | string[]> = { ...elderPrefill({ weight: 70, illnesses: ["hypertension"] }), "el-fatigue": "most", "el-stairs": "yes", "el-walk": "no", "el-wago": 76, "el-meds": "5-9", "el-see": "yes", "el-hear": "no" };
    for (const [id] of (await import("./elder")).STEADI) a[`el-${id}`] = id === "s1" || id === "s3" ? "yes" : "no";
    const clean = cleanElder(elderFromAnswers(a));
    expect(clean).not.toBeNull();
    const r = scoreElder(clean!);
    expect(r.falls).toBe(3);
    expect(r.frail).toBe(3);
    // "None of these" means no illnesses.
    expect(cleanElder(elderFromAnswers({ ...a, "el-ill": ["none"] }))?.illnesses).toEqual([]);
  });
  it("talks to the older person as 'you' when together, by name for a relative", async () => {
    const { elderQuestions } = await import("./elder-chat");
    expect(elderQuestions("together", "Mama")[0].title).toMatch(/did you feel/);
    expect(elderQuestions("proxy", "Mama")[0].title).toMatch(/did Mama feel/);
    expect(elderQuestions("together").every((q) => !/Mama|them\b/.test(q.title))).toBe(true);
  });
});
