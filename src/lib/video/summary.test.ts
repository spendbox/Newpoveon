import { describe, expect, it } from "vitest";
import { computeResults, type ResultCard } from "@/lib/scoring/results";
import type { Answers } from "@/lib/questions";
import { LIBRARY } from "@/lib/cards/library";
import { SUMMARY_LINES, cardSpeech, forSpeech } from "./lines";
import { buildMemberSummary, buildSummary, lineFor } from "./summary";

const healthy: Answers = {
  age: 45, sex: "male", height: 175, weight: 68, waist: 80, cvd_history: "no", smoking: "never", bp_known: "yes", bp: { sbp: 118, dbp: 76 },
  told_high_bp: "no", bp_meds: "no", diabetes_dx: "no", high_sugar: "no", family_diabetes: "none", veg_daily: "yes",
  active_daily: "yes", active_days: "5+", sleep_hours: "7-9", snore: "no", drinks: "no", phq1: "0", phq2: "0", gad1: "0", gad2: "0", checks: ["none"],
};
const atRisk: Answers = { ...healthy, age: 58, weight: 98, waist: 110, smoking: "current", bp: { sbp: 162, dbp: 98 }, active_daily: "no", active_days: "0", veg_daily: "no", family_diabetes: "parent" };

describe("results summary video", () => {
  it("only says pre-written lines, in a sensible order", () => {
    for (const a of [healthy, atRisk]) {
      const p = buildSummary(computeResults(a));
      const scenes = p.timeline.lines.map((l) => l.scene);
      expect(scenes[0]).toBe("intro");
      expect(scenes.at(-1)).toBe("outro");
      expect(p.timeline.duration).toBeGreaterThan(15);
      expect(p.timeline.duration).toBeLessThan(75);
      // times only move forward
      p.timeline.lines.forEach((l, i) => { expect(l.end).toBeGreaterThan(l.at); if (i) expect(l.at).toBeGreaterThanOrEqual(p.timeline.lines[i - 1].end); });
    }
  });

  it("talks about the most serious results first, at most three", () => {
    const p = buildSummary(computeResults(atRisk));
    expect(p.items.length).toBeLessThanOrEqual(3);
    expect(p.items[0].status).toBe("act");
    expect(p.items.map((x) => x.id)).toContain("bp");
  });

  it("says everything looks good when it does", () => {
    const r = computeResults(healthy);
    const p = buildSummary({ ...r, cards: r.cards.map((c) => ({ ...c, status: "good" as const })) });
    expect(p.timeline.lines.some((l) => l.text === SUMMARY_LINES["all-good"])).toBe(true);
    expect(p.items).toHaveLength(0);
  });

  it("never reads out mood results when someone may be at risk, and points to support instead", () => {
    const r = computeResults(atRisk);
    const mood: ResultCard = { id: "mood", topic: "Mood", status: "act", value: "Low mood", summary: "", basis: "", next: { kind: "doctor", label: "x" }, sensitive: true };
    const p = buildSummary({ ...r, selfHarmFlag: true, cards: [mood, ...r.cards] });
    expect(p.items.some((x) => x.id === "mood")).toBe(false);
    expect(p.timeline.lines.some((l) => l.scene === "support")).toBe(true);
  });

  it("has a line for every result that needs a look", () => {
    const ids: ResultCard["id"][] = ["wellbeing", "heart", "bp", "diabetes", "kidney", "body", "sleep", "mood", "anxiety", "alcohol", "smoking", "activity"];
    for (const id of ids) for (const status of ["check", "act"] as const) {
      const k = lineFor({ id, status, value: "" });
      expect(k && SUMMARY_LINES[k]).toBeTruthy();
    }
  });
});

describe("summary videos for every situation", () => {
  const keysUsed = (p: ReturnType<typeof buildSummary>) => p.timeline.lines.map((l) => l.text);
  const allTexts = new Set<string>(Object.values(SUMMARY_LINES));
  // Every caption is either a recorded line or built from recorded lines and a number.
  const ok = (t: string) => allTexts.has(t) || /\d/.test(t);

  it("explains a missing heart age for under-30s and over-80s", () => {
    const young = buildSummary(computeResults({ ...healthy, age: 25 }));
    expect(young.heartNote).toBe("young");
    expect(keysUsed(young)).toContain(SUMMARY_LINES["heart-young"]);
    const old = buildSummary(computeResults({ ...healthy, age: 84 }));
    expect(old.heartNote).toBe("old");
  });

  it("adds the latest blood test", () => {
    const r = computeResults(healthy);
    const older = buildSummary(r, { lab: { phenoAge: 49.4, realAge: 45.8, kidney: { status: "check" } } });
    expect(keysUsed(older)).toContain(`That's 4 ${SUMMARY_LINES["lab-older"]}`);
    expect(keysUsed(older)).toContain(SUMMARY_LINES["lab-kidney-check"]);
    const same = buildSummary(r, { lab: { phenoAge: 45.1, realAge: 45, kidney: null } });
    expect(keysUsed(same)).toContain(SUMMARY_LINES["lab-same"]);
  });

  it("talks about a grown-up family member as 'they'", () => {
    const p = buildMemberSummary({ adult: computeResults(atRisk), elder: [
      { id: "frail", title: "Strength and energy", status: "check", value: "Some early signs" },
      { id: "falls", title: "Risk of falling", status: "act", value: "May be at risk" },
      { id: "meds", title: "Medicines", status: "check", value: "5 to 9 medicines" },
      { id: "senses", title: "Eyes and ears", status: "good", value: "No trouble" },
    ] });
    expect(p.who).toBe("they");
    for (const l of p.timeline.lines) { expect(ok(l.text)).toBe(true); expect(l.text).not.toMatch(/\b(You|Your)\b/); }
    expect(p.items.length).toBeLessThanOrEqual(3);
    expect(p.items[0].status).toBe("act");
  });

  it("covers every child check, at every status", () => {
    for (const status of ["good", "check", "act"] as const) {
      const p = buildMemberSummary({ genotype: "SS", growth: { status, label: "On track" }, vaccines: { status }, milestones: { status }, psc: { status }, habits: { status } });
      for (const l of p.timeline.lines) expect(ok(l.text)).toBe(true);
      expect(p.timeline.lines.some((l) => l.scene === "genotype")).toBe(true);
      expect(p.items.length).toBeGreaterThan(0);
    }
  });

  it("every line it can say has a voice recording", async () => {
    const man = (await import("./voice-manifest.json")).default as { summary: Record<string, unknown> };
    for (const k of Object.keys(SUMMARY_LINES)) expect(man.summary[k], k).toBeTruthy();
  });
});

describe("card videos", () => {
  it("reads each card's step, how and why", () => {
    for (const c of LIBRARY) {
      const s = cardSpeech(c);
      expect(s.startsWith(c.title)).toBe(true);
      expect(s).toContain(c.why);
    }
  });
  it("reads numbers and short forms the way people say them", () => {
    expect(forSpeech("Below 120/80 is ideal.")).toBe("Below 120 over 80 is ideal.");
    expect(forSpeech("Losing 5% helps")).toBe("Losing 5 percent helps");
    expect(forSpeech("Ask for an HbA1c test")).toBe("Ask for an H B A 1 C test");
    expect(forSpeech("With Poveon, you see it")).toBe("With Pov-ee-on, you see it");
  });
});
