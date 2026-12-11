import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/shell";
import { toolBySlug } from "@/lib/tools/registry";
import { NaijaPlate } from "./naija-plate";

const tool = toolBySlug("naija-plate")!;
export const metadata: Metadata = { title: `${tool.name}: ${tool.tagline}`, description: tool.why };

export default function Page() {
  return <ToolPage tool={tool}><NaijaPlate /></ToolPage>;
}
