import { SSScanPro } from "@/components/features/ss-scan/pro/SSScanPro";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "SS Scan Pro — Multi-Chain Address Flow Tracer",
  description:
    "Trace blockchain address flows, counterparty weights, and live transfer branches with Street Sync SS Scan Pro.",
  path: "/ss-scan/ssscan-pro",
});

export default function SSScanProPage() {
  return <SSScanPro />;
}
