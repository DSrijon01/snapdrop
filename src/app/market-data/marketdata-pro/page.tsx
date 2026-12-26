import { MarketDataPro } from "@/components/features/market-data/pro/MarketDataPro";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Market Data Pro — AI Market Advisor & Portfolio Suite",
  description:
    "Access AI-powered portfolio analytics, multi-asset market intelligence, and real-time trade signals inside Street Sync Market Data Pro.",
  path: "/market-data/marketdata-pro",
});

export default function MarketDataProPage() {
  return <MarketDataPro />;
}
