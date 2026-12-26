import Link from "next/link";
import { ShieldCheck, Layers, Globe, Lock, ArrowRight } from "lucide-react";
import {
  buildPageMetadata,
  OFFICIAL_SOCIAL_LINKS,
} from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "About Street Sync",
  description:
    "Learn about Street Sync — the non-custodial Solana-native super app for everyday crypto trading, tokenized stocks, native SOL staking, crypto-backed borrowing, market intelligence, and digital collectibles.",
  path: "/about",
  keywords: [
    "About Street Sync",
    "Solana Super App",
    "Non-custodial Solana DeFi",
    "Tokenized Stocks Solana",
    "Crypto Backed Borrowing",
  ],
});

const MODULES = [
  {
    name: "Trade Terminal",
    href: "/trade",
    summary:
      "Swap Solana tokens and trade tokenized stocks, options, delivery futures, and perpetual swaps on desktop and mobile.",
  },
  {
    name: "SS Staking & Pro Banking",
    href: "/snbl",
    summary:
      "Delegate native SOL for network rewards and unlock SNBL Pro to borrow USDSS or preferred currencies against crypto or stock collateral.",
  },
  {
    name: "Market Data & News",
    href: "/market-data",
    summary:
      "Real-time crypto and tokenized equity charts paired with hourly curated market headlines and multi-currency conversion.",
  },
  {
    name: "E-Plays & SS Scan",
    href: "/e-plays",
    summary:
      "Interactive on-chain prediction markets, Solana wallet and token analytics, AI execution terminal, and curated digital collectibles.",
  },
];

export default function AboutPage() {
  return (
    <article className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10 text-foreground">
      <header className="space-y-4 border-b border-border pb-8">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/25">
          Solana Native Super App
        </span>
        <h1 className="text-3xl sm:text-5xl font-black font-display tracking-tight">
          About Street Sync
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
          Street Sync brings everyday crypto trading, tokenized equities, native SOL staking,
          collateralized borrowing, real-time market intelligence, and digital collectibles together
          in one fast, non-custodial Solana web application.
        </p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-card border border-border space-y-2">
          <Lock className="w-5 h-5 text-primary" />
          <h2 className="font-display font-bold text-base">Strictly Non-Custodial</h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Your private keys and seed phrases never leave your wallet. Every transaction is signed
            directly in Phantom, Solflare, or compatible Solana wallets.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2">
          <Globe className="w-5 h-5 text-primary" />
          <h2 className="font-display font-bold text-base">Built for Global Users</h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            18+ supported languages with live FX currency conversion across desktop browsers, mobile
            devices, and installable PWA mode.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2">
          <ShieldCheck className="w-5 h-5 text-primary" />
          <h2 className="font-display font-bold text-base">Wallet-Gated Continuity</h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            No passwords or centralized account lock-in. Connect your Solana address to access your
            vault, streak level, leaderboard standing, and Pro modules.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-primary" />
          <h2 className="text-xl sm:text-2xl font-display font-black tracking-tight">
            Core Ecosystem Modules
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {MODULES.map((mod) => (
            <Link
              key={mod.href}
              href={mod.href}
              className="group p-5 rounded-2xl bg-card border border-border hover:border-primary/40 transition-all flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-base group-hover:text-primary transition-colors">
                  {mod.name}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {mod.summary}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                Open Module <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="p-6 rounded-2xl bg-card border border-border space-y-4">
        <h2 className="text-lg font-display font-bold">Official Community &amp; Verification</h2>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          Always verify that you are accessing Street Sync at{" "}
          <strong className="text-foreground">https://streetsync-ss.com</strong>. Our only official
          community channels are listed below:
        </p>
        <div className="flex flex-wrap gap-3 text-xs font-semibold">
          <a
            href={OFFICIAL_SOCIAL_LINKS.x}
            target="_blank"
            rel="me noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-muted hover:bg-muted/80 border border-border transition-colors"
          >
            X (@streetsyncss)
          </a>
          <a
            href={OFFICIAL_SOCIAL_LINKS.discord}
            target="_blank"
            rel="me noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-muted hover:bg-muted/80 border border-border transition-colors"
          >
            Official Discord
          </a>
          <a
            href={OFFICIAL_SOCIAL_LINKS.telegram}
            target="_blank"
            rel="me noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-muted hover:bg-muted/80 border border-border transition-colors"
          >
            Official Telegram
          </a>
        </div>
      </section>

      <nav
        aria-label="Trust and legal links"
        className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground"
      >
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/" className="hover:text-primary font-semibold transition-colors">
            Launch App
          </Link>
          <Link href="/faq" className="hover:text-primary font-semibold transition-colors">
            FAQ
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
