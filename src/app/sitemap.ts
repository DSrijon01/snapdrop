import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/metadata";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "daily", priority: 1.0 },
    { path: "/about", changeFrequency: "monthly", priority: 0.9 },
    { path: "/faq", changeFrequency: "monthly", priority: 0.85 },
    { path: "/trade", changeFrequency: "daily", priority: 0.9 },
    { path: "/market-data", changeFrequency: "hourly", priority: 0.9 },
    { path: "/market-news", changeFrequency: "hourly", priority: 0.9 },
    { path: "/snbl", changeFrequency: "daily", priority: 0.85 },
    { path: "/snbl/snbl-pro", changeFrequency: "weekly", priority: 0.8 },
    { path: "/e-plays", changeFrequency: "daily", priority: 0.85 },
    { path: "/openclaw", changeFrequency: "weekly", priority: 0.8 },
    { path: "/ss-scan", changeFrequency: "daily", priority: 0.8 },
    { path: "/sessions", changeFrequency: "daily", priority: 0.75 },
    { path: "/leaderboard", changeFrequency: "daily", priority: 0.75 },
    { path: "/market-data/marketdata-pro", changeFrequency: "weekly", priority: 0.7 },
    { path: "/market-news/marketnews-pro", changeFrequency: "weekly", priority: 0.7 },
    { path: "/e-plays/eplays-pro", changeFrequency: "weekly", priority: 0.7 },
    { path: "/openclaw/openclaw-pro", changeFrequency: "weekly", priority: 0.7 },
    { path: "/ss-scan/ssscan-pro", changeFrequency: "weekly", priority: 0.7 },
    { path: "/sessions/sessions-pro", changeFrequency: "weekly", priority: 0.7 },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.5 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.5 },
  ];

  return routes.map((route) => ({
    url: route.path === "/" ? SITE_URL : `${SITE_URL}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
