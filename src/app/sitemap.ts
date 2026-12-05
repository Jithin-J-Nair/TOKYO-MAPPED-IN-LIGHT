import type { MetadataRoute } from "next";
import { WORK } from "@/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://tokyo-mapped-in-light.vercel.app";
  const entries: MetadataRoute.Sitemap = [];
  for (const lang of ["ja", "en"]) {
    entries.push({
      url: `${base}/${lang}`,
      lastModified: new Date(),
      alternates: { languages: { ja: `${base}/ja`, en: `${base}/en` } },
    });
    entries.push({
      url: `${base}/${lang}/concierge`,
      lastModified: new Date(),
    });
    for (const w of WORK) {
      entries.push({
        url: `${base}/${lang}/work/${w.slug}`,
        lastModified: new Date(),
      });
    }
  }
  return entries;
}
