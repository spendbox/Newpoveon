import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { POVEON_PATHS } from "@/components/poveon-mark";
import type { RxLine } from "./rx";

/**
 * Draws a prescription as an A4 PDF (pure: no database, so it can be tested). Built-in PDF fonts only
 * read basic Latin letters, so curly quotes, µ, ½ and the like are swapped for plain ones first.
 */
export type RxPdfData = {
  ref: string; date: Date;
  patient: { name: string; age?: string | null; sex?: string | null; weight?: string | null; phone?: string | null; address?: string | null };
  diagnosis?: string; rx: Pick<RxLine, "raw" | "plain">[]; advice?: string; followUp?: string;
  doctor: { name: string; mdcn?: string | null; /** PNG bytes of the doctor's signature, drawn above the line. */ signature?: Uint8Array | null };
  company: { name: string; rc: string; address: string; phone: string; email: string; site: string };
};

const INK = rgb(0.086, 0.106, 0.133), MUTED = rgb(0.35, 0.38, 0.43), LINE = rgb(0.84, 0.86, 0.88);
const GREEN = rgb(0.075, 0.435, 0.345), SOFT = rgb(0.93, 0.97, 0.955);
const W = 595.28, H = 841.89, M = 44;

/** Swap characters the built-in fonts can't draw. */
export function pdfSafe(s: string): string {
  return String(s ?? "")
    .replace(/[‘’ʼ′]/g, "'").replace(/[“”″]/g, '"').replace(/[–—−]/g, "-").replace(/…/g, "...")
    .replace(/[µμ]/g, "mc").replace(/½/g, "1/2").replace(/¼/g, "1/4").replace(/¾/g, "3/4")
    .replace(/≥/g, ">=").replace(/≤/g, "<=").replace(/×/g, "x").replace(/₦/g, "N").replace(/•/g, "-")
    .replace(/[\u00A0\u2007\u202F]/g, " ")
    .replace(/[^\x20-\x7E\n\u00A1-\u00FF]/g, "");
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const para of pdfSafe(text).split(/\n/)) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= width) { line = next; continue; }
      if (line) out.push(line);
      line = word;
      while (font.widthOfTextAtSize(line, size) > width && line.length > 1) { // one very long word
        let cut = line.length - 1;
        while (cut > 1 && font.widthOfTextAtSize(line.slice(0, cut), size) > width) cut--;
        out.push(line.slice(0, cut)); line = line.slice(cut);
      }
    }
    out.push(line);
  }
  return out;
}

export async function buildRxPdf(d: RxPdfData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Prescription ${d.ref}`);
  pdf.setAuthor(d.company.name);
  pdf.setCreator(d.company.name);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page: PDFPage = pdf.addPage([W, H]);
  let y = H;

  const text = (s: string, x: number, yy: number, size: number, font = reg, color = INK) => page.drawText(pdfSafe(s), { x, y: yy, size, font, color });
  const para = (s: string, x: number, width: number, size: number, font = reg, color = INK, lead = 1.35) => {
    for (const l of wrap(s, font, size, width)) { ensure(size * lead); text(l, x, y - size, size, font, color); y -= size * lead; }
  };
  const ensure = (need: number) => {
    if (y - need > 120) return;
    page = pdf.addPage([W, H]);
    y = H - M;
    text(`Prescription ${d.ref} (continued)`, M, y - 10, 9, reg, MUTED);
    y -= 26;
  };
  const label = (s: string) => { ensure(30); y -= 14; text(s.toUpperCase(), M, y - 8, 8.5, bold, GREEN); y -= 16; };

  // Header band: logo, company, title.
  page.drawRectangle({ x: 0, y: H - 96, width: W, height: 96, color: SOFT });
  page.drawRectangle({ x: 0, y: H - 100, width: W, height: 4, color: GREEN });
  const s = 0.085, lx = M, ly = H - 30; // logo 34pt square
  page.drawSvgPath(POVEON_PATHS.top, { x: lx, y: ly, scale: s, color: rgb(0.56, 0.83, 0.75) });
  page.drawSvgPath(POVEON_PATHS.left, { x: lx, y: ly, scale: s, color: rgb(0.25, 0.66, 0.54) });
  page.drawSvgPath(POVEON_PATHS.big, { x: lx, y: ly, scale: s, color: GREEN });
  text(d.company.name.replace(/\s+LTD$/i, ""), lx + 42, H - 54, 20, bold);
  text(`${d.company.name} · ${d.company.rc}`, lx + 42, H - 68, 8, reg, MUTED);
  text(`${d.company.address} · ${d.company.phone}`, lx + 42, H - 79, 8, reg, MUTED);
  const title = "PRESCRIPTION";
  text(title, W - M - bold.widthOfTextAtSize(title, 16), H - 46, 16, bold, GREEN);
  const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" }).format(d.date);
  for (const [i, l] of [`Ref ${d.ref}`, when].entries()) text(l, W - M - reg.widthOfTextAtSize(pdfSafe(l), 9.5), H - 62 - i * 13, 9.5, reg, MUTED);
  y = H - 118;

  // Patient details, in two columns.
  label("Patient");
  const p = d.patient;
  const fields: [string, string | null | undefined][] = [["Name", p.name], ["Age", p.age], ["Sex", p.sex], ["Weight", p.weight], ["Phone", p.phone], ["Address", p.address]];
  const shown = fields.filter(([, v]) => v && String(v).trim());
  const colW = (W - M * 2) / 2;
  for (let i = 0; i < shown.length; i += 2) {
    const row = shown.slice(i, i + 2);
    let tallest = 0;
    row.forEach(([k, v], j) => {
      const x = M + j * colW;
      text(k, x, y - 9, 8.5, reg, MUTED);
      const lines = wrap(String(v), k === "Name" ? bold : reg, k === "Name" ? 12 : 10.5, colW - 14);
      lines.forEach((l, n) => text(l, x, y - 24 - n * 14, k === "Name" ? 12 : 10.5, k === "Name" ? bold : reg));
      tallest = Math.max(tallest, 18 + lines.length * 14);
    });
    y -= tallest + 6;
  }

  if (d.diagnosis?.trim()) { label("Reason / diagnosis"); para(d.diagnosis, M, W - M * 2, 10.5); }

  // Medicines.
  label("Medicines");
  text("Rx", M, y - 26, 28, bold, GREEN);
  y -= 6;
  d.rx.forEach((r, i) => {
    ensure(40);
    const x = M + 46, width = W - x - M;
    text(`${i + 1}.`, x - 2, y - 12, 11, bold);
    const before = y;
    para(r.raw, x + 16, width - 16, 11.5, bold);
    if (r.plain && r.plain.trim().toLowerCase() !== r.raw.trim().toLowerCase()) para(r.plain, x + 16, width - 16, 9.5, reg, MUTED);
    y -= 8;
    page.drawLine({ start: { x: x + 16, y: y + 3 }, end: { x: W - M, y: y + 3 }, thickness: 0.5, color: LINE });
    if (before - y < 20) y -= 4;
  });

  if (d.advice?.trim()) { label("Advice"); para(d.advice, M, W - M * 2, 10.5); }
  if (d.followUp?.trim()) { label("Follow-up"); para(d.followUp, M, W - M * 2, 10.5); }

  // Prescriber and signature, kept together near the bottom of the last page.
  if (y < 200) { page = pdf.addPage([W, H]); y = H - M; }
  const sy = 150;
  page.drawLine({ start: { x: M, y: sy + 70 }, end: { x: W - M, y: sy + 70 }, thickness: 0.6, color: LINE });
  text("Prescribed by", M, sy + 50, 8.5, reg, MUTED);
  text(d.doctor.name, M, sy + 33, 13, bold);
  if (d.doctor.mdcn) text(d.doctor.mdcn, M, sy + 18, 10, reg, MUTED);
  const sx = W - M - 200;
  if (d.doctor.signature?.length) {
    try {
      const img = await pdf.embedPng(d.doctor.signature);
      const k = Math.min(200 / img.width, 44 / img.height);
      page.drawImage(img, { x: sx + 4, y: sy + 24, width: img.width * k, height: img.height * k });
    } catch { /* a broken picture leaves the line blank to sign by hand */ }
  }
  page.drawLine({ start: { x: sx, y: sy + 22 }, end: { x: W - M, y: sy + 22 }, thickness: 0.8, color: INK });
  text("Signature and stamp", sx, sy + 9, 8.5, reg, MUTED);

  // Footer on every page.
  const pages = pdf.getPages();
  pages.forEach((pg, i) => {
    pg.drawLine({ start: { x: M, y: 64 }, end: { x: W - M, y: 64 }, thickness: 0.5, color: LINE });
    const foot = pdfSafe(`Ref ${d.ref} · Questions about this prescription? Call ${d.company.phone} or email ${d.company.email}`);
    pg.drawText(foot, { x: M, y: 48, size: 8, font: reg, color: MUTED });
    pg.drawText(pdfSafe(`Take medicines exactly as written. Don't share them. In an emergency, call 112. · ${d.company.site}`), { x: M, y: 36, size: 8, font: reg, color: MUTED });
    if (pages.length > 1) { const n = `Page ${i + 1} of ${pages.length}`; pg.drawText(n, { x: W - M - reg.widthOfTextAtSize(n, 8), y: 48, size: 8, font: reg, color: MUTED }); }
  });
  return pdf.save();
}
