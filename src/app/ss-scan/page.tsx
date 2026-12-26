import SSScanClient from "./SSScanClient";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "SS Scan — On-Chain Solana Wallet & Token Explorer",
  description:
    "Inspect Solana wallet balances, token holdings, transaction signatures, and on-chain activity directly inside Street Sync SS Scan.",
  path: "/ss-scan",
  keywords: [
    "Solana Block Explorer",
    "Solana Wallet Scanner",
    "On-Chain Token Analyzer",
    "SS Scan",
  ],
});

export default function SSScanPage() {
  return <SSScanClient />;
}
