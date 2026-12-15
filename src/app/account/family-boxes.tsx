import { site } from "@/config/site";
import { ageText, memberActive, RELATION_LABEL, type Member } from "@/lib/family/members";
import { HomeBoxes, type Box } from "./home-boxes";

const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: site.timeZone });

/** The family on the dashboard home: one box per person, and a way to add someone. */
export function FamilyBoxes({ members, today, price }: { members: Member[]; today: string; price: number }) {
  const boxes: Box[] = members.map((m) => {
    const active = memberActive(m, today);
    return {
      href: `/account/family/${m.id}`, icon: "user", label: `${RELATION_LABEL[m.relation]} · ${ageText(m.dob)}`, value: m.name,
      note: active && m.paid_until ? `Active until ${when.format(new Date(`${m.paid_until}T12:00:00Z`))}` : "Free to use",
      look: active ? undefined : "sun",
    };
  });
  boxes.push({
    href: members.length ? "/account/family?add=1" : "/account/family", icon: "family", label: "Add someone", value: members.length ? "Add another" : "Mom, Dad, a child",
    note: price ? `Checks that fit their age · ₦${price.toLocaleString("en-NG")} a month each` : "Checks that fit their age · free", look: members.length ? undefined : "dark", wide: !members.length,
  });
  return <HomeBoxes boxes={boxes} />;
}
