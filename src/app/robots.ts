import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/** Lets search engines in, keeps them out of private areas, and points them at the sitemap. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/api/", "/review/", "/auth", "/v/"] },
    sitemap: `${site.siteUrl}/sitemap.xml`,
  };
}
