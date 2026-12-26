import TradeClient from "./TradeClient";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Trade Crypto, Tokenized Stocks & Derivatives",
  description:
    "Trade Solana tokens, tokenized stocks, options, delivery futures, and perpetual swaps in one non-custodial mobile and desktop terminal on Street Sync.",
  path: "/trade",
  keywords: [
    "Solana DEX Swap",
    "Tokenized Stocks Solana",
    "Crypto Options Trading",
    "Solana Perpetual Swaps",
    "Delivery Futures Solana",
  ],
});

export default function TradePage() {
  return <TradeClient />;
}
