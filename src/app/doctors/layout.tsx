import { Logo } from "@/components/ui";
import { SideNav, type NavGroup } from "@/components/side-nav";
import { doctorFor } from "@/lib/doctors/server";
import { notFound } from "next/navigation";
import { features, site } from "@/config/site";
import { currentUser, supabaseConfigured } from "@/lib/supabase/server";

const GROUPS: NavGroup[] = [
  { title: "", items: [["/doctors", "Dashboard", "grid"], ["/doctors/card", "My card", "share"], ["/doctors/earnings", "Earnings", "coin"], ["/doctors/profile", "Profile", "user"]] },
];

/** The doctors' area: a menu (hamburger on a phone, sidebar on a big screen) once signed in. */
export default async function DoctorsLayout({ children }: { children: React.ReactNode }) {
  if (!features.doctors) notFound(); // switched off for now (features.doctors)
  const user = supabaseConfigured() ? await currentUser().catch(() => null) : null;
  const doctor = user ? await doctorFor(user.id).catch(() => null) : null;
  if (user && doctor) {
    return (
      <div className="min-h-screen bg-ground md:flex">
        <SideNav email={user.email ?? ""} appName={site.appName} badge="Doctors" home="/doctors" groups={GROUPS} logoutAction="/auth/signout" menuTab={false} />
        <main className="mx-auto w-full max-w-4xl min-w-0 flex-1 px-4 py-6 pb-24 md:px-8 md:py-8">{children}</main>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-ground">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-[64px] max-w-4xl items-center px-4"><span className="flex items-center gap-3"><Logo /><span className="rounded-full bg-primary-soft px-3 py-1 text-[12px] font-bold text-primary">Doctors</span></span></div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6 pb-24">{children}</main>
    </div>
  );
}
