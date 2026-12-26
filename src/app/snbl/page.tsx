import SnblClient from "./SnblClient";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "SS Staking — Native SOL Staking & Pro Banking",
  description:
    "Stake SOL natively on Solana validators to earn network rewards, or upgrade to SNBL Pro for crypto- and stock-backed borrowing in USDSS and preferred currencies.",
  path: "/snbl",
  keywords: [
    "Solana Native Staking",
    "Stake SOL",
    "Crypto Backed Borrowing Solana",
    "Tokenized Stock Loans",
    "USDSS Stablecoin",
  ],
});

export default function SnblPage() {
  return <SnblClient />;
}
