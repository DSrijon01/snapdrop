import { SessionsPro } from "@/components/features/sessions/pro/SessionsPro";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Sessions Pro — Sync Feed Hub & Network Analytics",
  description:
    "Access quantitative research feeds, subscriber channels, and cross-DEX network analytics in Street Sync Sessions Pro.",
  path: "/sessions/sessions-pro",
});

export default function SessionsProPage() {
  return <SessionsPro />;
}
