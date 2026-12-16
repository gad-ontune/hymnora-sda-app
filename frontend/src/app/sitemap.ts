import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** The public sections. Detail pages are reached from these catalogues. */
const routes = [
  "/music",
  "/videos",
  "/hymns",
  "/bible",
  "/sermons",
  "/news",
  "/churches",
  "/events",
  "/live",
  "/search",
  "/policies",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    ...routes.map((route) => ({
      url: `${SITE_URL}${route}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
