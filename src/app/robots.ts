import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://tokyo-mapped-in-light.vercel.app/sitemap.xml",
  };
}
