import { features } from "@/config/site";
import { consultsOn } from "@/lib/help";
import type { AdminGroup, AdminLink } from "./admin-shell";

const L = (href: string, label: string, icon: AdminLink["icon"]): AdminLink => ({ href, label, icon });

/** The pages shown as pills in the top bar on a computer. The rest sit under "More". */
export const ADMIN_MAIN: AdminLink[] = [
  L("/admin", "Overview", "home"), L("/admin/revenue", "Revenue", "chart"), L("/admin/visitors", "Visitors", "eye"),
  L("/admin/users", "Users", "user"), L("/admin/dr-pove", "Pove", "phone"), L("/admin/requests", "Requests", "clipboard"),
];

/**
 * Every admin page, grouped, for the hamburger menu. Pages for things that are switched off
 * (prices while everything is free, doctor consults, the doctors' area) are left out.
 */
export const ADMIN_GROUPS: AdminGroup[] = [
  { title: "", items: [L("/admin", "Overview", "home"), L("/admin/revenue", "Revenue", "chart"), L("/admin/visitors", "Visitors and drop-off", "eye")] },
  { title: "People", items: [L("/admin/users", "Users", "user"), L("/admin/requests", "Requests", "clipboard"), L("/admin/bio-age", "Biological age", "dna"), L("/admin/dr-pove", "Pove calls", "phone"), L("/admin/medicines", "Pove medicines", "pill"), L("/admin/reviews", "Doctor reviews", "stethoscope"), L("/admin/prescriptions", "Prescriptions", "clipboard")] },
  { title: "Growth", items: [L("/admin/pharmacies", "Pharmacy QR codes", "location"), L("/admin/brain", "Brain games", "mind")] },
  { title: "Content", items: [L("/admin/cards", "Daily cards", "box"), L("/admin/challenges", "Health challenges", "target"), L("/admin/contacts", "Emergency contacts", "alert")] },
  ...(consultsOn || features.doctors || !features.free
    ? [{ title: "Money and doctors", items: [
        ...(!features.free ? [L("/admin/consults", consultsOn ? "Consults and fees" : "Check price and plan", "edit")] : []),
        ...(consultsOn ? [L("/admin/bookings", "Doctor bookings", "stethoscope"), L("/admin/slots", "Availability", "calendar")] : []),
        ...(features.doctors ? [L("/admin/doctors", "Doctors", "stethoscope")] : []),
      ] }]
    : []),
];
