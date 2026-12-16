import { SideNav, type NavGroup } from "@/components/side-nav";
import { consultsOn } from "@/lib/help";

const GROUPS: NavGroup[] = [
  { title: "", items: [["/account", "Overview", "home"]] },
  { title: "My health", items: [["/account/results", "Results", "clipboard"], ["/account/progress", "Progress", "gauge"], ["/account/tests", "Tests", "flask"], ["/account/medicines", "Medicines", "pill"], ["/account/health", "My health details", "shield"], ["/account/cycle", "Cycle tracker", "calendar"]] },
  { title: "Care", items: [["/account/dr-pove", "Talk to Dr. Pove", "phone"], ["/account/families", "Family", "family"], ...(consultsOn ? [["/account/bookings", "Doctor bookings", "stethoscope"] as NavGroup["items"][number]] : []), ...(!consultsOn ? [["/doctor", "Chat with our team", "chat"] as NavGroup["items"][number]] : [])] },
  { title: "Account", items: [["/account/edit", "My answers", "edit"], ["/account/settings", "Settings", "user"]] },
];

/** The places people go most, as a bar at the bottom of phone screens, with Dr. Pove as a big round button in the middle. Family is in the menu at the top. */
const TABS: NavGroup["items"] = [
  ["/account", "Home", "home"],
  ["/account/tests", "Tests", "flask"],
  ["/account/results", "Results", "clipboard"],
  consultsOn ? ["/account/bookings", "Doctor", "stethoscope"] : ["/doctor", "Get help", "chat"],
];

/** Full-screen chats with Pove: no bars on a phone, so the whole chat fits. */
const BARE = ["^/account/family/[^/]+/(check|adult)"];

export function AccountNav({ email, appName, topBar = true }: { email: string; appName: string; topBar?: boolean }) {
  return <SideNav email={email} appName={appName} home="/account" groups={GROUPS} tabs={TABS} center={{ href: "/account/dr-pove", label: "Talk to Dr. Pove" }} menuTab={false} topBar={topBar} bareOnPhone={BARE} logoutAction="/auth/signout" />;
}
