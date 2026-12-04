import type { MetadataRoute } from "next";
import { fetchStrains } from "@/lib/strains-db";
import { routing } from "@/i18n/routing";

const baseUrl = "https://wizl.space";

const corePaths = [
  "",
  "/about",
  "/scan",
  "/strains",
  "/checkin",
  "/pro",
  "/privacy",
  "/terms",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const strainIds = (await fetchStrains()).map(s => s.id);

  const coreEntries = routing.locales.flatMap((locale) =>
    corePaths.map((path) => ({
      url: `${baseUrl}/${locale}${path}`,
      lastModified: now,
      changeFrequency: path === "" ? "weekly" as const : "monthly" as const,
      priority: path === "" ? 1 : path === "/scan" || path === "/strains" ? 0.9 : 0.7,
    }))
  );

  const strainEntries = routing.locales.flatMap((locale) =>
    strainIds.map((id) => ({
      url: `${baseUrl}/${locale}/strains/${encodeURIComponent(id)}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }))
  );

  return [...coreEntries, ...strainEntries];
}
