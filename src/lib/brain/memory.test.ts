import { describe, expect, it } from "vitest";
import { checkMemory, expected, MEMORY_PARTS, nextStep, replayPart, scoreMemory, sequence, type MemoryPart } from "./memory";
import { band, normalCdf, percentileAmong } from "./norms";

/** Plays a round perfectly up to `span`, then misses twice. */
function play(seed: string, part: MemoryPart, span: number): number[][] {
  const answers: number[][] = [];
  const trials: { length: number; attempt: number; correct: boolean }[] = [];
  for (let step = nextStep(part, trials); step; step = nextStep(part, trials)) {
    const right = step.length <= span;
    const want = expected(part, sequence(seed, part, step.length, step.attempt));
    answers.push(right ? want : want.map((x) => (x + 1) % 10));
    trials.push({ ...step, correct: right });
  }
  return answers;
}

describe("memory test", () => {
  it("makes the same sequence from the same seed, and different ones from different seeds", () => {
    expect(sequence("a", "forward", 6, 0)).toEqual(sequence("a", "forward", 6, 0));
    expect(sequence("a", "forward", 6, 0)).not.toEqual(sequence("b", "forward", 6, 0));
    expect(sequence("a", "forward", 6, 0)).not.toEqual(sequence("a", "forward", 6, 1));
  });
  it("never repeats a number straight after itself, and never repeats a tile", () => {
    for (let i = 0; i < 200; i++) {
      const d = sequence(`s${i}`, "forward", 11, 0);
      expect(d.every((x, j) => j === 0 || x !== d[j - 1])).toBe(true);
      const t = sequence(`s${i}`, "tiles", 10, 0);
      expect(new Set(t).size).toBe(10);
      expect(t.every((x) => x >= 0 && x < 16)).toBe(true);
    }
  });
  it("gives a second try at the same length, and stops after two misses", () => {
    expect(nextStep("forward", [])).toEqual({ length: 3, attempt: 0 });
    expect(nextStep("forward", [{ length: 3, attempt: 0, correct: false }])).toEqual({ length: 3, attempt: 1 });
    expect(nextStep("forward", [{ length: 3, attempt: 0, correct: false }, { length: 3, attempt: 1, correct: true }])).toEqual({ length: 4, attempt: 0 });
    expect(nextStep("forward", [{ length: 3, attempt: 0, correct: false }, { length: 3, attempt: 1, correct: false }])).toBeNull();
  });
  it("replays answers to find the span, backward meaning reverse order", () => {
    expect(replayPart("x", "forward", play("x", "forward", 7))!.span).toBe(7);
    expect(replayPart("x", "backward", play("x", "backward", 5))!.span).toBe(5);
    expect(replayPart("x", "tiles", play("x", "tiles", 6))!.span).toBe(6);
    const seq = sequence("x", "backward", 2, 0);
    expect(replayPart("x", "backward", [seq, seq.map((v) => v), seq])).toBeNull(); // wrong order = miss; too many answers = refused
  });
  it("refuses made-up or unfinished answers", () => {
    expect(replayPart("x", "forward", [[1, 2, 3]])).toBeNull(); // round not finished
    expect(checkMemory("x", { forward: play("x", "forward", 6) })).toBeNull(); // rounds missing
    expect(checkMemory("x", "nonsense")).toBeNull();
    const good = { forward: play("x", "forward", 6), backward: play("x", "backward", 5), tiles: play("x", "tiles", 5) };
    expect(checkMemory("y", good)).toBeNull(); // answers made for another test's sequences
    expect(checkMemory("x", good)!.minMs).toBeGreaterThan(20_000);
  });
  it("scores a typical adult near 100, and better memory higher", () => {
    const at = (f: number, b: number, t: number) => scoreMemory(MEMORY_PARTS.map((p, i) => replayPart("z", p, play("z", p, [f, b, t][i]))!));
    const typical = at(6, 5, 5);
    expect(typical.score).toBeGreaterThan(90);
    expect(typical.score).toBeLessThan(110);
    expect(at(9, 7, 8).score).toBeGreaterThan(typical.score);
    expect(at(9, 7, 8).percentile).toBeGreaterThan(90);
    expect(at(3, 2, 3).percentile).toBeLessThan(10);
    expect(at(11, 10, 10).score).toBeLessThanOrEqual(145);
  });
  it("percentiles and plain words", () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6);
    expect(normalCdf(1.96)).toBeCloseTo(0.975, 3);
    expect(percentileAmong(110, [90, 100, 110, 120])).toBe(63);
    expect(band(100)).toBe("Average");
    expect(band(120)).toBe("Above average");
  });
});
