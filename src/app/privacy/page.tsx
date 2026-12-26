import Link from "next/link";
import { Shield } from "lucide-react";
import {
  buildPageMetadata,
  OFFICIAL_SOCIAL_LINKS,
} from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Privacy Policy",
  description:
    "Street Sync Privacy Policy explaining non-custodial wallet usage, public blockchain data, local browser storage, and third-party Solana RPC and market data services.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <article className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8 text-foreground">
      <header className="space-y-3 border-b border-border pb-6">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/25">
          <Shield className="w-3.5 h-3.5" />
          Legal &amp; Privacy
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-xs font-mono text-muted-foreground">
          Last updated: December 2026 · Domain: https://streetsync-ss.com
        </p>
      </header>

      <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-display font-bold text-foreground">
            1. Non-Custodial Architecture
          </h2>
          <p>
            Street Sync is a non-custodial Web3 software interface built for the Solana ecosystem.
            We never request, collect, access, or store your private keys, recovery phrases, or
            wallet passwords.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-display font-bold text-foreground">
            2. Information We Process
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-foreground">Public Wallet Address:</strong> When you connect a
              Solana wallet, your public address is used to read on-chain balances, display digital
              collectibles, track daily login streaks, and verify Pro module subscriptions.
            </li>
            <li>
              <strong className="text-foreground">Local Browser Storage:</strong> UI preferences
              such as theme mode, language/currency selection, watchlists, session inactivity
              timestamps, and simulated transaction history are stored locally in your browser.
            </li>
            <li>
              <strong className="text-foreground">Public Blockchain &amp; Leaderboard Records:</strong>{" "}
              Transactions you sign on Solana are permanently public on the blockchain ledger.
              Daily check-in streaks and leaderboard levels tied to your public wallet address are
              stored in our application database to power progression features.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-display font-bold text-foreground">
            3. Third-Party Infrastructure Providers
          </h2>
          <p>
            To deliver live Solana balances, quotes, charts, and market news, your browser connects
            to third-party RPC nodes and public market data APIs (such as Solana RPC endpoints,
            exchange price feeds, and FX rate providers). Those providers may process standard
            network request metadata (such as IP address and browser user-agent) under their own
            privacy policies.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-display font-bold text-foreground">
            4. Your Choices &amp; Data Control
          </h2>
          <p>
            You can disconnect your wallet at any time and clear local browser storage to remove
            saved preferences and local session state. Street Sync does not sell personal
            information to third-party advertisers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-display font-bold text-foreground">5. Contact</h2>
          <p>
            For privacy questions, reach the Street Sync team through our official{" "}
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
              href={OFFICIAL_SOCIAL_LINKS.x}
              target="_blank"
              rel="me noopener noreferrer"
              className="text-primary hover:underline font-semibold"
            >
              X (@streetsyncss)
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
          <Link href="/terms" className="hover:text-primary font-semibold transition-colors">
            Terms of Service
          </Link>
        </div>
        <span>© 2026 Street Sync. Built on Solana.</span>
      </nav>
    </article>
  );
}
