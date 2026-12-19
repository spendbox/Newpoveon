import { NextResponse } from "next/server";
import { site } from "@/config/site";
import { currentAdminSession } from "@/lib/admin-auth";
import { getAdminRx } from "@/lib/doctors/admin-rx";
import { buildRxPdf } from "@/lib/doctors/rx-pdf";
import { doctorSignaturePng } from "@/lib/doctors/reviews";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Downloads a prescription written in the admin as a PDF (admins only). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentAdminSession())) return NextResponse.redirect(new URL("/admin/login", req.url));
  const r = await getAdminRx((await params).id);
  if (!r) return new NextResponse("Not found", { status: 404 });
  const signature = await doctorSignaturePng(r.doctor_id).catch(() => null);
  const bytes = await buildRxPdf({
    ref: r.ref, date: new Date(r.created_at),
    patient: { name: r.patient_name, age: r.patient_age, sex: r.patient_sex, weight: r.patient_weight, phone: r.patient_phone, address: r.patient_address },
    diagnosis: r.diagnosis, rx: r.rx, advice: r.advice, followUp: r.follow_up,
    doctor: { name: r.doctor_name, mdcn: r.doctor_mdcn, signature },
    company: { name: site.legal.name, rc: site.legal.rc, address: site.legal.address, phone: site.legal.phone, email: site.legal.email, site: site.siteUrl.replace(/^https?:\/\//, "") },
  });
  const file = `${r.ref}-${r.patient_name.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}.pdf`;
  const inline = new URL(req.url).searchParams.get("view") === "1";
  return new NextResponse(Buffer.from(bytes), {
    headers: { "content-type": "application/pdf", "content-disposition": `${inline ? "inline" : "attachment"}; filename="${file}"`, "cache-control": "private, no-store" },
  });
}
