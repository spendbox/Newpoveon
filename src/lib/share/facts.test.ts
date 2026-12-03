import { describe, expect, it } from "vitest";
import { factMessage, factN, factWords, parseFact } from "./facts";

describe("shareable fun facts", () => {
  it("only accepts fact kinds and sensible numbers", () => {
    expect(parseFact("days", "12000")).toEqual({ kind: "days", n: 12000 });
    expect(parseFact("risk", "5")).toBeNull();
    expect(parseFact("days", "-1")).toBeNull();
    expect(parseFact("days", "999999")).toBeNull();
    expect(parseFact("beats", "1e9")).toBeNull();
  });
  it("keeps sleep years to one decimal", () => {
    expect(factN("sleep", 9.47)).toBe(95);
    expect(factWords("sleep", 95).big).toBe("9.5 years");
  });
  it("never talks about health risk", () => {
    for (const k of ["days", "beats", "sleep", "breaths"] as const) expect(factMessage(k, 100)).not.toMatch(/risk|disease|diabetes|pressure/i);
  });
});
