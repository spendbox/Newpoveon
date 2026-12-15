import { SideNav, type NavGroup } from "@/components/side-nav";
import { features } from "@/config/site";
import { consultsOn } from "@/lib/help";

type Item = NavGroup["items"][number];
const when = (on: boolean, ...items: Item[]): Item[] => (on ? items : []);

/**
 * One short menu. Pages for things that are switched off (prices while everything is free, doctor
 * consults, the doctors' area, next-launch care plans) are left out, so nothing appears twice.
 */
const GROUPS: NavGroup[] = [
  { title: "", items: [["/admin", "Overview", "home"], ["/admin/visitors", "Visitors and drop-off", "eye"], ...when(!features.free, ["/admin/revenue", "Revenue", "chart"])] },
  { title: "People", items: [["/admin/users", "Users", "user"], ["/admin/requests", "Requests", "clipboard"], ["/admin/bio-age", "Biological age", "dna"], ["/admin/dr-pove", "Dr Pove calls", "phone"]] },
  { title: "Content", items: [["/admin/cards", "Daily cards", "box"], ["/admin/challenges", "Health challenges", "target"], ["/admin/contacts", "Emergency contacts", "alert"]] },
  ...(consultsOn || features.doctors || !features.free
    ? [{ title: "Money and doctors", items: [
        ...when(!features.free, ["/admin/consults", consultsOn ? "Consults and fees" : "Check price and plan", "edit"]),
        ...when(consultsOn, ["/admin/bookings", "Doctor bookings", "stethoscope"], ["/admin/slots", "Availability", "calendar"]),
        ...when(features.doctors, ["/admin/doctors", "Doctors", "stethoscope"]),
      ] }]
    : []),
];

export function AdminNav({ email, appName }: { email: string; appName: string }) {
  return <SideNav email={email} appName={appName} badge="Admin" home="/admin" groups={GROUPS} logoutAction="/admin/logout" />;
}
