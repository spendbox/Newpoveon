import { describe, expect, it } from "vitest";
import { ageFromZ, BA_WORDS, checkBrainAge } from "./brain-age";
import { words } from "./focus";
import { expected, nextStep, sequence } from "./memory";

function memory(seed: string, span: number) {
  const answers: number[][] = [];
  const trials: { length: number; attempt: number; correct: boolean }[] = [];
  for (let s = nextStep("forward", trials); s; s = nextStep("forward", trials)) {
    const want = expected("forward", sequence(seed, "forward", s.length, s.attempt));
    const right = s.length <= span;
    answers.push(right ? want : want.map((x) => (x + 1) % 10));
    trials.push({ ...s, correct: right });
  }
  return answers;
}
const play = (seed: string, o: { ms: number; span: number; focusMs: number; age: number | null }) => ({
  age: o.age,
  reaction: { times: [o.ms, o.ms + 10, o.ms - 10, o.ms + 5, o.ms - 5], early: 0 },
  memory: memory(seed, o.span),
  focus: words(seed, BA_WORDS).map((w) => ({ c: w.ink, ms: w.clash ? o.focusMs + 120 : o.focusMs })),
});

describe("brain age", () => {
  it("maps results to an age along the line, kept between 18 and 90", () => {
    expect(ageFromZ(0)).toBe(40);
    expect(ageFromZ(0.5)).toBe(20);
    expect(ageFromZ(-1)).toBe(80);
    expect(ageFromZ(3)).toBe(18);
    expect(ageFromZ(-5)).toBe(90);
  });
  it("an average adult gets about 40; sharper is younger, slower is older", () => {
    const avg = checkBrainAge("s1", play("s1", { ms: 300, span: 6, focusMs: 840, age: null }))!;
    const age = Number(avg.headline!.value);
    expect(age).toBeGreaterThanOrEqual(30);
    expect(age).toBeLessThanOrEqual(50);
    const sharp = checkBrainAge("s1", play("s1", { ms: 240, span: 8, focusMs: 650, age: 30 }))!;
    expect(sharp.headline!.value).toBeLessThan(age);
    expect(sharp.note).toMatch(/years? (younger|older) than your real age|same as your real age/);
    const slow = checkBrainAge("s1", play("s1", { ms: 380, span: 4, focusMs: 1150, age: 30 }))!;
    expect(slow.headline!.value).toBeGreaterThan(age);
    expect(slow.parts.map((p) => p.title)).toEqual(["Speed", "Memory", "Focus"]);
  });
  it("refuses made-up or unfinished answers and odd ages", () => {
    const ok = play("s2", { ms: 300, span: 6, focusMs: 840, age: 40 });
    expect(checkBrainAge("s2", ok)).not.toBeNull();
    expect(checkBrainAge("s2", { ...ok, age: 7 })).toBeNull();
    expect(checkBrainAge("s2", { ...ok, focus: ok.focus.slice(1) })).toBeNull();
    expect(checkBrainAge("s2", { ...ok, memory: ok.memory.slice(0, 1) })).toBeNull();
    expect(checkBrainAge("s2", { ...ok, reaction: { times: [10, 10, 10, 10, 10], early: 0 } })).toBeNull();
  });
});
