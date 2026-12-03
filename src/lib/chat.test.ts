import { describe, expect, it } from "vitest";
import { cleanName, leadIn, reaction } from "./chat";
import { QUESTIONS } from "./questions";

describe("chat guide", () => {
  it("cleans names", () => {
    expect(cleanName("  ada  obi ")).toBe("Ada");
    expect(cleanName("<script>")).toBe("Script");
    expect(cleanName("123")).toBe("");
    expect(cleanName("Ọlá")).toBe("Ọlá");
  });
  it("uses the name when given", () => {
    expect(leadIn("dob", "Ada")).toContain("Ada");
    expect(leadIn("dob")).not.toContain("undefined");
    expect(reaction("dob", "1990-01-01", "Ada")).toContain("Ada");
  });
  it("only ever reacts calmly to feelings, mood and worry", () => {
    for (const q of QUESTIONS.filter((x) => /^(who|phq|gad)\d$/.test(x.id))) {
      for (const v of ["0", "1", "2", "3", "4", "5"]) expect(reaction(q.id, v)).toBe("Thanks for sharing that.");
    }
  });
  it("never mentions risk or numbers about health in replies", () => {
    for (const q of QUESTIONS) {
      const opts = "options" in q ? q.options.map((o) => o.value) : ["x"];
      for (const v of opts) {
        const r = reaction(q.id, v) ?? "";
        expect(r).not.toMatch(/risk|danger|high|bad|worr|obes|overweight/i);
      }
    }
  });
});
