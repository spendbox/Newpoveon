import { features } from "@/config/site";
import { lagosDay } from "./engine";

/** Is someone's plan running? While everything is free (features.free), it always is. */
export function planActive(row: { status: string; paid_until: string | null } | null | undefined, today = lagosDay()) {
  if (features.free) return true;
  return !!row && row.status === "active" && !!row.paid_until && row.paid_until >= today;
}
