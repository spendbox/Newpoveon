import { describe, expect, it } from "vitest";
import { SYSTEM_PROMPT, turnNote } from "./prompt";
import { asSummary, cleanUtterance, expired, PLAN_KEY, planItems, planView, secondsLeft } from "./util";

describe("dr pove helpers", () => {
  it("counts the time left", () => {
    const start = new Date("2026-12-20T10:00:00Z").toISOString();
    expect(secondsLeft(start, 15, new Date("2026-12-20T10:10:00Z").getTime())).toBe(300);
    expect(secondsLeft(start, 15, new Date("2026-12-20T11:00:00Z").getTime())).toBe(0);
    expect(secondsLeft(null, 15)).toBe(900);
  });
  it("allows a minute of grace", () => {
    const start = "2026-12-20T10:00:00Z";
    expect(expired(start, 15, new Date("2026-12-20T10:15:30Z").getTime())).toBe(false);
    expect(expired(start, 15, new Date("2026-12-20T10:17:00Z").getTime())).toBe(true);
  });
  it("cleans what people say", () => {
    expect(cleanUtterance("  my   head \n hurts ")).toBe("my head hurts");
    expect(cleanUtterance(null)).toBe("");
  });
  it("keeps the safety rules in the prompt", () => {
    const p = SYSTEM_PROMPT + "\n" + turnNote({ minutesLeft: 1, urgentHint: true });
    expect(SYSTEM_PROMPT).not.toMatch(/\$\{/); // no per-turn values, so it can be cached
    expect(p).toContain("112");
    expect(p).toContain("Never tell anyone to start, stop, change or skip a medicine");
    expect(p).toContain("nearly up");
    expect(p).toContain("MAY DESCRIBE AN EMERGENCY");
  });
  it("only accepts a real summary", () => {
    expect(asSummary(null)).toBeNull();
    expect(asSummary({ headline: "x", told_me: [] })).not.toBeNull();
  });
});

import clips from "../voice/dr-pove-voice.json";
import { POVE_GREETING } from "./util";
describe("dr pove greeting recording", () => {
  it("matches the words Dr Pove says (re-record public/voice/dr-pove/greeting.mp3 if this fails)", () => {
    expect(clips.greeting).toBe(POVE_GREETING);
  });
});

import { takeSentences, forSpeech } from "./util";
import { splitTags } from "./server";
import { answersLines, resultsLines } from "./context";

describe("fast replies", () => {
  it("speaks whole sentences as soon as they arrive", () => {
    expect(takeSentences("I see. How long has")).toEqual({ out: ["I see."], rest: "How long has" });
    expect(takeSentences("How long has it hurt?")).toEqual({ out: [], rest: "How long has it hurt?" });
    expect(takeSentences("How long has it hurt?", true)).toEqual({ out: ["How long has it hurt?"], rest: "" });
    expect(takeSentences("Okay. Thank you for that. Next")).toEqual({ out: ["Okay. Thank you for that."], rest: "Next" });
  });
  it("takes the tags off and holds back a tag still arriving", () => {
    expect(splitTags("Call 112 now. [EMERGENCY] [END]")).toEqual({ shown: "Call 112 now.  ", emergency: true, end: true });
    expect(splitTags("Please go now. [EMER").shown).toBe("Please go now. ");
    expect(splitTags("All good.").emergency).toBe(false);
  });
  it("says 112 as one one two", () => {
    expect(forSpeech("call 112 now")).toBe("call one-one-two now");
    expect(forSpeech("Poveon")).toBe("Pov-eon");
  });
});

describe("what Dr Pove knows", () => {
  it("reads health check results as plain lines", () => {
    const lines = resultsLines({ version: 1, age: 45, sex: "male", heart: null, heartNote: null, reminders: [], selfHarmFlag: false,
      cards: [{ id: "bp", topic: "Blood pressure", status: "act", value: "152/96", summary: "High.", basis: "", next: {} as never, sensitive: false }] } as never);
    expect(lines[0]).toBe("Age 45, male.");
    expect(lines[1]).toContain("Blood pressure: 152/96, needs action");
  });
  it("passes on their own answers so Dr Pove can confirm instead of asking again", () => {
    const lines = answersLines({ dob: "1980-05-01", sex: "male", sleep_hours: "lt6", snore: "yes", tired: "yes", phq2: "1" });
    const sleep = lines.find((l) => l.startsWith("Sleep:"))!;
    expect(sleep).toContain('How many hours do you usually sleep at night? "Under 6"');
    expect(sleep).toContain('Do you snore loudly? "Yes"');
    expect(lines.join(" ")).not.toContain("1980");
  });
});

describe("Dr Pove plan", () => {
  const base = { headline: "Headache", told_me: ["x"], may_be: [], can_do: ["Rest", "Drink water"], warning_signs: [], see_doctor: "routine" as const, see_doctor_reason: "", questions_for_doctor: [] };
  const ended = "2026-12-14T10:00:00Z";
  it("uses the call's plan and splits today from this week", () => {
    const s = { ...base, plan: [{ task: "See a doctor", when: "today" as const }, { task: "Check BP", when: "daily" as const }, { task: "Get a malaria test", when: "this_week" as const }], plan_days: 5 };
    const v = planView(s, "soon", ended, new Date("2026-12-15T09:00:00Z"))!;
    expect(v.day).toBe(2);
    expect(v.days).toBe(5);
    expect(v.today.map((r) => r.task)).toEqual(["See a doctor", "Check BP"]);
    expect(v.week.map((r) => r.task)).toEqual(["Get a malaria test"]);
    expect(v.today[1].key).toBe("d1:2026-12-15");
  });
  it("daily ticks reset each day, one-off ticks stay", () => {
    const s = { ...base, plan: [{ task: "A", when: "today" as const }, { task: "B", when: "daily" as const }], plan_done: ["o0", "d1:2026-12-14"] };
    const v = planView(s, null, ended, new Date("2026-12-15T09:00:00Z"))!;
    expect(v.today.map((r) => r.done)).toEqual([true, false]);
    expect(v.done).toBe(1);
  });
  it("ends after its days, unless asked to keep it", () => {
    const s = { ...base, plan: [{ task: "A", when: "daily" as const }], plan_days: 3 };
    expect(planView(s, null, ended, new Date("2026-12-18T09:00:00Z"))).toBeNull();
    expect(planView(s, null, ended, new Date("2026-12-18T09:00:00Z"), true)?.day).toBe(3);
  });
  it("older calls get a plan from what they can do, with the doctor step", () => {
    const items = planItems(base, "routine");
    expect(items[0]).toEqual({ task: "Book a visit to a doctor", when: "this_week" });
    expect(items.slice(1).every((x) => x.when === "daily")).toBe(true);
  });
  it("only accepts tidy tick keys", () => {
    expect(PLAN_KEY.test("o3")).toBe(true);
    expect(PLAN_KEY.test("d1:2026-12-15")).toBe(true);
    expect(PLAN_KEY.test("x; drop")).toBe(false);
  });
});

import { clockStart, resumeLeft, usedSeconds, welcomeBackLine } from "./util";
describe("carrying on a call that stopped early", () => {
  const T0 = Date.parse("2026-12-15T10:00:00Z");
  const at = (min: number) => new Date(T0 + min * 60_000).toISOString();
  const call = (p: Partial<Parameters<typeof resumeLeft>[0]> = {}) => ({
    status: "ended", minutes: 15, started_at: at(0), ended_at: at(6),
    transcript: [{ role: "assistant" as const, text: "Hello", at: at(0) }, { role: "user" as const, text: "Headache", at: at(4) }, { role: "assistant" as const, text: "Bye", at: at(5) }], ...p,
  });
  it("keeps the time not used", () => {
    expect(usedSeconds(call(), T0 + 3600_000)).toBe(360);
    expect(resumeLeft(call(), T0 + 3600_000)).toBe(540);
  });
  it("doesn't count time after the last words, past a minute", () => {
    expect(usedSeconds(call({ ended_at: at(14) }), T0 + 3600_000)).toBe(360);
  });
  it("offers nothing when the time is used up, or after 7 days, or before anyone spoke", () => {
    expect(resumeLeft(call({ ended_at: at(15), transcript: [...call().transcript, { role: "user", text: "x", at: at(14.5) }] }), T0 + 3600_000)).toBeNull();
    expect(resumeLeft(call(), T0 + 8 * 86_400_000)).toBeNull();
    expect(resumeLeft(call({ transcript: [{ role: "assistant", text: "Hello", at: at(0) }] }), T0 + 3600_000)).toBeNull();
  });
  it("treats an open call nobody spoke on for 5 minutes as stopped, but not a live one", () => {
    expect(resumeLeft(call({ status: "active", ended_at: null }), T0 + 7 * 60_000)).toBeNull();
    expect(resumeLeft(call({ status: "active", ended_at: null }), T0 + 11 * 60_000)).toBe(540);
  });
  it("gives a paid call that never started its full time", () => {
    expect(resumeLeft(call({ status: "paid", started_at: null, ended_at: null }))).toBe(900);
  });
  it("starts the clock again only when the patient speaks after welcome back", () => {
    const t = [...call().transcript, { role: "assistant" as const, text: welcomeBackLine(540), at: at(60) }];
    expect(clockStart(at(54), t, T0 + 63 * 60_000)).toBe(at(57));
    expect(clockStart(at(54), call().transcript)).toBe(at(54));
  });
});

import { blockLabel, timeText } from "./util";
describe("call time", () => {
  const T0 = Date.parse("2026-12-15T10:00:00Z");
  const at = (min: number) => new Date(T0 + min * 60_000).toISOString();
  const c = { status: "ended", minutes: 30, started_at: at(0), ended_at: at(6), credit: true, transcript: [{ role: "user" as const, text: "Hi", at: at(5) }] };
  it("lets a call paid from call time carry on for as long as there's time", () => {
    expect(resumeLeft(c, T0 + 3600_000, 1200)).toBe(1200);
    expect(resumeLeft(c, T0 + 3600_000, 30)).toBeNull();
    expect(resumeLeft({ ...c, status: "paid", started_at: null }, T0, 900)).toBe(900);
  });
  it("sells 15-minute blocks and says time plainly", () => {
    expect([1, 2, 4].map(blockLabel)).toEqual(["15 minutes", "30 minutes", "1 hour"]);
    expect(timeText(23 * 60 + 10)).toBe("23 minutes");
    expect(timeText(65 * 60)).toBe("1 hour 5 minutes");
    expect(timeText(40)).toBe("40 seconds");
  });
});
