import { describe, expect, it } from "vitest";
import { botherBand, botherScore, flagAdvice, weekOf, WEEKS } from "./tinnitus";

describe("tinnitus", () => {
  it("scores the bother check from 0 to 100", () => {
    expect(botherScore({ loud: 0, bother: 0, sleep: 0, focus: 0, worry: 0 })).toBe(0);
    expect(botherScore({ loud: 10, bother: 10, sleep: 10, focus: 10, worry: 10 })).toBe(100);
    expect(botherScore({ loud: 6, bother: 7, sleep: 5, focus: 4, worry: 3 })).toBe(50);
    expect(botherScore({ loud: 20 })).toBe(20); // clamped
  });
  it("bands the score", () => {
    expect(botherBand(10)).toBe("low");
    expect(botherBand(45)).toBe("some");
    expect(botherBand(70)).toBe("high");
  });
  it("sends sudden hearing loss to a doctor today", () => {
    expect(flagAdvice(["sudden"]).level).toBe("urgent");
    expect(flagAdvice(["one"]).level).toBe("soon");
    expect(flagAdvice([]).level).toBe("none");
  });
  it("runs for six weeks", () => {
    expect(WEEKS).toHaveLength(6);
    expect(weekOf(0)).toBe(0);
    expect(weekOf(13)).toBe(1);
    expect(weekOf(100)).toBe(5);
  });
});
