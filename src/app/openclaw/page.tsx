import OpenclawClient from "./OpenclawClient";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "SS Terminal — AI Trading & Execution System",
  description:
    "Explore Street Sync SS Terminal (OpenClaw): AI-assisted Solana market analysis, autonomous agent workflows, and real-time trade execution.",
  path: "/openclaw",
  keywords: [
    "Solana AI Trading Terminal",
    "SS Terminal",
    "Autonomous Crypto Agents",
    "Solana Execution Engine",
  ],
});

export default function OpenclawPage() {
  return <OpenclawClient />;
}
