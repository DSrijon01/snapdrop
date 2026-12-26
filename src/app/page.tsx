import type { Metadata } from "next";
import HomeClient from "./HomeClient";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "Solana Native Super App",
    description:
      "Solana Native Super App for everyday crypto: curated digital collectibles, token swaps, tokenized stocks, native SOL staking, crypto-backed borrowing, and live market intelligence.",
    path: "/",
    keywords: [
      "Street Sync",
      "Solana Super App",
      "Solana NFT Marketplace",
      "Solana Trading",
      "Solana Staking",
      "Tokenized Stocks",
    ],
  }),
  title: {
    absolute: "Street Sync | Solana Native Super App",
  },
};

export default function HomePage() {
  return <HomeClient />;
}
