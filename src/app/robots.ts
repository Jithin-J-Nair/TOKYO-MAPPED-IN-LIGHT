import type { MetadataRoute } from "next";

const base = "https://github.com/Jithin-J-Nair/TOKYO-MAPPED-IN-LIGHT";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    // No live host yet — point at the repo; replace when a public deploy exists.
    sitemap: `${base}/sitemap.xml`,
  };
}
