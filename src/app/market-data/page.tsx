import MarketDataClient from "./MarketDataClient";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Live Crypto & Tokenized Securities Market Data",
  description:
    "Track live Solana crypto prices, tokenized equities charts, DEX vs. Wall Street price spreads, and multi-currency watchlists in real time on Street Sync.",
  path: "/market-data",
  keywords: [
    "Solana Market Data",
    "Live Crypto Charts",
    "Tokenized Equities Prices",
    "Multi-Currency Crypto Tracker",
  ],
});

export default function MarketDataPage() {
  return <MarketDataClient />;
}
