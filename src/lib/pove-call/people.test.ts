import { describe, expect, it } from "vitest";
import { SUMMARY_PROMPT, SYSTEM_PROMPT } from "./prompt";
import { cleanNewPeople, guessDob } from "./util";

describe("people from a call", () => {
  it("keeps real people, drops ones already in My family, and caps at 3", () => {
    const out = cleanNewPeople([
      { name: "Tobi", relation: "child", sex: "male", age_years: 6, family: "The Okafors" },
      { name: "Mama Ngozi", relation: "mother", sex: "female", age_years: 64, family: "" },
      { name: "  ", relation: "child", sex: "male", age_years: 3, family: "" },
      { name: "Chidi", relation: "sibling", sex: "unknown", age_years: -1, family: "" },
      { name: "Tobi", relation: "child", sex: "male", age_years: 6, family: "" },
      { name: "Kemi", relation: "cousin", sex: "female", age_years: 500, family: "" },
      { name: "Ada", relation: "spouse", sex: "female", age_years: 30, family: "" },
    ], ["Mama Ngozi Eze"]);
    expect(out.map((p) => p.name)).toEqual(["Tobi", "Chidi", "Kemi"]);
    expect(out[0]).toEqual({ name: "Tobi", relation: "child", sex: "male", age_years: 6, family: "The Okafors" });
    expect(out[2]).toMatchObject({ relation: "other", age_years: -1 });
    expect(cleanNewPeople("nope")).toEqual([]);
  });

  it("keeps a saved profile's id", () => {
    expect(cleanNewPeople([{ name: "Tobi", relation: "child", sex: "male", age_years: 6, family: "", saved_id: "abc" }])[0].saved_id).toBe("abc");
  });

  it("guesses a date of birth that gives the right age", () => {
    expect(guessDob(30, new Date(2026, 11, 16))).toBe("1996-07-01");
    expect(guessDob(30, new Date(2026, 0, 10))).toBe("1995-07-01");
    expect(guessDob(0)).toBe("");
    expect(guessDob(-1)).toBe("");
  });

  it("tells Dr. Pove he offers, never saves", () => {
    expect(SYSTEM_PROMPT).toContain("you never save anyone yourself");
    expect(SUMMARY_PROMPT).toContain("new_people");
  });
});
