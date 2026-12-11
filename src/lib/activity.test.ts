import { describe, expect, it } from "vitest";
import { streak, weekOf } from "./activity";

describe("activity", () => {
  it("gives the Monday-to-Sunday week", () => {
    const w = weekOf("2026-12-11"); // a Friday
    expect(w[0]).toBe("2026-12-07");
    expect(w[6]).toBe("2026-12-13");
    expect(w).toContain("2026-12-11");
  });
  it("counts days in a row", () => {
    expect(streak(["2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"], "2026-12-11")).toBe(4);
    expect(streak(["2026-12-09", "2026-12-10"], "2026-12-11")).toBe(2); // today not yet
    expect(streak(["2026-12-07", "2026-12-09"], "2026-12-11")).toBe(0);
    expect(streak([], "2026-12-11")).toBe(0);
  });
});
