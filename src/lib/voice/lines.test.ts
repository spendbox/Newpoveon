import { describe, expect, it } from "vitest";
import manifest from "./question-voice.json";
import { spokenQuestion, spokenStems, VOICE_INTRO } from "./lines";
import { QUESTIONS } from "@/lib/questions";

const rec = manifest as Record<string, string>;

describe("Pove's voice for the health check", () => {
  it("every question and lead-in has a recording that matches its words", () => {
    expect(rec.intro).toBe(VOICE_INTRO);
    for (const q of QUESTIONS) expect(rec[`q-${q.id}`], q.id).toBe(spokenQuestion(q));
    for (const s of spokenStems(QUESTIONS)) expect(rec[s.key], s.key).toBe(s.text);
  });
});
