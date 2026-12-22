import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { SYMPTOMS } from "@/content/symptoms";
import { LEARN_ORDER } from "@/content/learn";

/** The public pages, so search engines find them (the symptom guides most of all). */
export default function sitemap(): MetadataRoute.Sitemap {
  const u = (path: string, priority: number) => ({ url: `${site.siteUrl}${path}`, priority });
  return [
    u("/", 1),
    u("/symptoms", 0.9),
    ...SYMPTOMS.map((s) => u(`/symptoms/${s.slug}`, 0.8)),
    u("/brain", 0.8),
    u("/memory", 0.7),
    u("/reaction", 0.7),
    u("/focus", 0.7),
    u("/iq", 0.7),
    u("/brain-age", 0.7),
    u("/doctor", 0.6),
    u("/home-tests", 0.6),
    u("/medication", 0.5),
    u("/learn", 0.5),
    ...LEARN_ORDER.map((s) => u(`/learn/${s}`, 0.4)),
    u("/privacy", 0.2),
    u("/terms", 0.2),
  ];
}
