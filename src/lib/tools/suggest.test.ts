import { describe, expect, it } from "vitest";
import { suggestTools } from "./suggest";
import { factsFromAnswers, mergeFacts, cleanFacts, ageNow, type Person } from "./people";

const today = new Date("2026-12-11T12:00:00Z");
const me = (p: Partial<Person> = {}): Person => ({ id: "me", name: "Me", relation: "me", facts: {}, statuses: {}, ...p });

describe("people facts", () => {
  it("reads a Poveon check's answers", () => {
    const f = factsFromAnswers({ dob: "1980-03-01", sex: "male", height: 175, weight: 90, bp_known: "yes", bp: { sbp: 142, dbp: 91 }, smoking: "current", diabetes_dx: "no" }, "2026-01-01T00:00:00Z");
    expect(f).toMatchObject({ dob: "1980-03-01", sex: "male", height: 175, weight: 90, sbp: 142, dbp: 91, smoker: true, diabetes: false });
    expect(ageNow(f, today)).toBe(46);
  });
  it("ignores a BP that wasn't known", () => {
    expect(factsFromAnswers({ bp_known: "no", bp: { sbp: 120, dbp: 80 } }).sbp).toBeUndefined();
  });
  it("lets newer facts win", () => {
    const f = mergeFacts({ sbp: 150, weight: 90, at: "2026-12-01T00:00:00Z" }, { sbp: 132, at: "2026-12-10T00:00:00Z" }, { sex: "female" });
    expect(f).toMatchObject({ sbp: 132, weight: 90, sex: "female" });
    expect(mergeFacts({ sbp: 132, at: "2026-12-10T00:00:00Z" }, { sbp: 150, at: "2026-01-01T00:00:00Z" }).sbp).toBe(132);
  });
  it("cleans what a browser sends", () => {
    expect(cleanFacts({ sbp: 999, sex: "x", genotype: "CC", smoker: "yes", weight: 70 })).toEqual({ genotype: "CC", weight: 70 });
  });
});

describe("suggestTools", () => {
  it("suggests BP Week and Quit Coach from a check", () => {
    const s = suggestTools(me({ facts: { dob: "1975-01-01", sbp: 145, smoker: true }, statuses: { bp: "act" } }), today).map((x) => x.slug);
    expect(s[0]).toBe("bp-week");
    expect(s).toContain("quit-coach");
    expect(s).toContain("heart-rewind");
  });
  it("suggests mood and sleep help for me only", () => {
    const s = suggestTools(me({ statuses: { mood: "check", sleep: "check" } }), today).map((x) => x.slug);
    expect(s).toEqual(expect.arrayContaining(["mood-steps", "sleep-reset"]));
    const mum = suggestTools({ id: "x", name: "Mama Ngozi", relation: "mother", facts: { dob: "1958-05-05" }, statuses: { mood: "check" } }, today);
    expect(mum.map((x) => x.slug)).not.toContain("mood-steps");
    expect(mum.map((x) => x.slug)).toContain("family-watch");
    expect(mum[0].reason).toContain("Mama");
  });
  it("offers the genotype tool to a child without one", () => {
    const kid = suggestTools({ id: "k", name: "Ada", relation: "child", facts: { dob: "2018-01-01" }, statuses: {} }, today).map((x) => x.slug);
    expect(kid).toContain("genotype");
    expect(kid).not.toContain("lab-explainer");
  });
  it("always has something for me, at most 4", () => {
    const s = suggestTools(me(), today);
    expect(s.length).toBeGreaterThan(0);
    expect(suggestTools(me({ facts: { dob: "1975-01-01", sbp: 150, smoker: true }, statuses: { mood: "act", sleep: "act", anxiety: "check", diabetes: "check" } }), today).length).toBe(4);
  });
});
