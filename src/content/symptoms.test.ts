import { describe, expect, it } from "vitest";
import { SYMPTOM, SYMPTOMS } from "./symptoms";

describe("symptom guides", () => {
  it("have unique slugs and links that point to real guides", () => {
    expect(new Set(SYMPTOMS.map((s) => s.slug)).size).toBe(SYMPTOMS.length);
    for (const s of SYMPTOMS) for (const r of s.related) expect(SYMPTOM[r], `${s.slug} → ${r}`).toBeDefined();
  });
  it("are complete and fit search results", () => {
    for (const s of SYMPTOMS) {
      expect(s.description.length, s.slug).toBeLessThanOrEqual(160);
      expect(s.emergency.length && s.causes.length && s.doNow.length && s.seeDoctor.length && s.faq.length && s.sources.length, s.slug).toBeTruthy();
    }
  });
  it("never call Pove a doctor or promise a price", () => {
    const text = JSON.stringify(SYMPTOMS);
    expect(text).not.toMatch(/Dr\.? Pove|\bfree\b/i);
  });
});
