import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/shell";
import { toolBySlug } from "@/lib/tools/registry";
import { supabaseConfigured } from "@/lib/supabase/server";
import { watchForReadingToken } from "@/lib/tools/watch-server";
import { AddByLink } from "./add-by-link";

export const metadata: Metadata = { title: "Send your reading", robots: { index: false } };
const tool = toolBySlug("family-watch")!;

/** Public: someone with the private link (e.g. Mum) adds a reading without an account. */
export default async function Page({ params }: PageProps<"/tools/family-watch/add/[token]">) {
  const { token } = await params;
  const w = supabaseConfigured() ? await watchForReadingToken(token).catch(() => null) : null;
  return (
    <ToolPage tool={tool} hideHead>
      {w ? <AddByLink token={token} name={w.name} tracks={w.tracks} /> : (
        <div className="rounded-[var(--radius-xl)] bg-surface-2 p-6 text-center"><h1 className="text-[22.5px] font-bold">This link doesn&rsquo;t work any more</h1><p className="mt-2 text-[14px] text-muted">Ask your family to send you a new one.</p></div>
      )}
    </ToolPage>
  );
}
