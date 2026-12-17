"use server";
import { redirect } from "next/navigation";
import { submitReview } from "@/lib/doctors/reviews";

/** The doctor's review, sent from their private link. The link itself is the permission. */
export async function submitReviewAction(f: FormData) {
  const token = String(f.get("token") ?? "").slice(0, 80);
  if (!/^[A-Za-z0-9_-]{30,60}$/.test(token)) redirect("/");
  const res = await submitReview(token, {
    agree: f.get("agree") !== "no",
    notes: String(f.get("notes") ?? ""),
    prescription: String(f.get("prescription") ?? ""),
  });
  redirect(res.ok ? `/review/${token}?done=${res.first ? "1" : "2"}` : `/review/${token}?err=${encodeURIComponent(res.error)}`);
}
