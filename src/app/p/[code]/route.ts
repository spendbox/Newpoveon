import { NextResponse, type NextRequest } from "next/server";
import { randomToken } from "@/lib/tokens";
import { isPartnerCode, partnerByCode, PARTNER_COOKIE, PARTNER_DAYS, recordScan, VISITOR_COOKIE } from "@/lib/partners";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * An organisation's QR code (poveon.com/p/<code>). Counts the scan, remembers the organisation on this
 * phone for 30 days (so the payment and call that follow are credited to it), then opens its own page.
 * An unknown or paused code still opens the home page, just without the credit.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toLowerCase();
  const home = req.nextUrl.clone();
  home.pathname = "/";
  home.search = "";
  const res = NextResponse.redirect(home, 302);
  if (!isPartnerCode(code)) return res;
  const p = await partnerByCode(code).catch(() => null);
  if (!p?.active) return res;
  let visitor = req.cookies.get(VISITOR_COOKIE)?.value;
  if (!visitor || !/^[A-Za-z0-9_-]{8,40}$/.test(visitor)) {
    visitor = randomToken(12);
    res.cookies.set(VISITOR_COOKIE, visitor, { maxAge: 365 * 86400, httpOnly: true, sameSite: "lax", secure: req.nextUrl.protocol === "https:", path: "/" });
  }
  await recordScan(p.id, visitor).catch(() => undefined);
  const page = req.nextUrl.clone();
  page.pathname = `/o/${p.code}`;
  page.search = "";
  const toOrg = NextResponse.redirect(page, 302);
  for (const c of res.cookies.getAll()) toOrg.cookies.set(c);
  toOrg.cookies.set(PARTNER_COOKIE, p.code, { maxAge: PARTNER_DAYS * 86400, httpOnly: true, sameSite: "lax", secure: req.nextUrl.protocol === "https:", path: "/" });
  return toOrg;
}
