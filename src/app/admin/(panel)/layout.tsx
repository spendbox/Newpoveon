export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { site } from "@/config/site";
import { supabaseConfigured } from "@/lib/supabase/server";
import { requireAdmin } from "../guard";
import { AdminShell } from "../admin-shell";
import { ADMIN_GROUPS, ADMIN_MAIN } from "../admin-nav";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

// Dark or light, chosen on this device, set before the page shows so it never flashes.
const THEME = `try{document.documentElement.dataset.adminTheme=localStorage.getItem("admin.theme")==="dark"?"dark":"light"}catch(e){}`;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  return (
    <div data-admin className="min-h-screen bg-[var(--admin-bg)] text-ink">
      <script dangerouslySetInnerHTML={{ __html: THEME }} />
      <AdminShell email={admin.email} appName={site.appName} main={ADMIN_MAIN} groups={ADMIN_GROUPS}>
        {supabaseConfigured() ? children : <p className="rounded-xl bg-check-bg px-4 py-3 text-sm text-check-text">The database isn&apos;t connected yet. Add the Supabase keys in Vercel (see docs/SETUP.md) and redeploy.</p>}
      </AdminShell>
    </div>
  );
}
