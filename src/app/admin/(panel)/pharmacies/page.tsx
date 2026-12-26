import { redirect } from "next/navigation";

/** The pharmacy QR page grew into the Poveon Network page. */
export default function PharmaciesMoved() {
  redirect("/admin/network");
}
