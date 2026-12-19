import { NextResponse } from "next/server";
import { currentAdminSession } from "@/lib/admin-auth";
import { getAdminRx } from "@/lib/doctors/admin-rx";
import { adminRxPdf, rxFileName } from "@/lib/doctors/admin-rx-send";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Downloads a prescription written in the admin as a PDF (admins only). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentAdminSession())) return NextResponse.redirect(new URL("/admin/login", req.url));
  const r = await getAdminRx((await params).id);
  if (!r) return new NextResponse("Not found", { status: 404 });
  const bytes = await adminRxPdf(r);
  const inline = new URL(req.url).searchParams.get("view") === "1";
  return new NextResponse(Buffer.from(bytes), {
    headers: { "content-type": "application/pdf", "content-disposition": `${inline ? "inline" : "attachment"}; filename="${rxFileName(r)}"`, "cache-control": "private, no-store" },
  });
}
