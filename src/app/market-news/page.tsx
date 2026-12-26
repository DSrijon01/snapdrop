import { fetchNews } from "@/lib/newsApi";
import { MarketNewsClient } from "./MarketNewsClient";
import { JsonLd } from "@/components/global/seo/JsonLd";
import {
  buildPageMetadata,
  getNewsCollectionJsonLd,
} from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Live Crypto, Solana & Global Market News",
  description:
    "Hourly curated cryptocurrency, Solana ecosystem, macroeconomics, and global financial headlines with live sentiment scoring on Street Sync.",
  path: "/market-news",
  keywords: [
    "Crypto Market News",
    "Solana News",
    "Financial Headlines",
    "Crypto Sentiment Analysis",
  ],
});

export default async function MarketNewsPage() {
  const data = await fetchNews();
  const combinedArticles = [
    ...(data.headlines || []),
    ...(data.crypto || []),
    ...(data.global || []),
  ].map((item) => ({
    title: item.title,
    url: item.link && item.link !== "#" ? item.link : undefined,
    publishedAt: item.pubDate,
    source: item.source_name,
  }));

  return (
    <>
      <JsonLd data={getNewsCollectionJsonLd(combinedArticles)} />
      <MarketNewsClient initialData={data} />
    </>
  );
}
