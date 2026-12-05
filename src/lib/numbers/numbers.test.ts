import { describe, expect, it } from "vitest";
import { bodyNumbers, cleanName, milestoneText, validDob } from ".";

describe("body in numbers", () => {
  it("works out rounded lifetime figures", () => {
    const n = bodyNumbers("1992-03-14", "2026-12-05");
    expect(n.beatsText).toBe("1.36 billion");
    expect(n.stats.find((s) => s.key === "moons")?.big).toBe("429");
    expect(n.stats.find((s) => s.key === "walked")?.big).toMatch(/×$/);
    expect(n.next.beats).toBe(1.4e9);
    expect(n.next.on > "2026-12-05").toBe(true);
    expect(milestoneText(n.next.beats)).toBe("1.4 billionth");
  });
  it("never says anything about age, risk or weight", () => {
    const text = JSON.stringify(bodyNumbers("1960-01-01", "2026-12-05"));
    expect(text).not.toMatch(/risk|weight|bmi|age|years old|score/i);
  });
  it("checks dates and names", () => {
    expect(validDob("2030-01-01", "2026-12-05")).toBe(false);
    expect(validDob("1990-02-31", "2026-12-05")).toBe(false);
    expect(validDob("1990-02-28", "2026-12-05")).toBe(true);
    expect(validDob("nonsense", "2026-12-05")).toBe(false);
    expect(cleanName("  Ada!! ")).toBe("Ada");
    expect(cleanName("<script>")).toBe("script");
    expect(cleanName("")).toBeNull();
  });
});
