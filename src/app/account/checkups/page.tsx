import { redirect } from "next/navigation";

/** Check-ups are now called Tests. */
export default function Page() {
  redirect("/account/tests");
}
