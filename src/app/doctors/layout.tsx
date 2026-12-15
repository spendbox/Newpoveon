import { Logo } from "@/components/ui";
import { SubmitButton } from "@/components/buttons";
import { doctorFor } from "@/lib/doctors/server";
import { currentUser, supabaseConfigured } from "@/lib/supabase/server";
import { DoctorNav } from "./nav";

/** The doctors' area: its own header and menu, no patient menu. */
export default async function DoctorsLayout({ children }: { children: React.ReactNode }) {
  const user = supabaseConfigured() ? await currentUser().catch(() => null) : null;
  const doctor = user ? await doctorFor(user.id).catch(() => null) : null;
  return (
    <div className="min-h-screen bg-ground">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-[64px] max-w-4xl items-center justify-between px-4">
          <span className="flex items-center gap-3"><Logo /><span className="rounded-full bg-primary-soft px-3 py-1 text-[12px] font-bold text-primary">Doctors</span></span>
          {user && <form action="/auth/signout" method="post"><SubmitButton className="min-h-[40px] rounded-full border border-line-strong px-4 text-[14px] font-semibold">Log out</SubmitButton></form>}
        </div>
      </header>
      {doctor && <DoctorNav />}
      <main className="mx-auto max-w-4xl px-4 py-6 pb-24">{children}</main>
    </div>
  );
}
