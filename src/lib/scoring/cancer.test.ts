import { describe, expect, it } from "vitest";
import { QUESTION_BY_ID, visibleQuestions, type Answers } from "@/lib/questions";
import { cancerReminders, fhs7Positive, packYears } from "./cancer";

const ids = (a: Answers, age: number, sex: "male" | "female") => cancerReminders(a, age, sex).map((r) => r.id);
const dobFor = (age: number) => `${2026 - age - 1}-01-01`;

describe("cancer screening reminders", () => {
  it("asks men about PSA from 45, and from 40 with a father or brother who had it", () => {
    expect(ids({}, 44, "male")).not.toContain("psa");
    expect(ids({}, 45, "male")).toContain("psa");
    expect(ids({ family_cancer: ["prostate_first"] }, 41, "male")).toContain("psa");
    expect(ids({}, 50, "female")).not.toContain("psa");
    expect(ids({}, 72, "male")).not.toContain("psa");
  });
  it("bowel checks from 45 to 75, or from 40 with a close relative", () => {
    expect(ids({}, 44, "female")).not.toContain("bowel");
    expect(ids({}, 45, "female")).toContain("bowel");
    expect(ids({ family_cancer: ["bowel_first"] }, 40, "male")).toContain("bowel");
    expect(ids({}, 76, "male")).not.toContain("bowel");
    expect(cancerReminders({ checks_cancer: ["bowel"] }, 50, "male").find((r) => r.id === "bowel")?.done).toBe(true);
  });
  it("lung scan only for heavy smokers aged 50 to 80 who smoke or quit under 15 years ago", () => {
    const heavy = { smoking: "current", cigs_day: "20plus", smoke_years: "20-29" };
    expect(packYears(heavy)).toBeGreaterThanOrEqual(20);
    expect(ids(heavy, 55, "male")).toContain("lung");
    expect(ids(heavy, 45, "male")).not.toContain("lung");
    expect(ids({ ...heavy, smoking: "former", quit_ago: "15plus" }, 60, "male")).not.toContain("lung");
    expect(ids({ smoking: "current", cigs_day: "lt10", smoke_years: "10-19" }, 60, "male")).not.toContain("lung");
  });
  it("liver scans for hepatitis B, warning signs first, FHS-7 counselling", () => {
    expect(ids({ hepb_result: "positive" }, 30, "female")).toContain("liver");
    const r = cancerReminders({ signs_women: ["bleeding", "lump"] }, 30, "female");
    expect(r[0]).toMatchObject({ id: "cancer_signs", urgent: true });
    expect(r[0].detail).toContain("unusual vaginal bleeding");
    expect(ids({ signs: ["none"] }, 30, "male")).not.toContain("cancer_signs");
    expect(fhs7Positive({ family_cancer: ["fhs5"] })).toBe(true);
    expect(fhs7Positive({ family_cancer: ["bowel_first"] })).toBe(false);
    expect(ids({ family_cancer: ["fhs1"] }, 25, "female")).toContain("genetic");
  });
  it("shows the right questions to the right people", () => {
    const shown = (a: Answers) => visibleQuestions(a).map((q) => q.id);
    const man = { dob: dobFor(55), sex: "male", smoking: "former" };
    expect(shown(man)).toEqual(expect.arrayContaining(["signs", "family_cancer", "cigs_day", "smoke_years", "quit_ago", "checks_cancer"]));
    expect(shown(man)).not.toContain("signs_women");
    const young = { dob: dobFor(25), sex: "female", smoking: "never" };
    expect(shown(young)).toContain("signs_women");
    expect(shown(young)).not.toContain("cigs_day");
    expect(shown(young)).not.toContain("checks_cancer");
    expect(shown({ ...young, checks: ["hepb"] })).toContain("hepb_result");
  });
  it("keeps the FHS-7 items word for word", () => {
    const q = QUESTION_BY_ID.family_cancer;
    expect(q.kind === "multi" && q.options.find((o) => o.value === "fhs5")?.label).toBe("Did any woman in your family have breast cancer before age 50?");
  });
});
