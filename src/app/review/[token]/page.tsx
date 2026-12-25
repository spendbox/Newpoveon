export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { Icon } from "@/components/icons";
import { supabaseConfigured } from "@/lib/supabase/server";
import { caseForToken } from "@/lib/doctors/reviews";
import { CaseScreen, Shell } from "./case-screen";

export const metadata: Metadata = { title: "Doctor review", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** A doctor's private link to one case: no login, no patient name. */
export default async function ReviewPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { token } = await params;
  const sp = await searchParams;
  const view = supabaseConfigured() ? await caseForToken(token).catch(() => "gone" as const) : "gone";
  if (view === "gone" || view === "expired") {
    return (
      <Shell>
        <div className="mx-auto max-w-md rounded-[28px] bg-surface p-6 text-center">
          <Icon name="lock" size={28} className="mx-auto text-muted" />
          <h1 className="mt-3 text-xl font-bold">{view === "expired" ? "This link has expired" : "This link no longer works"}</h1>
          <p className="mt-2 text-[14px] text-muted">{view === "expired" ? "Links work for 7 days." : "The case may have moved to another doctor because it wasn't opened in time."} If you think this is wrong, reply to the email you got.</p>
        </div>
      </Shell>
    );
  }
  return <CaseScreen view={view} token={token} sp={sp} />;
}
