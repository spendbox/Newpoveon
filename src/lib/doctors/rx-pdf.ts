import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import QRCode from "qrcode";
import { POVEON_PATHS } from "@/components/poveon-mark";
import type { RxLine } from "./rx";

/**
 * Draws a prescription as an A4 PDF (pure: no database, so it can be tested). Built-in PDF fonts only
 * read basic Latin letters, so curly quotes, µ, ½ and the like are swapped for plain ones first.
 */
export type RxPdfData = {
  ref: string; date: Date;
  patient: { name: string; age?: string | null; sex?: string | null; weight?: string | null; phone?: string | null; address?: string | null };
  diagnosis?: string; rx: (Pick<RxLine, "raw" | "plain"> & Partial<Pick<RxLine, "drug" | "strength" | "dose" | "route" | "often" | "timing" | "duration">>)[]; advice?: string; followUp?: string;
  /** Where a pharmacist can check the prescription is real (drawn as a QR code). */
  verifyUrl?: string;
  doctor: { name: string; mdcn?: string | null; /** PNG bytes of the doctor's signature, drawn above the line. */ signature?: Uint8Array | null };
  company: { name: string; rc: string; address: string; phone: string; email: string; site: string };
};

const INK = rgb(0.063, 0.133, 0.114), MUTED = rgb(0.37, 0.44, 0.42), FAINT = rgb(0.55, 0.6, 0.58), LINE = rgb(0.85, 0.89, 0.875);
const GREEN = rgb(0.075, 0.435, 0.345), MINT = rgb(0.56, 0.83, 0.75), MID = rgb(0.25, 0.66, 0.54);
const SOFT = rgb(0.945, 0.973, 0.962), ZEBRA = rgb(0.972, 0.984, 0.979), WHITE = rgb(1, 1, 1);
const W = 595.28, H = 841.89, M = 40, CW = W - M * 2;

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
  const mono = await pdf.embedFont(StandardFonts.Courier);
  let page: PDFPage = pdf.addPage([W, H]);
  let y = H;
  const BOTTOM = 96; // keep clear of the footer

  const text = (s: string, x: number, yy: number, size: number, font = reg, color: RGB = INK) => page.drawText(pdfSafe(s), { x, y: yy, size, font, color });
  const right = (s: string, xr: number, yy: number, size: number, font = reg, color: RGB = INK) => text(s, xr - font.widthOfTextAtSize(pdfSafe(s), size), yy, size, font, color);
  const box = (x: number, yy: number, w: number, h: number, color: RGB, border?: RGB) => page.drawRectangle({ x, y: yy, width: w, height: h, color, borderColor: border, borderWidth: border ? 0.7 : 0 });
  const newPage = () => {
    page = pdf.addPage([W, H]);
    box(0, H - 6, W, 6, GREEN);
    text(`Prescription ${d.ref}`, M, H - 34, 9, bold, GREEN);
    right("continued", W - M, H - 34, 9, reg, FAINT);
    y = H - 52;
  };
  const ensure = (need: number) => { if (y - need < BOTTOM) newPage(); };
  const label = (s: string, x = M, yy = y) => text(s.toUpperCase(), x, yy, 7.5, bold, GREEN);
  const logo = (x: number, yy: number, sc: number) => {
    page.drawSvgPath(POVEON_PATHS.top, { x, y: yy, scale: sc, color: MINT });
    page.drawSvgPath(POVEON_PATHS.left, { x, y: yy, scale: sc, color: MID });
    page.drawSvgPath(POVEON_PATHS.big, { x, y: yy, scale: sc, color: GREEN });
  };

  // ── Letterhead: a deep green band with the brand, and the document title on the right.
  const HB = 104;
  box(0, H - HB, W, HB, GREEN);
  box(0, H - HB - 4, W * 0.62, 4, MID); box(W * 0.62, H - HB - 4, W * 0.24, 4, MINT); box(W * 0.86, H - HB - 4, W * 0.14, 4, rgb(0.9, 0.82, 0.3));
  page.drawCircle({ x: W - 30, y: H - 10, size: 88, color: rgb(0.1, 0.48, 0.385) });
  page.drawCircle({ x: W - 4, y: H - 52, size: 46, color: rgb(0.12, 0.51, 0.41) });
  box(M, H - 70, 40, 40, WHITE);
  logo(M + 4, H - 34, 0.075);
  text(d.company.name.replace(/\s+LTD$/i, ""), M + 52, H - 52, 22, bold, WHITE);
  text("Digital health", M + 52, H - 66, 9, reg, rgb(0.8, 0.93, 0.89));
  text(`${d.company.address}  |  ${d.company.phone}  |  ${d.company.site}`, M, H - 90, 8, reg, rgb(0.8, 0.93, 0.89));
  right("MEDICAL PRESCRIPTION", W - M, H - 44, 9, bold, MINT);
  right(d.ref, W - M, H - 66, 20, bold, WHITE);
  const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" }).format(d.date);
  right(`Issued ${when}`, W - M, H - 82, 9, reg, rgb(0.8, 0.93, 0.89));
  y = H - HB - 20;

  // ── Patient card: name across the top, then the details in a grid.
  const p = d.patient;
  const cells: [string, string][] = ([["Age", p.age], ["Sex", p.sex], ["Weight", p.weight], ["Phone", p.phone]] as [string, string | null | undefined][])
    .map(([k, v]) => [k, String(v ?? "").trim() || "-"]);
  const addr = wrap(p.address?.trim() || "", reg, 9.5, CW - 28);
  const cardH = 70 + (addr[0] ? 20 + addr.length * 12 : 0);
  box(M, y - cardH, CW, cardH, SOFT, LINE);
  box(M, y - cardH, 4, cardH, GREEN);
  label("Patient", M + 16, y - 16);
  text(p.name, M + 16, y - 34, 15, bold);
  const colW = (CW - 32) / 4;
  cells.forEach(([k, v], i) => {
    const x = M + 16 + i * colW;
    text(k, x, y - 50, 7.5, reg, FAINT);
    text(wrap(v, bold, 10, colW - 8)[0] ?? "-", x, y - 62, 10, bold);
  });
  if (addr[0]) {
    text("Address", M + 16, y - 80, 7.5, reg, FAINT);
    addr.forEach((l, i) => text(l, M + 16, y - 92 - i * 12, 9.5, reg));
  }
  y -= cardH + 18;

  if (d.diagnosis?.trim()) {
    label("Diagnosis / reason");
    y -= 14;
    for (const l of wrap(d.diagnosis, reg, 10.5, CW)) { ensure(14); text(l, M, y, 10.5); y -= 14; }
    y -= 8;
  }

  // ── The medicines: a big Rx mark and a table a pharmacist can read at a glance.
  ensure(90);
  text("R", M, y - 30, 34, bold, GREEN);
  page.drawLine({ start: { x: M + 14, y: y - 30 }, end: { x: M + 30, y: y - 40 }, thickness: 3, color: GREEN });
  page.drawLine({ start: { x: M + 20, y: y - 40 }, end: { x: M + 30, y: y - 30 }, thickness: 3, color: GREEN });
  text(`${d.rx.length} ${d.rx.length === 1 ? "medicine" : "medicines"}`, M + 42, y - 20, 11, bold);
  text("Dispense as written", M + 42, y - 33, 8.5, reg, MUTED);
  y -= 50;

  const cols = [
    { k: "#", w: 22 }, { k: "Medicine", w: 168 }, { k: "Dose", w: 66 }, { k: "Route", w: 62 }, { k: "How often", w: 108 }, { k: "Duration", w: CW - 22 - 168 - 66 - 62 - 108 },
  ];
  const tableHead = () => {
    box(M, y - 20, CW, 20, INK);
    let x = M;
    for (const c of cols) { text(c.k.toUpperCase(), x + 7, y - 13, 7, bold, WHITE); x += c.w; }
    y -= 20;
  };
  tableHead();
  const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : "");
  d.rx.forEach((r, i) => {
    const parsed = Boolean(r.drug && (r.dose || r.route || r.often || r.duration));
    const name = wrap(r.drug ? `${r.drug}${r.strength ? ` ${r.strength}` : ""}` : r.raw, bold, 10.5, cols[1].w - 12);
    const asWritten = wrap(r.raw, mono, 7.5, cols[1].w - 12);
    const cellsTxt = parsed ? [r.dose || r.strength || "-", cap(r.route ?? "") || "-", [cap(r.often ?? ""), r.timing].filter(Boolean).join(", ") || "-", (r.duration ?? "").replace(/^for /, "") || "-"] : [];
    const cellLines = cellsTxt.map((t, j) => wrap(t, reg, 9.5, cols[j + 2].w - 12));
    const plain = parsed ? [] : wrap(r.plain && r.plain !== r.raw ? r.plain : "See as written", reg, 9.5, cols.slice(2).reduce((a, c) => a + c.w, 0) - 12);
    const rows = Math.max(name.length + asWritten.length, ...cellLines.map((l) => l.length), plain.length);
    const rh = 14 + rows * 12.5;
    if (y - rh < BOTTOM) { newPage(); tableHead(); }
    box(M, y - rh, CW, rh, i % 2 ? WHITE : ZEBRA);
    page.drawLine({ start: { x: M, y: y - rh }, end: { x: M + CW, y: y - rh }, thickness: 0.5, color: LINE });
    page.drawCircle({ x: M + 11, y: y - 15, size: 7.5, color: GREEN });
    const n = String(i + 1);
    text(n, M + 11 - bold.widthOfTextAtSize(n, 8) / 2, y - 18, 8, bold, WHITE);
    let ty = y - 18;
    const x1 = M + cols[0].w + 6;
    for (const l of name) { text(l, x1, ty, 10.5, bold); ty -= 12.5; }
    for (const l of asWritten) { text(l, x1, ty + 1, 7.5, mono, FAINT); ty -= 11; }
    let x = M + cols[0].w + cols[1].w;
    if (parsed) cellLines.forEach((ls, j) => { ls.forEach((l, k) => text(l, x + 6, y - 18 - k * 12.5, 9.5)); x += cols[j + 2].w; });
    else plain.forEach((l, k) => text(l, x + 6, y - 18 - k * 12.5, 9.5, reg, MUTED));
    y -= rh;
  });
  y -= 18;

  // ── Advice and follow-up, side by side when both are there.
  const notes = ([["Advice", d.advice], ["Follow-up", d.followUp]] as [string, string | undefined][]).filter(([, v]) => v?.trim());
  if (notes.length) {
    const gap = 12, nw = notes.length === 2 ? (CW - gap) * 0.62 : CW, fw = CW - gap - nw;
    const widths = notes.length === 2 ? [nw, fw] : [CW];
    const lines = notes.map(([, v], i) => wrap(v!, reg, 9.5, widths[i] - 24));
    const nh = 34 + Math.max(...lines.map((l) => l.length)) * 13;
    ensure(nh + 10);
    let x = M;
    notes.forEach(([k], i) => {
      box(x, y - nh, widths[i], nh, WHITE, LINE);
      label(k, x + 12, y - 16);
      lines[i].forEach((l, j) => text(l, x + 12, y - 32 - j * 13, 9.5));
      x += widths[i] + gap;
    });
    y -= nh + 16;
  }

  // ── Prescriber, signature and the check code, kept together at the foot of the last page.
  if (y < BOTTOM + 112) newPage();
  const sy = BOTTOM + 4, bh = 102;
  box(M, sy, CW, bh, SOFT, LINE);
  label("Prescribed by", M + 16, sy + bh - 18);
  text(d.doctor.name, M + 16, sy + bh - 38, 13, bold);
  if (d.doctor.mdcn) text(d.doctor.mdcn, M + 16, sy + bh - 53, 9.5, reg, MUTED);
  text("Licensed medical practitioner", M + 16, sy + bh - 67, 8.5, reg, FAINT);
  const qr = d.verifyUrl ? 84 : 0;
  const sx = M + CW * 0.44, sw = CW - (sx - M) - (qr ? qr + 30 : 16);
  if (d.doctor.signature?.length) {
    try {
      const img = await pdf.embedPng(d.doctor.signature);
      const k = Math.min(sw / img.width, 46 / img.height);
      page.drawImage(img, { x: sx + 4, y: sy + 34, width: img.width * k, height: img.height * k });
    } catch { /* a broken picture leaves the line blank to sign by hand */ }
  }
  page.drawLine({ start: { x: sx, y: sy + 32 }, end: { x: sx + sw, y: sy + 32 }, thickness: 0.8, color: INK });
  text("Signature and stamp", sx, sy + 19, 8, reg, MUTED);
  if (d.verifyUrl) {
    const q = QRCode.create(d.verifyUrl, { errorCorrectionLevel: "M" });
    const n = q.modules.size, cell = (qr - 8) / n, qx = M + CW - qr - 12, qy = sy + 14;
    box(qx - 4, qy - 4, qr + 0, qr + 0, WHITE);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.modules.get(r, c)) page.drawRectangle({ x: qx + c * cell, y: qy + qr - 8 - (r + 1) * cell, width: cell + 0.05, height: cell + 0.05, color: INK });
    text("Scan to check", qx + (qr - 8) / 2 - bold.widthOfTextAtSize("Scan to check", 7) / 2, sy + 4, 7, bold, GREEN);
  }

  // ── Footer on every page.
  const pages = pdf.getPages();
  pages.forEach((pg, i) => {
    pg.drawLine({ start: { x: M, y: 70 }, end: { x: W - M, y: 70 }, thickness: 0.5, color: LINE });
    pg.drawText(pdfSafe(`Pharmacist: please check this prescription is real${d.verifyUrl ? ` at ${d.verifyUrl.replace(/^https?:\/\//, "")}` : ""} or call ${d.company.phone}.`), { x: M, y: 54, size: 7.5, font: reg, color: MUTED });
    pg.drawText(pdfSafe(`Take medicines exactly as written and don't share them. In an emergency, call 112.  ${d.company.name} · ${d.company.rc} · ${d.company.email}`), { x: M, y: 42, size: 7.5, font: reg, color: FAINT });
    const n = pages.length > 1 ? `${d.ref} · Page ${i + 1} of ${pages.length}` : d.ref;
    pg.drawText(n, { x: W - M - bold.widthOfTextAtSize(n, 7.5), y: 54, size: 7.5, font: bold, color: GREEN });
  });
  return pdf.save();
}
