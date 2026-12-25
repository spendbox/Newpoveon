import type { ReactNode } from "react";
import { site } from "@/config/site";
import { QrCode } from "@/components/qr-code";
import { PoveonMark } from "@/components/poveon-mark";
import { Icon, type IconName } from "@/components/icons";
import { Pove } from "@/app/check/pove";

const DISCLAIMER = "Pove is an AI health assistant, not a doctor. Guidance, not a diagnosis. In an emergency, call 112.";
const CHIPS: [string, string, number][] = [
  ["Fever", "#FF8FA3", -6], ["Headache", "#FFD166", 4], ["Stomach pain", "#8FD3BF", -3],
  ["My child is unwell", "#C9BFFF", 5], ["High BP reading", "#FFB27A", -4], ["Cough", "#A7DBFF", 3],
];
const STEPS: [IconName, string, string][] = [
  ["camera", "Scan", "Point your phone camera at the code"],
  ["mic", "Talk", "Tell Pove what's going on"],
  ["check", "Know what to do", "Clear next steps, and when to see a doctor"],
];

function Chip({ children, bg, rot, big = false }: { children: ReactNode; bg: string; rot: number; big?: boolean }) {
  return (
    <span className={`inline-block rounded-full font-bold whitespace-nowrap text-[#161B22] shadow-[0_2mm_0_rgb(0_0_0/0.18)] ${big ? "px-[5mm] py-[2.2mm] text-[17.5px]" : "px-[3mm] py-[1.3mm] text-[11px]"}`} style={{ background: bg, rotate: `${rot}deg` }}>
      {children}
    </span>
  );
}

function Sparkle({ className }: { className: string }) {
  return <span aria-hidden className={`absolute bg-[#FFD166] [clip-path:polygon(50%_0,62%_38%,100%_50%,62%_62%,50%_100%,38%_62%,0_50%,38%_38%)] ${className}`} />;
}

/** The printed sheets for one pharmacy: an A4 poster, then four A6 counter cards on one A4 page. */
export function PharmacySheets({ name, url }: { name: string; url: string }) {
  const shown = url.replace(/^https?:\/\//, "");
  return (
    <>
      {/* Page 1: A4 poster */}
      <section className="sheet flex flex-col bg-[#0F2E27]">
        <div className="relative flex-1 overflow-hidden px-[14mm] pt-[12mm] pb-[26mm] text-white" style={{ background: "radial-gradient(120% 90% at 85% 20%, #1C7A61 0%, #124A3D 45%, #0F2E27 100%)" }}>
          <Sparkle className="top-[18mm] right-[70mm] h-[7mm] w-[7mm]" />
          <Sparkle className="top-[62mm] right-[14mm] h-[5mm] w-[5mm]" />
          <Sparkle className="top-[104mm] left-[12mm] h-[4mm] w-[4mm] opacity-70" />
          <div className="flex items-center gap-[3mm] text-[24.5px] font-bold tracking-tight"><span className="flex h-[12mm] w-[12mm] items-center justify-center rounded-full bg-white"><PoveonMark size={34} /></span>{site.appName}</div>

          <h1 className="relative z-10 mt-[8mm] font-display text-[78.5px] leading-[0.9] font-extrabold tracking-[-0.045em]">
            Feeling<br />unwell?<br /><span className="text-[#FFC23D]">Talk to<br />Pove.</span>
          </h1>

          {/* Pove with a speech bubble */}
          <div className="absolute top-[30mm] right-[-6mm] h-[112mm] w-[112mm] rounded-full bg-white/10" />
          <div className="absolute top-[44mm] right-[4mm] flex h-[88mm] w-[88mm] items-center justify-center rounded-full bg-[#EAF6F1] shadow-[0_10mm_20mm_rgb(0_0_0/0.35)]"><Pove size={250} happy wave /></div>
          <div className="absolute top-[30mm] right-[46mm] rounded-[6mm] rounded-br-[1.5mm] bg-white px-[5mm] py-[3mm] font-display text-[18.5px] font-bold text-[#161B22] shadow-[0_3mm_8mm_rgb(0_0_0/0.25)]" style={{ rotate: "-4deg" }}>Tell me what&apos;s going on.</div>

          <div className="relative z-10 mt-[9mm] flex max-w-[150mm] flex-wrap gap-[3mm]">
            {CHIPS.map(([t, bg, r]) => <Chip key={t} bg={bg} rot={r} big>{t}</Chip>)}
          </div>
          <p className="relative z-10 mt-[6mm] max-w-[125mm] text-[16.5px] leading-snug text-white/85">Pove is Poveon&apos;s AI health assistant. It asks the right questions and tells you what to do next. <b className="text-white">A real doctor reviews every call.</b></p>
        </div>

        {/* The scan panel */}
        <div className="relative bg-[#FFC23D] px-[14mm] pt-[9mm] pb-[7mm] text-[#161B22]">
          <div className="flex items-center gap-[9mm]">
            <div className="-mt-[26mm] shrink-0 rotate-[-2deg] rounded-[7mm] bg-white p-[4mm] shadow-[0_6mm_14mm_rgb(0_0_0/0.3)]">
              <QrCode text={url} label={`QR code for ${shown}`} className="h-[62mm] w-[62mm]" />
              <p className="mt-[2mm] text-center font-display text-[18.5px] font-extrabold tracking-tight">SCAN ME</p>
            </div>
            <div className="min-w-0">
              <p className="font-display text-[36.5px] leading-[0.95] font-extrabold tracking-[-0.03em]">Scan. Talk.<br />Know what to do.</p>
              <ol className="mt-[4mm] grid gap-[2.4mm]">
                {STEPS.map(([ic, t, d], i) => (
                  <li key={t} className="flex items-center gap-[3mm]">
                    <span className="flex h-[9mm] w-[9mm] shrink-0 items-center justify-center rounded-full bg-[#161B22] text-[#FFC23D]"><Icon name={ic} size={18} strokeWidth={2.4} /></span>
                    <span className="text-[14px] leading-tight"><b>{i + 1}. {t}</b> · {d}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="mt-[6mm] flex items-end justify-between gap-[6mm] border-t-2 border-[#161B22]/15 pt-[4mm]">
            <div>
              <p className="text-[12.5px] font-bold tracking-[0.14em] uppercase opacity-70">Available at</p>
              <p className="font-display text-[22.5px] leading-tight font-extrabold">{name}</p>
            </div>
            <p className="text-right text-[13px]">Day or night, from your phone<br /><b className="font-mono">{shown}</b></p>
          </div>
          <p className="mt-[3mm] text-[11.5px] text-[#161B22]/70">{DISCLAIMER}</p>
        </div>
      </section>

      {/* Page 2: four A6 counter cards */}
      <section className="sheet grid grid-cols-2 grid-rows-2 bg-white">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`relative flex flex-col overflow-hidden ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b" : ""} border-dashed border-[#9AA3AD]`}>
            <div className="relative h-[64mm] overflow-hidden px-[7mm] pt-[6mm] text-white" style={{ background: "radial-gradient(120% 100% at 90% 10%, #1C7A61 0%, #124A3D 50%, #0F2E27 100%)" }}>
              <Sparkle className="top-[9mm] right-[38mm] h-[3.5mm] w-[3.5mm]" />
              <div className="flex items-center gap-[2mm] text-[12.5px] font-bold"><span className="flex h-[6.5mm] w-[6.5mm] items-center justify-center rounded-full bg-white"><PoveonMark size={17} /></span>{site.appName}</div>
              <p className="relative z-10 mt-[4mm] font-display text-[32.5px] leading-[0.9] font-extrabold tracking-[-0.04em]">Feeling<br />unwell?<br /><span className="text-[#FFC23D]">Talk to Pove.</span></p>
              <div className="absolute right-[-4mm] bottom-[-6mm] flex h-[44mm] w-[44mm] items-center justify-center rounded-full bg-[#EAF6F1]"><Pove size={130} happy wave /></div>
            </div>
            <div className="relative flex flex-1 flex-col bg-[#FFC23D] px-[7mm] pt-[4mm] pb-[3mm] text-[#161B22]">
              <div className="flex items-center gap-[4mm]">
                <div className="-mt-[12mm] shrink-0 rotate-[-2deg] rounded-[4mm] bg-white p-[2mm] shadow-[0_3mm_7mm_rgb(0_0_0/0.28)]">
                  <QrCode text={url} label={`QR code for ${shown}`} className="h-[46mm] w-[46mm]" />
                </div>
                <div>
                  <p className="font-display text-[18.5px] leading-[0.95] font-extrabold tracking-[-0.02em]">Scan me.<br />Talk now.</p>
                  <p className="mt-[2mm] text-[10.5px] leading-snug">Pove asks the right questions and tells you what to do next. <b>A real doctor reviews every call.</b></p>
                </div>
              </div>
              <div className="mt-[3mm] flex flex-wrap gap-[1.6mm]">
                {CHIPS.slice(0, 4).map(([t, bg, r]) => <Chip key={t} bg={t === "Headache" ? "#FFFFFF" : bg} rot={r / 2}>{t}</Chip>)}
              </div>
              <p className="mt-auto flex items-center gap-[1.5mm] text-[12px] font-bold"><Icon name="clock" size={14} strokeWidth={2.4} />Day or night, from your phone</p>
              <p className="pt-[1.5mm] text-[7.5px] leading-tight text-[#161B22]/70">{name} · {shown} · {DISCLAIMER}</p>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}

/** Page styles for the printed sheets: no site footer, each sheet exactly A4, colours always printed. */
export const PRINT_CSS = `
[data-site-footer]{display:none!important}
body{background:#E9ECEF}
.sheet{width:210mm;height:297mm;margin:0 auto 10mm;box-shadow:0 10px 30px rgb(0 0 0/.12);overflow:hidden;position:relative;color:#161B22;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.sheet *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
@page{size:A4;margin:0}
@media print{body{background:#fff}.no-print,body>a,.fixed{display:none!important}.print-root{padding:0!important}.sheet{height:296.5mm;margin:0;box-shadow:none;break-after:page}.sheet:last-of-type{break-after:auto}}
`;
