import type { MetadataRoute } from "next";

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
      url: `${base}/${lang}/explore`,
      lastModified: new Date(),
    });
  }
  return entries;
}
