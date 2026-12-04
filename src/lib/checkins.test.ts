import { describe, expect, it } from "vitest";
import { checkinStatus, checkinTag, sectionQuestions } from "./checkins";
import type { Profile } from "./cards/types";

const P = (flags: string[] = []): Profile => ({ flags: new Set(flags) as Profile["flags"], sex: "male", age: 40 });
const now = new Date("2026-12-20T12:00:00Z");
const day = (d: string) => `${d}T10:00:00Z`;

describe("check-ins", () => {
  it("counts a full check for every section", () => {
    const s = checkinStatus([{ created_at: day("2026-12-10"), consent_text: "I agree" }], P(), now);
    expect(s.find((x) => x.id === "wellbeing")).toMatchObject({ daysAgo: 10, due: false, dueIn: 4, every: 14 });
    expect(s.find((x) => x.id === "bp")).toMatchObject({ every: 30, due: false });
  });

  it("makes wellbeing due after 14 days, and a check-in resets only its own section", () => {
    const h = [
      { created_at: day("2026-12-18"), consent_text: `I agree${checkinTag("weight")}` },
      { created_at: day("2026-12-01"), consent_text: "I agree" },
    ];
    const s = checkinStatus(h, P(["weight"]), now);
    expect(s.find((x) => x.id === "wellbeing")?.due).toBe(true);
    expect(s.find((x) => x.id === "weight")).toMatchObject({ daysAgo: 2, due: false, every: 14 });
  });

  it("doesn't count an answer edit as a check-in", () => {
    const s = checkinStatus([{ created_at: day("2026-12-19"), consent_text: "I agree (updated from account)" }, { created_at: day("2026-11-01"), consent_text: "I agree" }], P(), now);
    expect(s.find((x) => x.id === "wellbeing")?.due).toBe(true);
  });

  it("checks blood pressure every 2 weeks for people who need it", () => {
    expect(checkinStatus([], P(["bp"]), now).find((x) => x.id === "bp")).toMatchObject({ every: 14, due: true });
  });

  it("knows each section's questions", () => {
    expect(sectionQuestions("wellbeing", {}).map((q) => q.id)).toEqual(["who1", "who2", "who3", "who4", "who5"]);
    expect(sectionQuestions("bp", { bp_known: "yes" }).map((q) => q.id)).toEqual(["bp_known", "bp"]);
    expect(sectionQuestions("weight", {}).map((q) => q.id)).toEqual(["weight", "waist"]);
  });
});
