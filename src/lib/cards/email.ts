import "server-only";
import { site } from "@/config/site";
import { button, layout } from "@/lib/email";
import type { CardView } from "@/components/daily-card";
import { KIND_LABEL } from "./types";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Every 5 days: one of the person's cards, with a link to today's three and a way to turn the emails off. */
export function cardEmail(c: CardView, name?: string | null) {
  const plan = `${site.siteUrl}/account/plan`;
  const hi = name ? `Hi ${esc(name.split(" ")[0])},` : "Hi,";
  const html = layout(c.title, `<p>${hi} here's a card picked for you from your check.</p>
<p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#136F58">${esc(KIND_LABEL[c.kind])}</p>
<p style="font-size:17px;line-height:1.5">${esc(c.body)}</p>
<p style="margin:16px 0 4px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#5E706A">Why it works</p>
<p style="margin:0;line-height:1.5">${esc(c.why)}</p>
${c.reason ? `<p style="margin:16px 0 0;background:#E3F2EC;border-radius:12px;padding:10px 14px;font-size:14px"><b>Picked for you:</b> ${esc(c.reason)}</p>` : ""}
<p style="margin:22px 0">${button(plan, "See today's 3 cards")}</p>
<p style="font-size:13px;color:#5E706A">Want to share it? <a href="${site.siteUrl}/card/${c.id}" style="color:#136F58">Open the card</a>. To stop these emails, untick "Email me one of my cards every 5 days" on your <a href="${plan}" style="color:#5E706A">plan page</a>.</p>`);
  return { subject: `Your card: ${c.title}`, html, text: `${c.title}\n\n${c.body}\n\nWhy it works: ${c.why}\n\nSee today's 3 cards: ${plan}` };
}

/** When a check-in becomes due: which sections, and one tap to answer them. */
export function checkinEmail(titles: string[], name?: string | null) {
  const url = `${site.siteUrl}/account/checkin`;
  const hi = name ? `Hi ${esc(name.split(" ")[0])},` : "Hi,";
  const list = titles.map((t) => `<li style="margin:4px 0">${esc(t)}</li>`).join("");
  const html = layout("Time for a quick check-in", `<p>${hi} it's time to update ${titles.length > 1 ? "these" : "this"}:</p>
<ul style="padding-left:18px">${list}</ul>
<p>It takes a minute or two. Your scores are recalculated straight away, and you'll see your trend.</p>
<p style="margin:22px 0">${button(url, "Check in now")}</p>
<p style="font-size:13px;color:#5E706A">To stop these emails, untick "Email me one of my cards every 5 days" on your <a href="${site.siteUrl}/account/plan" style="color:#5E706A">plan page</a>.</p>`);
  return { subject: titles.length > 1 ? "Time for your check-ins" : `Time to check in: ${titles[0]}`, html, text: `Time to update: ${titles.join(", ")}. ${url}` };
}
