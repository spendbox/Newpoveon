import { Icon } from "@/components/icons";
import { LoginForm } from "@/app/login/login-form";

/** For a guest: add your email to keep your summary, checklist and Dr. Pove's memory of you. */
export function SaveCare({ next, compact = false }: { next: string; compact?: boolean }) {
  return (
    <section className={`rounded-[28px] bg-[#EAF4EF] p-5 ring-1 ring-[#cfe5da] sm:p-6 ${compact ? "" : "mt-4"}`} aria-labelledby="save-h">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#136F58] text-white"><Icon name="shield" size={22} strokeWidth={2.3} /></span>
        <div>
          <h2 id="save-h" className="text-[20px] leading-tight font-bold">Keep your care</h2>
          <p className="mt-1 text-[15px] text-muted">Add your email to save your summary and checklist, so Dr. Pove remembers you next time. It also unlocks the free full health check. Any minutes left come with you.</p>
        </div>
      </div>
      <LoginForm next={next} />
    </section>
  );
}
