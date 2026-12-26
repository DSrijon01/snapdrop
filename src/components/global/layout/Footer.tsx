"use client";

import React from 'react';
import Link from 'next/link';
import { Twitter, MessageSquare as Discord, Send, Droplets } from 'lucide-react';
import { SolanaLogo } from '@/components/global/theme-logo/SolanaLogo';
import { useLanguage } from '@/context/LanguageContext';

export function Footer() {
  const { solPriceUsd, currency, formatFiat, t } = useLanguage();
  const formattedSolPrice = solPriceUsd !== null ? formatFiat(solPriceUsd) : "---";

  return (
    <footer className="hidden md:flex w-full min-h-[40px] h-auto py-2 bg-background border-t border-border items-center justify-between gap-y-2 px-3 sm:px-6 text-[10px] sm:text-[11px] font-bold text-muted-foreground mt-auto shrink-0 z-40">
      
      {/* First Section: Links & Socials */}
      <div className="flex items-center flex-wrap gap-y-1">
        <div className="flex items-center space-x-1 text-green-500 md:min-w-[68px]">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="uppercase tracking-widest text-[9px]">{t("footer.live")}</span>
        </div>
        <div className="flex items-center space-x-3 sm:space-x-4 md:pl-3">
          <Link href="/about" className="hover:text-foreground transition-colors">
            About
          </Link>
          <Link href="/faq" className="hover:text-foreground transition-colors">
            FAQ
          </Link>
          <Link href="/terms" className="hover:text-foreground transition-colors">
            {t("footer.terms")}
          </Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors">
            {t("footer.privacy")}
          </Link>
          
          <div className="flex items-center space-x-3 pl-4 border-l border-border m-0">
            <a
              href="https://discord.gg/gTz6DDmFq"
              target="_blank"
              rel="me noopener noreferrer"
              className="hover:text-foreground transition-colors"
              aria-label="Discord"
              title="Join Street Sync Discord"
            >
              <Discord className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://t.me/streetsync"
              target="_blank"
              rel="me noopener noreferrer"
              className="hover:text-foreground transition-colors"
              aria-label="Telegram"
              title="Join Street Sync Telegram"
            >
              <Send className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://x.com/streetsyncss"
              target="_blank"
              rel="me noopener noreferrer"
              className="hover:text-foreground transition-colors"
              aria-label="X (Twitter)"
              title="Follow Street Sync on 𝕏"
            >
              <Twitter className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Second Section: Solana Live Pricing (Converted to Active Local Currency) & Network Fee */}
      <div className="hidden md:flex items-center space-x-6">
          <div
            className="flex items-center space-x-2 hover:text-foreground transition-colors cursor-pointer"
            title={`1 SOL in ${currency}${solPriceUsd !== null && currency !== "USD" ? ` ($${solPriceUsd.toFixed(2)} USD)` : ""}`}
          >
              <SolanaLogo className="w-4 h-4 drop-shadow-[0_0_8px_rgba(20,241,149,0.35)]" />
              <span className="text-muted-foreground text-[10px] uppercase font-mono tracking-wider font-semibold">SOL:</span>
              <span className="font-mono text-foreground font-bold">{formattedSolPrice}</span>
              {currency !== "USD" && (
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                  {currency}
                </span>
              )}
          </div>

          <div className="flex items-center space-x-2 hover:text-foreground transition-colors cursor-pointer text-muted-foreground/80" title="Estimated Network Fee">
               <Droplets className="w-3.5 h-3.5 text-primary shrink-0" />
               <span className="text-muted-foreground text-[10px] uppercase font-mono tracking-wider font-semibold">{t("footer.fee")}</span>
               <span className="font-mono text-foreground">0.000005 SOL</span>
          </div>
      </div>

      {/* Third Section: Copyright */}
      <div className="whitespace-nowrap flex items-center space-x-4 w-full sm:w-auto justify-center sm:justify-end mt-1 sm:mt-0 text-[9px] sm:text-[11px]">
        <span>{t("footer.copyright")}</span>
      </div>

    </footer>
  );
}
