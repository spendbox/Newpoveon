import { describe, expect, it } from "vitest";
import manifest from "./question-voice.json";
import { EXTRA_LINES, spokenQuestion, spokenStems, touchBefore } from "./lines";
import { QUESTIONS } from "@/lib/questions";

const rec = manifest as Record<string, string>;

describe("Pove's voice for the health check", () => {
  it("every question and lead-in has a recording that matches its words", () => {
    for (const l of EXTRA_LINES) expect(rec[l.key], l.key).toBe(l.text);
    for (const q of QUESTIONS) expect(rec[`q-${q.id}`], q.id).toBe(spokenQuestion(q));
    for (const s of spokenStems(QUESTIONS)) expect(rec[s.key], s.key).toBe(s.text);
  });

  it("gives a progress note near the end of a section, and every third answer a thank-you", () => {
    expect(touchBefore(0, 10)).toBeNull();
    expect(touchBefore(9, 10)?.key).toBe("m-last");
    expect(touchBefore(8, 10)?.key).toBe("m-nearly");
    expect(touchBefore(5, 10)?.key).toBe("m-halfway");
    expect(touchBefore(3, 10)?.key.startsWith("ack-")).toBe(true);
    expect(touchBefore(1, 3)).toBeNull();
  });
});
