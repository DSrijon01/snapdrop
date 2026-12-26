import EPlaysClient from "./EPlaysClient";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "E-Plays — On-Chain Solana Prediction Markets",
  description:
    "Participate in fast, non-custodial Solana prediction markets across crypto, sports, and global events with transparent on-chain settlement on Street Sync E-Plays.",
  path: "/e-plays",
  keywords: [
    "Solana Prediction Markets",
    "E-Plays",
    "On-Chain Predictions",
    "Web3 Sports and Crypto Markets",
  ],
});

export default function EPlaysPage() {
  return <EPlaysClient />;
}
