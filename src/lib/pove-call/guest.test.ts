import { describe, expect, it } from "vitest";
import { ageNow, cleanIntake } from "./intake";
import { GUEST_NOTE, missingNote } from "./facts";

describe("who the patient is, from a call", () => {
  it("keeps only clear details", () => {
    expect(cleanIntake({ full_name: "  Ada   Obi ", sex: "female", age: 34 })).toEqual({ full_name: "Ada Obi", sex: "female", age: 34 });
    expect(cleanIntake({ full_name: "", sex: "unknown", age: 0 })).toEqual({});
    expect(cleanIntake({ full_name: "Unknown", sex: "x", age: 300 })).toEqual({});
    expect(cleanIntake(null)).toEqual({});
  });
  it("ages with time", () => {
    const now = Date.parse("2026-12-16T00:00:00Z");
    expect(ageNow(30, "2025-12-01T00:00:00Z", now)).toBe(31);
    expect(ageNow(30, "2026-11-01T00:00:00Z", now)).toBe(30);
    expect(ageNow(null, null, now)).toBeNull();
  });
});

describe("what Dr. Pove is told", () => {
  it("lists only what's missing", () => {
    expect(missingNote({ name: false, age: false, sex: false })).toBe("");
    const n = missingNote({ name: true, age: true, sex: false });
    expect(n).toContain("first name, age.");
    expect(n).not.toContain("first name, age, sex");
  });
  it("knows a guest isn't logged in", () => {
    expect(GUEST_NOTE).toContain("NOT LOGGED IN");
    expect(GUEST_NOTE).toMatch(/never make your help depend on it/i);
  });
});
