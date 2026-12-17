"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { ClientWalletMultiButton as WalletMultiButton } from "@/components/global/wallet/ClientWalletMultiButton";
import { ThemeToggle } from "@/components/global/theme-logo/ThemeToggle";
import { useTheme } from "@/components/global/theme-logo/ThemeProvider";
import { Logo } from "@/components/global/theme-logo/Logo";
import { MobileSyncModal } from "@/components/features/market-data/MobileSyncModal";
import { LanguageSwitcher } from "@/components/global/i18n/LanguageSwitcher";
import { useLanguage } from "@/context/LanguageContext";
import { getStoredPhantomSession } from "@/lib/wallet/phantomDeeplink";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export function GlobalHeader() {
  const [showMobileSync, setShowMobileSync] = useState(false);
  const [hasMobileSession, setHasMobileSession] = useState(false);
  const pathname = usePathname();
  const { connected } = useWallet();
  const { theme } = useTheme();
  const { t } = useLanguage();
  const isDark = theme === "dark";

  // Keep header auth state aligned with WalletGate across mobile deeplink sessions
  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncSession = () => {
      const session = getStoredPhantomSession();
      setHasMobileSession(Boolean(session && session.publicKey));
    };
    syncSession();
    window.addEventListener("phantom_mobile_connected", syncSession);
    window.addEventListener("phantom_mobile_disconnected", syncSession);
    return () => {
      window.removeEventListener("phantom_mobile_connected", syncSession);
      window.removeEventListener("phantom_mobile_disconnected", syncSession);
    };
  }, []);

  const isUserConnected = connected || hasMobileSession;

  // Conditionally render the "Back/Home" button if not currently on the root.
  const isHome = pathname === "/";

  return (
    <>
      <MobileSyncModal isOpen={showMobileSync} onClose={() => setShowMobileSync(false)} />
      <header className="px-3 sm:px-4 py-3 md:px-6 md:py-4 flex justify-between items-center gap-2 z-50 sticky top-0 bg-background/80 backdrop-blur-md border-b border-border transition-colors duration-300">
        {/* Left Section Navigation & Branding */}
        <div className="flex items-center min-w-0 shrink">
          <Link
            href="/"
            aria-label={!isHome && isUserConnected ? t("header.backToHub") : t("header.home")}
            title={!isHome && isUserConnected ? t("header.backToHub") : "Street Sync"}
            className="flex items-center gap-2.5 group min-w-0"
          >
            {!isHome && isUserConnected ? (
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
              <Logo size={32} className="rounded-sm md:w-10 md:h-10 group-hover:scale-105 transition-transform shrink-0" />
            )}
            <h1 className="hidden md:block text-2xl md:text-3xl font-black text-[var(--brand-text-color)] tracking-tighter cursor-pointer select-none uppercase italic transform -skew-x-6 font-display group-hover:opacity-90 transition-opacity whitespace-nowrap">
              Street Sync
            </h1>
          </Link>
        </div>

        {/* Right Section Actions & Language / Wallet Controls */}
        <div className="flex items-center gap-1 sm:gap-2 md:gap-3 shrink-0">
          {/* Logged-in state (Desktop & Mobile): compact Language button sits left of QR & Night toggle */}
          {isUserConnected && <LanguageSwitcher variant="compact" />}

          <button
            type="button"
            onClick={() => setShowMobileSync(true)}
            className="p-1.5 md:p-2.5 rounded-lg bg-muted hover:bg-muted/80 transition-colors text-foreground border border-border shrink-0 cursor-pointer"
            aria-label={t("header.syncMobile")}
            title={t("header.syncMobile")}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5"
            >
              <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
              <path d="M12 18h.01"></path>
            </svg>
          </button>

          <div className="scale-75 sm:scale-90 md:scale-100 origin-center transition-transform shrink-0">
            <ThemeToggle />
          </div>

          {/* Logged-out state: top-right secondary wallet slot becomes the Language selector;
              Logged-in state: retains the connected WalletMultiButton (copy, disconnect, etc.) */}
          {isUserConnected ? (
            <WalletMultiButton className="!bg-primary hover:!bg-primary/90 transition-all !rounded-xl !font-bold !text-primary-foreground !px-2 sm:!px-3 md:!px-6 !text-[10px] sm:!text-sm md:!text-base !h-8 sm:!h-10 md:!h-12 whitespace-nowrap overflow-hidden text-ellipsis max-w-[116px] sm:max-w-none" />
          ) : (
            <LanguageSwitcher variant="primary" />
          )}
        </div>
      </header>
    </>
  );
}
