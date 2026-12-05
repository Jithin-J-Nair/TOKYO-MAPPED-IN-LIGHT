import type { MetadataRoute } from "next";
import { WORK } from "@/content";

// No live deploy yet — use the GitHub repo as the canonical base.
const base = "https://github.com/Jithin-J-Nair/TOKYO-MAPPED-IN-LIGHT";

export default function sitemap(): MetadataRoute.Sitemap {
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
