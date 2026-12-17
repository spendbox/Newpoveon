import { describe, expect, it } from "vitest";
import { parseRx, parseRxLine } from "./rx";

describe("prescription reader", () => {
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
    expect(parseRxLine("Artemether-lumefantrine 80/480mg 4 tabs bd 3/7")!.plain).toBe("Artemether-lumefantrine 80/480mg: Take 4 tablets, twice a day, for 3 days");
    expect(parseRxLine("Ceftriaxone 1g im stat")!.plain).toBe("Ceftriaxone 1g: As an injection into the muscle, one dose straight away");
  });
  it("reads doses, tablets and other ways of writing the length", () => {
    const r = parseRxLine("1. Vitamin B complex 2 tabs od x 2 weeks")!;
    expect(r.drug).toBe("Vitamin B complex");
    expect(r.dose).toBe("2 tablets");
    expect(r.duration).toBe("for 2 weeks");
    expect(parseRxLine("Salbutamol inhaler 2 puffs prn")!.plain).toBe("Salbutamol inhaler: Take 2 puffs, only when needed");
    expect(parseRxLine("Ibuprofen 400mg tds pc 5days")!.duration).toBe("for 5 days");
    expect(parseRxLine("Cetirizine 10mg 1tab nocte for 7 days")!.dose).toBe("1 tablet");
    expect(parseRxLine("Paracetamol syrup 120mg/5ml 5mls q6h 3/7")!.plain).toBe("Paracetamol syrup 120mg/5ml: Take 5ml, every 6 hours, for 3 days");
  });
  it("flags lines that need a second look, and skips blank lines", () => {
    expect(parseRxLine("Omeprazole 20mg")!.check.length).toBe(2);
    expect(parseRx("Amoxicillin 500mg tds 5/7\n\n  \nOmeprazole 20mg od ac 2/52\n")).toHaveLength(2);
    expect(parseRxLine("   ")).toBeNull();
  });
});
