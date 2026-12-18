"use client";

/** Opens the browser's print window (choose "Save as PDF" to send the file to a printer shop). */
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex min-h-[44px] items-center rounded-full bg-[#161B22] px-5 text-[15px] font-bold text-white">
      Print or save as PDF
    </button>
  );
}
