import { ButtonLink } from "@/components/ui";
import { Icon } from "@/components/icons";
import { loadPlanSettings } from "@/lib/plan/settings";
import { monthsText } from "@/lib/plan/perks";

/** Shown where something needs an active plan: check-ins, new cards, member perks. */
export async function RenewBox({ what = "Check-ins" }: { what?: string }) {
  const s = await loadPlanSettings();
  return (
    <section className="rounded-[var(--radius-xl)] bg-ink p-6 text-white">
      <span className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] bg-sun text-ink"><Icon name="lock" size={22} strokeWidth={2} /></span>
      <h2 className="mt-4 text-2xl font-bold text-white">{what} come with your plan</h2>
      <p className="mt-2 text-[15px] text-white/75">Your plan has ended. Renew for ₦{s.price.toLocaleString("en-NG")} to get {monthsText(s.months)} of check-ins, access to all the Poveon health tools, daily cards made from your answers, and member perks. Your history is kept, and your last answers are filled in.</p>
      <ButtonLink href="/account/retake" variant="secondary" icon="clipboard" className="mt-5">Renew my plan</ButtonLink>
    </section>
  );
}
