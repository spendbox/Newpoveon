import "server-only";
import { site } from "@/config/site";
import { button, emailConfigured, esc, layout, sendEmail } from "@/lib/email";
import { getAdminRx, markAdminRxEmailed, type AdminRx } from "./admin-rx";
import { doctorSignaturePng } from "./reviews";
import { buildRxPdf } from "./rx-pdf";

/** The plain-English line without the medicine name in front (it is already shown above it). */
export const howTo = (l: { plain: string; drug?: string }) => (l.drug ? l.plain.replace(/^[^:]+:\s*/, "") : l.plain);

/** Where a pharmacist can check a prescription is real. */
export const rxVerifyUrl = (ref: string) => `${site.siteUrl}/v/${ref}`;

export const rxFileName = (r: Pick<AdminRx, "ref" | "patient_name">) =>
  `${r.ref}-${r.patient_name.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}.pdf`;

/** The PDF of a stored prescription, with the doctor's signature and the check code. */
export async function adminRxPdf(r: AdminRx): Promise<Uint8Array> {
  const signature = await doctorSignaturePng(r.doctor_id).catch(() => null);
  return buildRxPdf({
    ref: r.ref, date: new Date(r.created_at),
    patient: { name: r.patient_name, age: r.patient_age, sex: r.patient_sex, weight: r.patient_weight, phone: r.patient_phone, address: r.patient_address },
    diagnosis: r.diagnosis, rx: r.rx, advice: r.advice, followUp: r.follow_up,
    doctor: { name: r.doctor_name, mdcn: r.doctor_mdcn, signature },
    verifyUrl: rxVerifyUrl(r.ref),
    company: { name: site.legal.name, rc: site.legal.rc, address: site.legal.address, phone: site.legal.phone, email: site.legal.email, site: site.siteUrl.replace(/^https?:\/\//, "") },
  });
}

export function rxEmail(r: AdminRx) {
  const first = r.patient_name.split(/\s+/)[0];
  const meds = r.rx.map((l, i) => `<tr><td style="padding:10px 0;border-top:1px solid #E3ECE8;vertical-align:top;width:28px"><span style="display:inline-block;width:20px;height:20px;border-radius:10px;background:#136F58;color:#fff;font-size:11px;line-height:20px;text-align:center;font-weight:700">${i + 1}</span></td><td style="padding:10px 0;border-top:1px solid #E3ECE8"><b style="font-size:15px">${esc(l.drug ? `${l.drug}${l.strength ? ` ${l.strength}` : ""}` : l.raw)}</b><br><span style="font-size:13px;color:#5E706A">${esc(howTo(l))}</span></td></tr>`).join("");
  const html = layout(`Your prescription, ${first}`, `
<p style="margin:0 0 16px;font-size:15px;line-height:22px">${esc(r.doctor_name)}${r.doctor_mdcn ? ` (${esc(r.doctor_mdcn)})` : ""} has written a prescription for you. The full prescription is attached as a PDF. Show it at any pharmacy, on your phone or printed.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F1F8F5;border-radius:16px;padding:4px 16px 8px;margin-bottom:16px">
<tr><td colspan="2" style="padding:10px 0 4px;font-size:11px;font-weight:700;letter-spacing:1px;color:#136F58">PRESCRIPTION ${esc(r.ref)}</td></tr>
${meds}
</table>
${r.advice ? `<p style="margin:0 0 8px;font-size:14px;line-height:21px"><b>Advice:</b> ${esc(r.advice)}</p>` : ""}
${r.follow_up ? `<p style="margin:0 0 16px;font-size:14px;line-height:21px"><b>Follow-up:</b> ${esc(r.follow_up)}</p>` : ""}
<p style="margin:0 0 20px">${button(rxVerifyUrl(r.ref), "Check this prescription")}</p>
<p style="margin:0;font-size:13px;line-height:20px;color:#5E706A">Take your medicines exactly as written and don't share them. If you feel worse, or have questions, call us on ${esc(site.legal.phone)}. In an emergency, call 112.</p>`);
  const text = [
    `Your prescription, ${first}`,
    `${r.doctor_name}${r.doctor_mdcn ? ` (${r.doctor_mdcn})` : ""} has written a prescription for you. It is attached as a PDF. Show it at any pharmacy.`,
    `Prescription ${r.ref}:`, ...r.rx.map((l, i) => `${i + 1}. ${l.plain}`),
    r.advice ? `Advice: ${r.advice}` : "", r.follow_up ? `Follow-up: ${r.follow_up}` : "",
    `Check it: ${rxVerifyUrl(r.ref)}`,
    `Take your medicines exactly as written. Questions: ${site.legal.phone}. Emergency: 112.`,
  ].filter(Boolean).join("\n");
  return { subject: `Your prescription ${r.ref} from ${site.appName}`, html, text };
}

/** Emails the prescription PDF to the patient. Says plainly what went wrong when it can't. */
export async function emailAdminRx(id: string, to: string): Promise<void> {
  const email = to.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) throw new Error("Enter the patient's email address.");
  if (!emailConfigured()) throw new Error("Email isn't set up on the live site (RESEND_API_KEY), so nothing was sent.");
  const r = await getAdminRx(id);
  if (!r) throw new Error("That prescription wasn't found.");
  const { subject, html, text } = rxEmail(r);
  const pdf = await adminRxPdf(r);
  const ok = await sendEmail(email, subject, html, text, [{ filename: rxFileName(r), content: Buffer.from(pdf) }]);
  if (!ok) throw new Error("The email service didn't accept it. Check the address and try again.");
  await markAdminRxEmailed(r.id, email);
}
