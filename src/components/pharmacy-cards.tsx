import { site } from "@/config/site";
import { QrCode } from "@/components/qr-code";
import { PoveonMark } from "@/components/poveon-mark";
import { Pove } from "@/app/check/pove";

/** The printed sheets for one pharmacy: an A4 poster, then four A6 counter cards on one A4 page. */
export function PharmacySheets({ name, url }: { name: string; url: string }) {
  const shown = url.replace(/^https?:\/\//, "");
  const disclaimer = "Pove is an AI health assistant, not a doctor. Guidance, not a diagnosis. In an emergency, call 112.";
  return (
    <>
        {/* Page 1: A4 poster */}
        <section className="sheet flex flex-col items-center px-[16mm] pt-[16mm] pb-[12mm] text-center">
          <div className="flex items-center gap-3 text-[30px] font-bold tracking-tight"><PoveonMark size={44} />{site.appName}</div>
          <h2 className="mt-[10mm] font-display text-[64px] leading-[0.98] font-bold tracking-[-0.03em]">Not sure what&apos;s wrong?</h2>
          <h2 className="font-display text-[64px] leading-[0.98] font-bold tracking-[-0.03em] text-[#136F58]">Talk to Pove.</h2>
          <p className="mt-[6mm] max-w-[150mm] text-[22px] leading-snug text-[#3B4450]">Pove asks the right questions and tells you what to do next. A real doctor reviews every call.</p>
          <div className="relative mt-[10mm] flex items-center gap-[8mm]">
            <div className="rounded-[8mm] border-[3px] border-[#161B22] bg-white p-[4mm]"><QrCode text={url} label={`QR code for ${shown}`} className="h-[78mm] w-[78mm]" /></div>
            <div className="w-[42mm]"><Pove size={160} happy wave /></div>
          </div>
          <p className="mt-[6mm] text-[30px] font-bold">Scan to talk now</p>
          <p className="text-[19px] text-[#3B4450]">Day or night, from your phone. Or visit <b className="font-mono">{shown}</b></p>
          <div className="mt-auto w-full border-t border-[#D7DCE1] pt-[5mm]">
            <p className="text-[15px] font-semibold">Ask at the counter: {name}</p>
            <p className="mt-1 text-[13px] text-[#59616D]">{disclaimer}</p>
          </div>
        </section>

        {/* Page 2: four A6 counter cards */}
        <section className="sheet grid grid-cols-2 grid-rows-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`flex flex-col items-center px-[8mm] pt-[8mm] pb-[6mm] text-center ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b" : ""} border-dashed border-[#9AA3AD]`}>
              <div className="flex items-center gap-2 text-[17px] font-bold"><PoveonMark size={24} />{site.appName}</div>
              <p className="mt-[4mm] font-display text-[27px] leading-[1.02] font-bold tracking-[-0.02em]">Not sure what&apos;s wrong?<br /><span className="text-[#136F58]">Talk to Pove.</span></p>
              <div className="mt-[4mm] rounded-[4mm] border-2 border-[#161B22] p-[2mm]"><QrCode text={url} label={`QR code for ${shown}`} className="h-[56mm] w-[56mm]" /></div>
              <p className="mt-[4mm] text-[17px] font-bold">Scan to talk now, day or night</p>
              <p className="mt-[1mm] text-[12px] text-[#3B4450]">A real doctor reviews every call · <span className="font-mono">{shown}</span></p>
              <p className="mt-auto text-[9px] leading-tight text-[#59616D]">{disclaimer}</p>
            </div>
          ))}
        </section>
    </>
  );
}

/** Page styles for the printed sheets: no site footer, each sheet exactly A4. */
export const PRINT_CSS = `
[data-site-footer]{display:none!important}
body{background:#E9ECEF}
.sheet{width:210mm;height:297mm;margin:0 auto 10mm;background:#fff;box-shadow:0 10px 30px rgb(0 0 0/.12);overflow:hidden;position:relative;color:#161B22}
@page{size:A4;margin:0}
@media print{body{background:#fff}.no-print,body>a,.fixed{display:none!important}.print-root{padding:0!important}.sheet{height:296.5mm;margin:0;box-shadow:none;break-after:page}.sheet:last-of-type{break-after:auto}}
`;
