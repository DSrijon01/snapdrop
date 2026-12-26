import { SnblPro } from "@/components/features/snbl/pro/SnblPro";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "SS Staking Pro — Borrow Against Crypto & Stocks",
  description:
    "Borrow USDSS or preferred currencies against crypto and tokenized stock collateral with flexible repayment terms and full transaction history on Street Sync Pro Banking.",
  path: "/snbl/snbl-pro",
  keywords: [
    "Crypto Backed Loans Solana",
    "Stock Backed Borrowing",
    "USDSS Borrowing",
    "Street Sync Pro Banking",
  ],
});

export default function SnblProPage() {
  return <SnblPro />;
}
