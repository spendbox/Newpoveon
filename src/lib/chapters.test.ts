import { describe, expect, it } from "vitest";
import { beatsAt, buildScreens, chapterOf, CHAPTERS, factsFor, minutesLeft, words } from "./chapters";
import { nextSection, sectionStates, sectionTeaser } from "./sections";
import { QUESTIONS, visibleQuestions } from "./questions";

describe("sections", () => {
  it("starts with nothing done and About you next", () => {
    const st = sectionStates({});
    expect(st.map((s) => s.key)).toEqual(CHAPTERS.map((c) => c.key));
    expect(st.every((s) => !s.done && !s.started)).toBe(true);
    expect(nextSection(st)?.key).toBe("you");
  });

  it("marks a section done once every question in it is answered", () => {
    const a: Record<string, unknown> = { sex: "male", dob: "1980-05-05" };
    for (const q of visibleQuestions(a as never)) if (chapterOf(q.topic) === 0 && a[q.id] === undefined) a[q.id] = q.kind === "number" ? 70 : q.kind === "choice" || q.kind === "multi" ? (q.kind === "multi" ? [q.options[0].value] : q.options[0].value) : "x";
    const st = sectionStates(a as never);
    expect(st[0].done).toBe(true);
    expect(st[1].done).toBe(false);
    expect(nextSection(st)?.key).toBe("heart");
  });
});

describe("section teasers", () => {
  it("names heart age only when it can be worked out", () => {
    expect(sectionTeaser("heart", { dob: "1980-01-01", bp_known: "yes", cvd_history: "no" })[0]).toBe("Your heart age");
    expect(sectionTeaser("heart", { dob: "2005-01-01", bp_known: "yes", cvd_history: "no" })[0]).toBe("Your blood pressure check");
    expect(sectionTeaser("heart", { dob: "1980-01-01", bp_known: "no" })[0]).toBe("Your blood pressure check");
    expect(sectionTeaser("day", { drinks: "yes" })).toContain("Your drinking check");
    expect(sectionTeaser("nights", { snore: "no" })).toEqual(["Your sleep score"]);
  });
});

describe("chapters", () => {
  it("every topic belongs to a chapter, and questions run in chapter order", () => {
    const topics = new Set(QUESTIONS.map((q) => q.topic));
    for (const t of topics) expect(CHAPTERS.some((c) => c.topics.includes(t))).toBe(true);
    const order = QUESTIONS.map((q) => chapterOf(q.topic));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(QUESTIONS[0].id).toBe("dob");
  });

  it("groups related questions onto one screen", () => {
    const list = visibleQuestions({ sex: "female", dob: "1985-01-01" });
    const screens = buildScreens(list);
    const who = screens.find((s) => s[0].id === "who1")!;
    expect(who.map((q) => q.id)).toEqual(["who1", "who2", "who3", "who4", "who5"]);
    const body = screens.find((s) => s[0].id === "height")!;
    expect(body.map((q) => q.id)).toContain("weight");
    const mind = screens.find((s) => s[0].id === "phq1")!;
    expect(mind.map((q) => q.id)).toEqual(["phq1", "phq2", "gad1", "gad2"]);
    // Far fewer screens than questions.
    expect(screens.length).toBeLessThan(list.length - 8);
  });

  it("keeps follow-up mood questions on their own screen", () => {
    const list = visibleQuestions({ phq1: "3", phq2: "3" });
    const ids = buildScreens(list).map((s) => s.map((q) => q.id).join(","));
    expect(ids).toContain("phq1,phq2");
    expect(ids.some((s) => s.startsWith("phq3") && s.includes("phq9"))).toBe(true);
  });

  it("time left", () => {
    expect(minutesLeft(0)).toBe(1);
    expect(minutesLeft(30)).toBe(4);
  });
});

describe("personal numbers", () => {
  const now = new Date("2026-12-03T12:00:00Z");
  it("days, moons, birthday and heartbeats from date of birth", () => {
    const f = factsFor({ dob: "1986-12-10" }, now);
    expect(f.days).toBe(14603);
    expect(f.moons).toBe(494);
    expect(f.birthdayIn).toBe(7);
    expect(f.beats).toBe(beatsAt(now.getTime() - Date.parse("1986-12-10T00:00:00Z")));
    expect(words(f.beats!)).toBe("1.5 billion");
  });
  it("birthday today is 0", () => {
    expect(factsFor({ dob: "1990-12-03" }, now).birthdayIn).toBe(0);
  });
  it("sleep and movement", () => {
    const f = factsFor({ dob: "1986-12-10", sleep_hours: "7-9", active_days: "5+" }, now);
    expect(f.sleepYears).toBe(13.3);
    expect(f.moveHours).toBe(130);
    expect(f.place).toBe("Lagos to Benin City and back");
    const lazy = factsFor({ active_days: "0-1" }, now);
    expect(lazy.active).toBe(false);
    expect(lazy.moveHours).toBe(130); // what 30 minutes, 5 days a week would add up to
  });
  it("copes with missing answers", () => {
    const f = factsFor({}, now);
    expect(f.days).toBeNull();
    expect(f.beats).toBeNull();
    expect(f.sleepYears).toBeNull();
  });
});
