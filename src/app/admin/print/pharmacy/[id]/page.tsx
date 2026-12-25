import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "@/config/site";
import { partnerById } from "@/lib/partners";
import { PharmacySheets, PRINT_CSS } from "@/components/pharmacy-cards";
import { requireAdmin } from "../../../guard";
import { PrintButton } from "./print-button";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pharmacy QR cards", robots: { index: false, follow: false } };

/** A4 poster and four A6 counter cards for one pharmacy, with its own QR code. */
export default async function PharmacyPrint({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const p = await partnerById(id).catch(() => null);
  if (!p) notFound();
  const url = `${site.siteUrl}/p/${p.code}`;

  return (
    <main className="print-root w-full py-8">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <div className="no-print mx-auto mb-6 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4">
        <div>
          <p className="text-[12.5px] font-semibold tracking-[0.12em] text-muted uppercase">QR cards for</p>
          <h1 className="text-2xl font-bold">{p.name}</h1>
          <p className="text-sm text-muted">Page 1: poster for the wall. Page 2: four counter cards (cut along the dashed lines). Code: <b className="font-mono">{p.code}</b></p>
        </div>
        <PrintButton />
      </div>

      <PharmacySheets name={p.name} url={url} />
    </main>
  );
}
