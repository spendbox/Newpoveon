import { SideNav, type NavGroup } from "@/components/side-nav";
import { consultsOn } from "@/lib/help";

const GROUPS: NavGroup[] = [
  { title: "", items: [["/account", "Overview", "home"], ["/account/plan", "My plan", "target"]] },
  { title: "My health", items: [["/tools", "Tools", "grid"], ["/account/results", "Results", "clipboard"], ["/account/checkin", "Check-ins", "calendar"], ["/account/progress", "Progress", "gauge"], ["/account/bio-age", "Biological age", "dna"], ["/account/checkups", "Check-ups", "shield"], ["/account/personality", "My personality", "share"]] },
  { title: "Care", items: [["/account/family", "My family", "family"], ...(consultsOn ? [["/account/bookings", "Doctor bookings", "stethoscope"] as NavGroup["items"][number]] : []), ["/home-tests", "Lab tests", "flask"], ["/medication", "Medication", "box"], ...(!consultsOn ? [["/doctor", "Chat with our team", "chat"] as NavGroup["items"][number]] : [])] },
  { title: "Account", items: [["/account/edit", "My answers", "edit"], ["/account/settings", "Settings", "user"]] },
];

/** The five places people go most, as a bar at the bottom of phone screens. The menu button at the top opens the rest. */
const TABS: NavGroup["items"] = [
  ["/account", "Home", "home"],
  ["/tools", "Tools", "grid"],
  ["/account/results", "Results", "clipboard"],
  ["/account/family", "Family", "family"],
  consultsOn ? ["/account/bookings", "Doctor", "stethoscope"] : ["/doctor", "Get help", "chat"],
];

export function AccountNav({ email, appName }: { email: string; appName: string }) {
  return <SideNav email={email} appName={appName} home="/account" groups={GROUPS} tabs={TABS} menuTab={false} logoutAction="/auth/signout" />;
}
