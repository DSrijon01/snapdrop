import Link from "next/link";
import { HelpCircle } from "lucide-react";
import { JsonLd } from "@/components/global/seo/JsonLd";
import {
  buildPageMetadata,
  getFaqJsonLd,
  SITE_FAQ_ITEMS,
} from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Frequently Asked Questions (FAQ)",
  description:
    "Answers to common questions about Street Sync on Solana: non-custodial wallet security, wallet-gated access, trading, staking, borrowing, multi-currency support, and Solana Devnet testing.",
  path: "/faq",
  keywords: [
    "Street Sync FAQ",
    "Solana Wallet Security",
    "How Street Sync Works",
    "Solana Super App Questions",
  ],
});

export default function FaqPage() {
  return (
    <article className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8 text-foreground">
      <JsonLd data={getFaqJsonLd()} />

      <header className="space-y-3 border-b border-border pb-6">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/25">
          <HelpCircle className="w-3.5 h-3.5" />
          Support &amp; Security
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display tracking-tight">
          Frequently Asked Questions
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
          Everything you need to know about how Street Sync works, wallet security, supported
          Solana assets, and global currency settings.
        </p>
      </header>

      <section className="space-y-4">
        {SITE_FAQ_ITEMS.map((item) => (
          <div
            key={item.question}
            className="p-5 sm:p-6 rounded-2xl bg-card border border-border space-y-2"
          >
            <h2 className="font-display font-bold text-base sm:text-lg text-foreground">
              {item.question}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {item.answer}
            </p>
          </div>
        ))}
      </section>

      <nav
        aria-label="Trust and legal links"
        className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground"
      >
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/" className="hover:text-primary font-semibold transition-colors">
            Launch App
          </Link>
          <Link href="/about" className="hover:text-primary font-semibold transition-colors">
            About
          </Link>
          <Link href="/privacy" className="hover:text-primary font-semibold transition-colors">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-primary font-semibold transition-colors">
            Terms of Service
          </Link>
        </div>
        <span>© 2026 Street Sync. Built on Solana.</span>
      </nav>
    </article>
  );
}
