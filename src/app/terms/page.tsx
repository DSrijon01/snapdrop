import Link from "next/link";
import { FileText } from "lucide-react";
import {
  buildPageMetadata,
  OFFICIAL_SOCIAL_LINKS,
} from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Terms of Service",
  description:
    "Street Sync Terms of Service covering non-custodial Solana software access, Devnet and experimental feature disclosures, risk notices, and user responsibilities.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <article className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8 text-foreground">
      <header className="space-y-3 border-b border-border pb-6">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/25">
          <FileText className="w-3.5 h-3.5" />
          Legal Terms
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display tracking-tight">
          Terms of Service
        </h1>
        <p className="text-xs font-mono text-muted-foreground">
          Last updated: December 2026 · Domain: https://streetsync-ss.com
        </p>
      </header>

      <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-display font-bold text-foreground">
            1. Non-Custodial Software Interface
          </h2>
          <p>
            Street Sync provides a non-custodial web interface for interacting with Solana
            protocols, market data feeds, and digital collectible tools. Street Sync is not a
            custodian, broker-dealer, licensed exchange, or financial advisor. You retain sole
            control over your wallet and signed transactions.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-display font-bold text-foreground">
            2. Devnet &amp; Experimental Modules
          </h2>
          <p>
            Portions of Street Sync currently operate on Solana Devnet or use simulated settlement
            environments for testing tokenized equities, options, futures, perpetual swaps, and
            borrowing flows. Devnet tokens carry no monetary value and test state may be reset
            during upgrades.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-display font-bold text-foreground">
            3. No Financial Advice &amp; Risk Disclosure
          </h2>
          <p>
            All charts, news headlines, AI insights, and market indicators shown in Street Sync are
            provided strictly for informational purposes. Digital assets, staking, leverage, and
            derivatives involve substantial risk of loss. Always verify transaction prompts in your
            wallet before approving.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-display font-bold text-foreground">
            4. Eligibility &amp; Compliance
          </h2>
          <p>
            You are responsible for ensuring that your use of Street Sync and blockchain software
            complies with all applicable laws and regulations in your jurisdiction.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-display font-bold text-foreground">
            5. Official Contact
          </h2>
          <p>
            Questions regarding these terms may be directed via{" "}
            <a
              href={OFFICIAL_SOCIAL_LINKS.discord}
              target="_blank"
              rel="me noopener noreferrer"
              className="text-primary hover:underline font-semibold"
            >
              Discord
            </a>{" "}
            or{" "}
            <a
              href={OFFICIAL_SOCIAL_LINKS.telegram}
              target="_blank"
              rel="me noopener noreferrer"
              className="text-primary hover:underline font-semibold"
            >
              Telegram
            </a>
            .
          </p>
        </section>
      </div>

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
          <Link href="/faq" className="hover:text-primary font-semibold transition-colors">
            FAQ
          </Link>
          <Link href="/privacy" className="hover:text-primary font-semibold transition-colors">
            Privacy Policy
          </Link>
        </div>
        <span>© 2026 Street Sync. Built on Solana.</span>
      </nav>
    </article>
  );
}
