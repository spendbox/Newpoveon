import type { ReactNode } from "react";
import { AccountNav } from "@/app/account/account-nav";
import { site } from "@/config/site";
import { currentUser, supabaseConfigured } from "@/lib/supabase/server";

/**
 * Wraps pages outside the dashboard (tools, lab tests, medicines, health guides) so a signed-in
 * person keeps the same menu: the sidebar on a computer, the bottom bar on a phone. Everyone else
 * sees the page as before. The page brings its own header, so the phone top bar is left off.
 */
export async function SignedInShell({ children }: { children: ReactNode }) {
  if (!supabaseConfigured()) return children;
  const user = await currentUser().catch(() => null);
  if (!user) return children;
  return (
    <div className="md:flex">
      <AccountNav email={user.email ?? ""} appName={site.appName} topBar={false} />
      <div className="min-w-0 flex-1 pb-24 md:pb-0">{children}</div>
    </div>
  );
}
