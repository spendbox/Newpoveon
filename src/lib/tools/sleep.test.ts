import { describe, expect, it } from "vitest";
import { bedtime, firstWindow, nextWindow, nightStats } from "./sleep";

describe("sleep reset", () => {
  it("handles bedtimes before and after midnight", () => {
    expect(nightStats({ day: "x", bed: "23:00", up: "06:00", latency: 30, wakeMins: 30, quality: 3 })).toMatchObject({ inBed: 420, asleep: 360 });
    expect(nightStats({ day: "x", bed: "00:30", up: "06:30", latency: 0, wakeMins: 0, quality: 3 }).inBed).toBe(360);
  });
  it("never sets a window under 5.5 hours", () => {
    expect(firstWindow(240)).toBe(330);
    expect(firstWindow(392)).toBe(390);
    expect(nextWindow(330, 0.7)).toBe(330);
  });
  it("grows the window when sleep is efficient", () => {
    expect(nextWindow(360, 0.92)).toBe(375);
    expect(nextWindow(360, 0.87)).toBe(360);
    expect(nextWindow(360, 0.8)).toBe(345);
  });
  it("works out bedtime from wake time", () => {
    expect(bedtime("06:00", 390)).toBe("23:30");
    expect(bedtime("05:00", 330)).toBe("23:30");
  });
});
