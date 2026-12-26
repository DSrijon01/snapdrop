import { OpenClawPro } from "@/components/features/openclaw/pro/OpenClawPro";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "SS Terminal Pro — Autonomous AI Execution",
  description:
    "Run GPU-accelerated autonomous Solana execution agents and priority routing with Street Sync SS Terminal Pro.",
  path: "/openclaw/openclaw-pro",
});

export default function OpenclawProPage() {
  return <OpenClawPro />;
}
