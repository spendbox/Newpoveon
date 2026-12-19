import { describe, expect, it } from "vitest";
import { parseRx, parseRxLine } from "./rx";

describe("prescription reader", () => {
  it("reads how often in plain English (never 'twice daily' as once a day)", () => {
    expect(parseRxLine("Metronidazole 400mg 1 tablet twice daily x 7 days")!.often).toBe("twice a day");
    expect(parseRxLine("Ibuprofen 400mg orally three times daily for 5 days")!.often).toBe("three times a day");
    expect(parseRxLine("Loratadine 10mg once a day at night for 2 weeks")!.often).toBe("once a day, at night");
    expect(parseRxLine("Paracetamol 1g every 6 hours when needed x 3/7")!.often).toBe("every 6 hours, only when needed");
    expect(parseRxLine("Ibuprofen 400mg orally three times daily for 5 days")!.extra).toBe("");
  });
  it("reads the form written first or before the number, and that tablets are swallowed", () => {
    const a = parseRxLine("Tab Paracetamol 1g tds x 3/7")!;
    expect([a.drug, a.route]).toEqual(["Paracetamol", "by mouth"]);
    const b = parseRxLine("Amoxicillin 500mg tab 1 tds 5/7")!;
    expect([b.dose, b.route, b.extra]).toEqual(["1 tablet", "by mouth", ""]);
    const c = parseRxLine("Syrup Amoxicillin 250mg/5ml 5ml tds x 5/7")!;
    expect([c.drug, c.dose, c.route]).toEqual(["Amoxicillin", "5ml", "by mouth"]);
    const d = parseRxLine("Inj Artesunate 120mg IV stat")!;
    expect([d.drug, d.route]).toEqual(["Artesunate", "into a vein (drip or injection)"]);
    expect(parseRxLine("Loratadine 10mg od x 5/7")!.route).toBe(""); // not written, not guessed
    expect(parseRxLine("Salbutamol inhaler 2 puffs prn")!.route).toBe("breathed in (inhaler)");
  });
  it("reads the usual shorthand", () => {
    const r = parseRxLine("Amoxicillin 500mg po tds x 5/7")!;
    expect(r.drug).toBe("Amoxicillin");
    expect(r.strength).toBe("500mg");
    expect(r.route).toBe("by mouth");
    expect(r.often).toBe("three times a day");
    expect(r.duration).toBe("for 5 days");
    expect(r.plain).toBe("Amoxicillin 500mg: By mouth, three times a day, for 5 days");
    expect(r.check).toEqual([]);
  });
  it("understands bd, nocte, prn, stat, weeks and months", () => {
    expect(parseRxLine("Metformin 500mg bd pc 3/12")!.plain).toBe("Metformin 500mg: Twice a day, after food, for 3 months");
    expect(parseRxLine("Amlodipine 5mg nocte 2/52")!.plain).toBe("Amlodipine 5mg: At night, for 2 weeks");
    expect(parseRxLine("Paracetamol 1g qds prn 3/7")!.often).toBe("four times a day, only when needed");
    expect(parseRxLine("Artemether-lumefantrine 80/480mg 4 tabs bd 3/7")!.plain).toBe("Artemether-lumefantrine 80/480mg: Take 4 tablets, by mouth, twice a day, for 3 days");
    expect(parseRxLine("Ceftriaxone 1g im stat")!.plain).toBe("Ceftriaxone 1g: As an injection into the muscle, one dose straight away");
  });
  it("reads doses, tablets and other ways of writing the length", () => {
    const r = parseRxLine("1. Vitamin B complex 2 tabs od x 2 weeks")!;
    expect(r.drug).toBe("Vitamin B complex");
    expect(r.dose).toBe("2 tablets");
    expect(r.duration).toBe("for 2 weeks");
    expect(parseRxLine("Salbutamol inhaler 2 puffs prn")!.plain).toBe("Salbutamol inhaler: Take 2 puffs, breathed in (inhaler), only when needed");
    expect(parseRxLine("Ibuprofen 400mg tds pc 5days")!.duration).toBe("for 5 days");
    expect(parseRxLine("Cetirizine 10mg 1tab nocte for 7 days")!.dose).toBe("1 tablet");
    expect(parseRxLine("Paracetamol syrup 120mg/5ml 5mls q6h 3/7")!.plain).toBe("Paracetamol syrup 120mg/5ml: Take 5ml, by mouth, every 6 hours, for 3 days");
  });
  it("flags lines that need a second look, and skips blank lines", () => {
    expect(parseRxLine("Omeprazole 20mg")!.check.length).toBe(2);
    expect(parseRx("Amoxicillin 500mg tds 5/7\n\n  \nOmeprazole 20mg od ac 2/52\n")).toHaveLength(2);
    expect(parseRxLine("   ")).toBeNull();
  });
});
