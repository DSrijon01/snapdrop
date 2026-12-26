import { MarketNewsPro } from "@/components/features/market-news/pro/MarketNewsPro";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Market News Pro — Event Visualizer & NLP Sentiment",
  description:
    "Explore interactive news correlation graphs and 7-day weighted NLP sentiment analytics with Street Sync Market News Pro.",
  path: "/market-news/marketnews-pro",
});

export default function MarketNewsProPage() {
  return <MarketNewsPro />;
}
