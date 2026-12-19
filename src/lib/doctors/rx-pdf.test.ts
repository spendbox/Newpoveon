import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { buildRxPdf, pdfSafe } from "./rx-pdf";
import { parseRx } from "./rx";

const sample = {
  ref: "RX-7K2M9Q", date: new Date("2026-12-19T10:00:00Z"),
  patient: { name: "Adaeze Okafor", age: "34 years", sex: "Female", weight: "68 kg", phone: "0803 000 0000", address: "12 Herbert Macaulay Way, Yaba, Lagos" },
  diagnosis: "Uncomplicated urinary tract infection",
  rx: parseRx("Nitrofurantoin 100mg po bd x 5/7\nParacetamol 1g po tds prn x 3/7"),
  advice: "Drink plenty of water. Come back if you get a fever, back pain or vomiting.",
  followUp: "Review in 1 week if not better",
  doctor: { name: "Dr. Chidi Eze", mdcn: "MDCN 12345" },
  company: { name: "Poveon LTD", rc: "RC 8921141", address: "Yaba, Lagos, Nigeria", phone: "09167015451", email: "hello@poveon.com", site: "poveon.com" },
};

describe("prescription PDF", () => {
  it("makes a valid one-page A4 PDF", async () => {
    const bytes = await buildRxPdf(sample);
    if (process.env.RX_PDF_OUT) (await import("node:fs")).writeFileSync(process.env.RX_PDF_OUT, bytes);
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    expect(Math.round(doc.getPage(0).getWidth())).toBe(595);
  });
  it("flows onto more pages for a long prescription", async () => {
    const rx = parseRx(Array.from({ length: 20 }, (_, i) => `Medicine${i} 500mg po tds x 5/7 after meals with plenty of water every single day`).join("\n"));
    const doc = await PDFDocument.load(await buildRxPdf({ ...sample, rx, advice: "Rest. ".repeat(200) }));
    expect(doc.getPageCount()).toBeGreaterThan(1);
  });
  it("swaps characters the PDF fonts can't draw", () => {
    expect(pdfSafe("Take ½ tab – 5µg “daily”")).toBe('Take 1/2 tab - 5mcg "daily"');
  });
});
