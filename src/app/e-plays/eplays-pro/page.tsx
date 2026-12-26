import { EPlaysPro } from "@/components/features/e-plays/pro/EPlaysPro";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "E-Plays Pro — Prediction Volume & Sentiment Analytics",
  description:
    "Unlock real-time prediction volume heatmaps, sentiment logs, and accuracy analytics with Street Sync E-Plays Pro.",
  path: "/e-plays/eplays-pro",
});

export default function EPlaysProPage() {
  return <EPlaysPro />;
}
