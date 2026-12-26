"use client";

import { usePathname } from "next/navigation";
import { JsonLd } from "./JsonLd";
import { getBreadcrumbJsonLd } from "@/lib/seo/metadata";

const ROUTE_BREADCRUMBS: Record<string, Array<{ name: string; path: string }>> = {
  "/about": [
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
  ],
  "/faq": [
    { name: "Home", path: "/" },
    { name: "FAQ", path: "/faq" },
  ],
  "/privacy": [
    { name: "Home", path: "/" },
    { name: "Privacy Policy", path: "/privacy" },
  ],
  "/terms": [
    { name: "Home", path: "/" },
    { name: "Terms of Service", path: "/terms" },
  ],
  "/trade": [
    { name: "Home", path: "/" },
    { name: "Trade", path: "/trade" },
  ],
  "/market-data": [
    { name: "Home", path: "/" },
    { name: "Market Data", path: "/market-data" },
  ],
  "/market-data/marketdata-pro": [
    { name: "Home", path: "/" },
    { name: "Market Data", path: "/market-data" },
    { name: "Market Data Pro", path: "/market-data/marketdata-pro" },
  ],
  "/market-news": [
    { name: "Home", path: "/" },
    { name: "Market News", path: "/market-news" },
  ],
  "/market-news/marketnews-pro": [
    { name: "Home", path: "/" },
    { name: "Market News", path: "/market-news" },
    { name: "Market News Pro", path: "/market-news/marketnews-pro" },
  ],
  "/snbl": [
    { name: "Home", path: "/" },
    { name: "SS Staking", path: "/snbl" },
  ],
  "/snbl/snbl-pro": [
    { name: "Home", path: "/" },
    { name: "SS Staking", path: "/snbl" },
    { name: "Pro Banking", path: "/snbl/snbl-pro" },
  ],
  "/e-plays": [
    { name: "Home", path: "/" },
    { name: "E-Plays", path: "/e-plays" },
  ],
  "/e-plays/eplays-pro": [
    { name: "Home", path: "/" },
    { name: "E-Plays", path: "/e-plays" },
    { name: "E-Plays Pro", path: "/e-plays/eplays-pro" },
  ],
  "/openclaw": [
    { name: "Home", path: "/" },
    { name: "SS Terminal", path: "/openclaw" },
  ],
  "/openclaw/openclaw-pro": [
    { name: "Home", path: "/" },
    { name: "SS Terminal", path: "/openclaw" },
    { name: "SS Terminal Pro", path: "/openclaw/openclaw-pro" },
  ],
  "/ss-scan": [
    { name: "Home", path: "/" },
    { name: "SS Scan", path: "/ss-scan" },
  ],
  "/ss-scan/ssscan-pro": [
    { name: "Home", path: "/" },
    { name: "SS Scan", path: "/ss-scan" },
    { name: "SS Scan Pro", path: "/ss-scan/ssscan-pro" },
  ],
  "/sessions": [
    { name: "Home", path: "/" },
    { name: "Sessions", path: "/sessions" },
  ],
  "/sessions/sessions-pro": [
    { name: "Home", path: "/" },
    { name: "Sessions", path: "/sessions" },
    { name: "Sessions Pro", path: "/sessions/sessions-pro" },
  ],
  "/leaderboard": [
    { name: "Home", path: "/" },
    { name: "Leaderboard", path: "/leaderboard" },
  ],
};

/**
 * Renders route-specific BreadcrumbList JSON-LD outside WalletGate
 * so search crawlers receive structured breadcrumbs on every static route
 * without relaxing wallet-gated app access.
 */
export function RouteBreadcrumbJsonLd() {
  const pathname = usePathname();
  const normalized = pathname ? pathname.replace(/\/+$/, "") || "/" : "/";
  const trail = ROUTE_BREADCRUMBS[normalized];
  if (!trail) return null;
  return <JsonLd data={getBreadcrumbJsonLd(trail)} />;
}
