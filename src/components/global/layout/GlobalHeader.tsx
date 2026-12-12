"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { ClientWalletMultiButton as WalletMultiButton } from "@/components/global/wallet/ClientWalletMultiButton";
import { ThemeToggle } from "@/components/global/theme-logo/ThemeToggle"; 
import { useTheme } from "@/components/global/theme-logo/ThemeProvider";
import { Logo } from "@/components/global/theme-logo/Logo";
import { MobileSyncModal } from "@/components/features/market-data/MobileSyncModal";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export function GlobalHeader() {
  const [showMobileSync, setShowMobileSync] = useState(false);
  const pathname = usePathname();
  const { connected } = useWallet();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  
  // Conditionally render the "Back/Home" button if not currently on the root.
  const isHome = pathname === '/';

  return (
    <>
      <MobileSyncModal isOpen={showMobileSync} onClose={() => setShowMobileSync(false)} />
      <header className="px-4 py-3 md:px-6 md:py-4 flex justify-between items-center z-50 sticky top-0 bg-background/80 backdrop-blur-md border-b border-border transition-colors duration-300">
        
        {/* Left Section Navigation & Branding */}
        <div className="flex items-center">
            <Link
              href="/"
              aria-label={!isHome && connected ? "Back to Hub" : "Street Sync Home"}
              title={!isHome && connected ? "Back to Hub" : "Street Sync"}
              className="flex items-center gap-2.5 group"
            >
                {!isHome && connected ? (
                  <div
                    className={`w-8 h-8 md:w-10 md:h-10 rounded-lg border flex items-center justify-center transition-all shrink-0 ${
                      isDark
                        ? "bg-[#1d4ed8]/35 border-[#2563eb]/85 text-[#60a5fa] group-hover:bg-[#2081e2]/55 group-hover:border-[#3b82f6] group-hover:text-white shadow-[0_0_14px_rgba(32,129,226,0.35)]"
                        : "bg-[#DA291C]/12 border-[#DA291C]/45 text-[#DA291C] group-hover:bg-[#DA291C]/22 group-hover:border-[#DA291C]/75 shadow-[0_0_10px_rgba(218,41,28,0.14)]"
                    }`}
                  >
                    <ArrowLeft className="w-4 h-4 md:w-5 md:h-5 group-hover:-translate-x-0.5 transition-transform" />
                  </div>
                ) : (
                  <Logo size={32} className="rounded-sm md:w-10 md:h-10 group-hover:scale-105 transition-transform" />
                )}
                <h1 className="hidden md:block text-2xl md:text-3xl font-black text-[var(--brand-text-color)] tracking-tighter cursor-pointer select-none uppercase italic transform -skew-x-6 font-display group-hover:opacity-90 transition-opacity">
                Street Sync
                </h1>
            </Link>
        </div>

        {/* Right Section Actions & Wallet Connect */}
        <div className="flex items-center gap-1.5 sm:gap-2 md:gap-4 shrink-0">
            <button 
              onClick={() => setShowMobileSync(true)}
              className="p-1.5 md:p-2.5 rounded-lg bg-muted hover:bg-muted/80 transition-colors text-foreground border border-border shrink-0"
              aria-label="Mobile Sync"
              title="Sync to Mobile"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5">
                <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
                <path d="M12 18h.01"></path>
              </svg>
            </button>
            <div className="scale-75 sm:scale-90 md:scale-100 origin-right transition-transform">
               <ThemeToggle />
            </div>
            <WalletMultiButton className="!bg-primary hover:!bg-primary/90 transition-all !rounded-xl !font-bold !text-primary-foreground !px-2.5 sm:!px-3 md:!px-6 !text-[10px] sm:!text-sm md:!text-base !h-8 sm:!h-10 md:!h-12 whitespace-nowrap overflow-hidden text-ellipsis max-w-[120px] sm:max-w-none" />
        </div>
      </header>
    </>
  );
}
