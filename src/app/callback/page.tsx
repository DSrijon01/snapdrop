import CallbackClient from "./CallbackClient";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Wallet Callback",
  description: "Processing Solana mobile wallet callback response.",
  path: "/callback",
  noIndex: true,
});

export default function CallbackPage() {
  return <CallbackClient />;
}
