import SessionsClient from "./SessionsClient";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Sessions — Live Trading Feeds & Community Insights",
  description:
    "Follow live trading sessions, market research streams, and Solana network activity boards inside Street Sync Sessions.",
  path: "/sessions",
  keywords: [
    "Street Sync Sessions",
    "Crypto Trading Feed",
    "Solana Community Research",
  ],
});

export default function SessionsPage() {
  return <SessionsClient />;
}
