import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/settings";

export const revalidate = 3600;

export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await getSiteSettings();
  const base = (settings.siteUrl || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: settings.indexSite ? ["/admin", "/api"] : "/",
      },
      ...(settings.indexSite ? [] : [{ userAgent: "*", disallow: "/" }]),
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
