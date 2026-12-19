import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { buildRxPdf, pdfSafe } from "./rx-pdf";
import { parseRx } from "./rx";

const sample = {
  ref: "RX-7K2M9Q", date: new Date("2026-12-19T10:00:00Z"),
  patient: { name: "Adaeze Okafor", age: "34 years", sex: "Female", weight: "68 kg", phone: "0803 000 0000", address: "12 Herbert Macaulay Way, Yaba, Lagos" },
  diagnosis: "Uncomplicated urinary tract infection",
  rx: parseRx("Nitrofurantoin 100mg po bd x 5/7\nParacetamol 1g po tds prn x 3/7\nAmoxicillin 500mg 1 cap tds pc x 5/7\nORS sachets as directed"),
  verifyUrl: "https://poveon.com/v/RX-7K2M9Q",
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
  it("draws the doctor's signature, and skips a broken one", async () => {
    // A 2x1 dark-blue PNG stands in for a signature (RX_SIG can point at a real one for a visual check).
    const fs = await import("node:fs");
    const png = process.env.RX_SIG ? new Uint8Array(fs.readFileSync(process.env.RX_SIG)) : new Uint8Array(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAADklEQVR4nGPglrf6D8IACY0CxyeQ6T0AAAAASUVORK5CYII=", "base64"));
    const signed = await buildRxPdf({ ...sample, doctor: { ...sample.doctor, signature: png } });
    if (process.env.RX_PDF_OUT) fs.writeFileSync(process.env.RX_PDF_OUT.replace(/\.pdf$/, "-signed.pdf"), signed);
    expect(signed.length).toBeGreaterThan((await buildRxPdf(sample)).length);
    const broken = await buildRxPdf({ ...sample, doctor: { ...sample.doctor, signature: new Uint8Array([1, 2, 3]) } });
    expect((await PDFDocument.load(broken)).getPageCount()).toBe(1);
  });
  it("swaps characters the PDF fonts can't draw", () => {
    expect(pdfSafe("Take ½ tab – 5µg “daily”")).toBe('Take 1/2 tab - 5mcg "daily"');
  });
});
