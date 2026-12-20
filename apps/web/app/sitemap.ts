import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/site-config";
import { ALL_SKILLS } from "@/lib/skills/catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/library",
    "/studio",
    "/install",
    "/pricing",
    "/submit",
    "/about",
    "/faq",
    "/privacy",
    "/terms",
    "/refund",
  ].map((route) => ({
    url: `${SITE_CONFIG.url}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.8,
  }));

  const skillRoutes = ALL_SKILLS.map((skill) => ({
    url: `${SITE_CONFIG.url}/skills/${skill.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  return [...staticRoutes, ...skillRoutes];
}
