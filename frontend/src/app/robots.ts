import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * Crawlers are welcome on the public catalogue. The personal surfaces (an
 * account's settings and library, and the reel studio) are behind a session
 * anyway; keeping them out of the index avoids empty pages in search results.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/settings", "/library", "/reels/create"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
