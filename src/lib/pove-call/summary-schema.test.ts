import { describe, expect, it } from "vitest";
import { coerceSummary, parseSummaryText, SUMMARY_SHAPE } from "./summary-schema";

const good = {
  headline: "Headache and runny nose, likely a cold", told_me: ["Headache since yesterday"], may_be: ["Common cold"], can_do: ["Rest"], warning_signs: ["Stiff neck"], tests: [],
  see_doctor: "not_needed", see_doctor_reason: "", questions_for_doctor: [],
  plan: [{ task: "Drink 8 glasses of water", why: "Helps recovery", how: "Keep a bottle nearby", when: "daily", person: "", tool: "none" }], plan_days: 5,
  requests: [], suggested_tests: [], answer_updates: [], patient_details: { full_name: "", sex: "male", age: 34 },
  med_facts: { for_person: "", age_years: 34, age_months: 0, sex: "male", pregnant: "not_asked", breastfeeding: "not_asked", allergies: [], no_allergies: true, conditions: [], no_conditions: true, medicines: [], no_medicines: true },
  medicines: [{ slug: "paracetamol", reason: "Headache" }], med_review: [], new_people: [],
};

describe("reading the call summary", () => {
  it("reads a reply wrapped in a code fence", () => {
    const s = parseSummaryText("```json\n" + JSON.stringify(good) + "\n```");
    expect(s?.headline).toContain("Headache");
    expect(s?.medicines).toEqual([{ slug: "paracetamol", reason: "Headache" }]);
    expect(s?.plan?.[0].when).toBe("daily");
  });
  it("drops medicines that aren't on the list and fixes unknown values", () => {
    const s = coerceSummary({ ...good, see_doctor: "whenever", medicines: [{ slug: "codeine", reason: "x" }, { slug: "ibuprofen", reason: "y" }], plan: [{ task: "Walk", when: "monthly", tool: "made-up" }], new_people: [{ name: "Ada", relation: "aunt" }] });
    expect(s?.see_doctor).toBe("routine");
    expect(s?.medicines?.map((m) => m.slug)).toEqual(["ibuprofen"]);
    expect(s?.plan?.[0]).toMatchObject({ when: "this_week", tool: "none" });
    expect(s?.new_people?.[0].relation).toBe("other");
  });
  it("fills in missing parts, and refuses things that aren't a summary", () => {
    const s = coerceSummary({ headline: "Short call" });
    expect(s?.told_me).toEqual([]);
    expect(s?.med_facts?.pregnant).toBe("not_asked");
    expect(parseSummaryText("Sorry, I can't")).toBeNull();
    expect(coerceSummary({ told_me: ["x"] })).toBeNull();
  });
  it("describes the shape to the model", () => {
    expect(SUMMARY_SHAPE).toContain("med_facts");
    expect(SUMMARY_SHAPE.length).toBeLessThan(20_000);
  });
});
