import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/shell";
import { toolBySlug } from "@/lib/tools/registry";
import { CalmKit } from "./calm-kit";

const tool = toolBySlug("calm-kit")!;
export const metadata: Metadata = { title: `${tool.name}: ${tool.tagline}`, description: tool.why };

export default function Page() {
  return <ToolPage tool={tool}><CalmKit /></ToolPage>;
}
