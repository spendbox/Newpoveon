import { notFound } from "next/navigation";
import { features } from "@/config/site";

/** The doctors area is switched off for now (features.doctors): every page here is "not found". */
export default function Layout({ children }: { children: React.ReactNode }) {
  if (!features.doctors) notFound();
  return children;
}
