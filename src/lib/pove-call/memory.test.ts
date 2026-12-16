import { describe, expect, it } from "vitest";
import { buildWeek, everydayCards, sameKey, weekDays, type EverydayCard, type TaskRow } from "@/lib/checklist";
import { applyEdits, parseAnswer, questionCatalog } from "./answer-edits";
import { bodyLine, trendLines } from "./facts";
import { memoryText, MemorySchema } from "./memory";
import { tasksFromSummary, type Summary } from "./util";
import { QUESTION_BY_ID } from "@/lib/questions";

const task = (p: Partial<TaskRow>): TaskRow => ({ id: "t1", source: "call", ref: null, title: "Drink water", detail: null, href: null, person: null, repeat: "once", start_day: "2026-12-15", end_day: "2026-12-15", done_at: null, done_days: [], call_id: null, ...p });
const base = { today: "2026-12-16", days: weekDays("2026-12-16"), tasks: [] as TaskRow[], checkins: [], tests: [], family: [], hasTalked: true, cardsByDay: {} };

describe("the weekly checklist", () => {
  it("runs Monday to Sunday", () => {
    expect(weekDays("2026-12-16")).toEqual(["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"]);
  });
  it("asks for a first talk with Dr. Pove before anything else, and holds cards back until then", () => {
    const w = buildWeek({ ...base, hasTalked: false, cardsByDay: { "2026-12-16": [{ id: "c1", title: "Walk", kind: "move" }] } });
    const today = w.days.find((d) => d.day === "2026-12-16")!.items;
    expect(today.map((i) => i.kind)).toEqual(["start"]);
  });
  it("keeps everyday advice off the checklist", () => {
    const w = buildWeek({ ...base, tasks: [task({ repeat: "daily", start_day: "2026-12-15", end_day: "2026-12-17" })] });
    expect(w.days.flatMap((d) => d.items).filter((i) => i.taskId === "t1")).toHaveLength(0);
    expect(w.week.filter((i) => i.taskId === "t1")).toHaveLength(0);
  });
  it("shows only one 'call 112' item, however it's worded", () => {
    expect(sameKey("Call 112 if it gets worse")).toBe(sameKey("Go to hospital now if you faint"));
    const w = buildWeek({ ...base, tasks: [task({ id: "a", title: "Call 112 if chest pain", start_day: "2026-12-16", end_day: "2026-12-16" }), task({ id: "b", title: "If it gets worse, call 112", start_day: "2026-12-16", end_day: "2026-12-16" })] });
    expect(w.days.find((d) => d.day === "2026-12-16")!.items.filter((i) => i.kind === "pove")).toHaveLength(1);
  });
  it("turns everyday advice into everyday cards for the days of the plan, without repeats", () => {
    const daily = (p: Partial<TaskRow>) => task({ repeat: "daily", start_day: "2026-12-15", end_day: "2026-12-17", ...p });
    const lib: EverydayCard = { id: "c1", kind: "habit", topic: "daily", title: "Drink water", body: "Eight glasses", why: "Water helps", reason: null, from: "library" };
    const cards = everydayCards([daily({ id: "a", title: "Drink water", detail: "Helps the headache" }), daily({ id: "b", title: "Drink water." }), daily({ id: "c", title: "Rest", end_day: "2026-12-15" })], "2026-12-16", [lib]);
    expect(cards.map((c) => c.id)).toEqual(["pove-a"]);
    expect(cards[0]).toMatchObject({ from: "pove", body: "Helps the headache", until: "2026-12-17" });
    expect(everydayCards([daily({ id: "d", title: "Drink water", body: "Eight glasses", detail: "Helps the headache" })], "2026-12-16", [])[0].why).toBe("Helps the headache");
  });
  it("spells out the warning signs on a 'watch for warning signs' card", () => {
    const t = task({ id: "w", repeat: "daily", call_id: "call1", title: "Watch for warning signs", start_day: "2026-12-16", end_day: "2026-12-18" });
    const [c] = everydayCards([t], "2026-12-16", [], { call1: ["chest pain", "fainting"] });
    expect(c.body).toContain("chest pain; fainting");
    expect(c.kind).toBe("check");
    const [own] = everydayCards([{ ...t, body: "Call 112 if your lips swell." }], "2026-12-16", []);
    expect(own.body).toBe("Call 112 if your lips swell.");
  });
  it("folds every 'call 112' line into one 'when to get help' card, and keeps it off the checklist", () => {
    const tasks = [
      task({ id: "w", repeat: "daily", call_id: "call1", title: "Watch for warning signs", start_day: "2026-12-16", end_day: "2026-12-18" }),
      task({ id: "x", repeat: "daily", title: "Call 112 if the pain gets worse", start_day: "2026-12-16", end_day: "2026-12-18" }),
      task({ id: "y", title: "Call 112 now if you faint", start_day: "2026-12-16", end_day: "2026-12-16" }),
    ];
    const cards = everydayCards(tasks, "2026-12-16", [], { call1: ["chest pain"] });
    expect(cards).toHaveLength(1);
    expect(cards[0].title).toBe("When to get help fast");
    expect(cards[0].body).toContain("chest pain");
    expect(cards[0].body).toContain("pain gets worse");
    expect(cards[0].body).toContain("if you faint");
    const w = buildWeek({ ...base, tasks });
    expect(w.days.flatMap((d) => d.items).some((i) => i.taskId === "y")).toBe(false);
  });
  it("carries an unfinished one-off item over to today", () => {
    const w = buildWeek({ ...base, tasks: [task({ start_day: "2026-12-14", end_day: "2026-12-14" })] });
    expect(w.days.find((d) => d.day === "2026-12-16")!.items.some((i) => i.taskId === "t1")).toBe(true);
  });
  it("shows check-ins on the day they're due, and tests and requests in this week", () => {
    const w = buildWeek({
      ...base,
      tasks: [task({ id: "r1", source: "request", repeat: "week", title: "Delete old reading" }), task({ id: "x", source: "test", ref: "hba1c", done_at: "2026-12-15T10:00:00Z" })],
      checkins: [{ id: "bp", title: "Blood pressure", minutes: 1, due: false, dueIn: 2, last: null }],
      tests: [{ id: "hba1c", title: "HbA1c", detail: "Sugar" }, { id: "lipids", title: "Cholesterol", detail: "Fats", urgent: true }],
    });
    expect(w.days.find((d) => d.day === "2026-12-18")!.items.map((i) => i.kind)).toContain("checkin");
    expect(w.week.map((i) => i.title)).toEqual(["Cholesterol", "Delete old reading"]); // the ticked-off test is gone; urgent first
  });
});

describe("dr pove after a call", () => {
  const s = { headline: "x", told_me: [], may_be: [], can_do: [], warning_signs: [], see_doctor: "routine", see_doctor_reason: "", questions_for_doctor: [],
    plan: [{ task: "Check your blood pressure", when: "daily", person: "" }, { task: "Book Mum's eye test", when: "this_week", person: "Mum" }], plan_days: 5,
    requests: [{ title: "Delete my old reading", link: "/account/progress" }, { title: "Bad link", link: "https://evil.example" }],
    suggested_tests: [{ name: "HbA1c", why: "To check your sugar" }],
  } as unknown as Summary;
  it("turns the plan, requests and tests into checklist items", () => {
    const t = tasksFromSummary(s, "routine");
    expect(t.map((x) => [x.title, x.repeat, x.source])).toEqual([
      ["Check your blood pressure", "daily", "call"], ["Book Mum's eye test", "week", "call"],
      ["Delete my old reading", "week", "request"], ["Bad link", "week", "request"], ["HbA1c", "week", "test"],
    ]);
    expect(t[1].person).toBe("Mum");
    expect(t[2].href).toBe("/account/progress");
    expect(t[3].href).toBeNull();
  });
  it("gives a 'watch for warning signs' item the signs themselves", () => {
    const s = { headline: "", summary: "", plan: [{ task: "Watch for warning signs", when: "daily" }], warning_signs: ["chest pain", "fainting"] } as unknown as Summary;
    expect(tasksFromSummary(s, "routine")[0].body).toContain("chest pain; fainting");
  });
  it("reads changed answers only when they fit the question", () => {
    expect(parseAnswer(QUESTION_BY_ID.smoking, "former")).toBe("former");
    expect(parseAnswer(QUESTION_BY_ID.smoking, "I quit")).toBe("former");
    expect(parseAnswer(QUESTION_BY_ID.smoking, "maybe")).toBeNull();
    expect(parseAnswer(QUESTION_BY_ID.weight, "82 kg")).toBe(82);
    expect(parseAnswer(QUESTION_BY_ID.weight, "900")).toBeNull();
    expect(parseAnswer(QUESTION_BY_ID.bp, "135/85")).toEqual({ sbp: 135, dbp: 85 });
    expect(parseAnswer(QUESTION_BY_ID.bp, "85/135")).toBeNull();
    const { answers, changed } = applyEdits({ smoking: "current", weight: 90 }, [{ question_id: "smoking", answer: "former" }, { question_id: "weight", answer: "90" }, { question_id: "dob", answer: "1990-01-01" }]);
    expect(answers.smoking).toBe("former");
    expect(changed).toHaveLength(1);
  });
  it("lists the questions with what's allowed", () => {
    const c = questionCatalog({ smoking: "current" });
    expect(c).toContain("smoking | Do you smoke or use tobacco? | now: Yes, I do | answer: one of: never (Never), former (I quit), current (Yes, I do)");
    expect(c).not.toContain("dob |");
  });
});

describe("what dr pove knows", () => {
  it("works out the body numbers", () => {
    expect(bodyLine({ height: 175, weight: 80, bp_known: "yes", bp: { sbp: 142, dbp: 91 } })).toBe("height 175 cm, weight 80 kg, BMI 26.1, last blood pressure 142/91");
  });
  it("shows how numbers moved, oldest first", () => {
    const rows = [
      { created_at: "2026-12-10T10:00:00Z", answers: { weight: 78 }, results: {} as never, consent_text: "ok [check-in:weight]" },
      { created_at: "2026-11-01T10:00:00Z", answers: { weight: 80 }, results: {} as never, consent_text: "ok" },
    ];
    expect(trendLines(rows)).toEqual(["1 Nov 2026 (full health check): weight 80 kg", "10 Dec 2026 (weight check-in): weight 78 kg"]);
  });
  it("writes the notes out in plain sections", () => {
    const m = MemorySchema.parse({ overview: "Tunde, 46, watching his blood pressure.", conditions: ["High blood pressure"], symptom_history: [{ when: "Dec 2026", what: "Headaches", outcome: "Advised to see a doctor" }], medicines_reported: [], allergies: [], lifestyle: [], family: [{ who: "Mum", notes: "Diabetes" }], worries_and_goals: [], how_to_talk: ["Likes Pidgin"], follow_up: ["Ask if he saw the doctor"], changes: [] });
    const t = memoryText(m);
    expect(t).toContain("Complaints over time:\n- Dec 2026: Headaches. Advised to see a doctor");
    expect(t).toContain("Follow up on:\n- Ask if he saw the doctor");
    expect(t).not.toContain("Allergies");
  });
});
