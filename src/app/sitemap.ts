import type { MetadataRoute } from "next";
const base = "https://github.com/Jithin-J-Nair/TOKYO-MAPPED-IN-LIGHT";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["ja", "en"].map((lang) => ({
    url: `${base}/${lang}`,
    lastModified: new Date(),
    alternates: { languages: { ja: `${base}/ja`, en: `${base}/en` } },
  }));
}
