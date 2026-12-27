import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/create",
          "/search",
          "/reels",
          "/demo-report",
          "/privacy",
          "/about",
        ],
        disallow: ["/api/"],
      },
    ],
    sitemap: "https://insta-wrapped-eight.vercel.app/sitemap.xml",
    host: "https://insta-wrapped-eight.vercel.app",
  };
}
