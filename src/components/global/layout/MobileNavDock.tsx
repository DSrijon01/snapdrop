"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutGrid,
  ArrowLeftRight,
  Zap,
  PiggyBank,
  Menu,
  X,
  LineChart,
  Newspaper,
  Search,
  Terminal,
  Activity,
  ShieldCheck,
  Copy,
  Check,
  Twitter,
  Send,
  MessageSquare as Discord,
  Droplets,
  ArrowRight,
  Wallet,
} from "lucide-react";
import { useSubscription } from "@/context/SubscriptionContext";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/components/global/theme-logo/ThemeProvider";
import { TranslationKey } from "@/lib/i18n/translations";
import { SolanaLogo } from "@/components/global/theme-logo/SolanaLogo";
import { MobileIdentityStreakCard } from "@/components/responsive/MobileIdentityStreakCard";
import { AnimatedNavTabSurface } from "@/components/global/nav-effects/AnimatedNavTabSurface";
import { MODULE_NAV_MOTIFS, NavTabMotifId } from "@/components/global/nav-effects/navTabThemes";
import { getStoredPhantomSession } from "@/lib/wallet/phantomDeeplink";
import toast from "react-hot-toast";

interface NavTab {
  labelKey: TranslationKey;
  href: string;
  moduleId?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  exact?: boolean;
}

const PRIMARY_TABS: NavTab[] = [
  { labelKey: "nav.hub", href: "/", icon: LayoutGrid, exact: true },
  { labelKey: "nav.trade", href: "/trade", icon: ArrowLeftRight },
  { labelKey: "nav.ePlays", href: "/e-plays", moduleId: "e-plays", icon: Zap },
  { labelKey: "nav.staking", href: "/snbl", moduleId: "snbl", icon: PiggyBank },
];

const SECONDARY_MODULES: Array<{
  labelKey: TranslationKey;
  descKey: TranslationKey;
  href: string;
  moduleId: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  { labelKey: "nav.ssTerminal", href: "/openclaw", moduleId: "openclaw", icon: Terminal, descKey: "nav.desc.openclaw" },
  { labelKey: "nav.marketData", href: "/market-data", moduleId: "market-data", icon: LineChart, descKey: "nav.desc.marketData" },
  { labelKey: "nav.marketNews", href: "/market-news", moduleId: "market-news", icon: Newspaper, descKey: "nav.desc.marketNews" },
  { labelKey: "nav.ssScan", href: "/ss-scan", moduleId: "ss-scan", icon: Search, descKey: "nav.desc.ssScan" },
  { labelKey: "nav.sessions", href: "/sessions", moduleId: "sessions", icon: Activity, descKey: "nav.desc.sessions" },
];

export function MobileNavDock() {
  const pathname = usePathname();
  const router = useRouter();
  const { connected, publicKey } = useWallet();
  const { connection } = useConnection();
  const { hasAccess } = useSubscription();
  const { solPriceUsd, formatFiat, t } = useLanguage();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState(true);
  const [mobileWalletAddress, setMobileWalletAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const formattedSolPrice = solPriceUsd !== null ? formatFiat(solPriceUsd) : "---";

  // Keep mobile dock aligned with WalletGate across Phantom/Solflare mobile deeplink sessions
  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncMobileSession = () => {
      const session = getStoredPhantomSession();
      setMobileWalletAddress(session?.publicKey || null);
    };
    syncMobileSession();
    window.addEventListener("phantom_mobile_connected", syncMobileSession);
    window.addEventListener("phantom_mobile_disconnected", syncMobileSession);
    return () => {
      window.removeEventListener("phantom_mobile_connected", syncMobileSession);
      window.removeEventListener("phantom_mobile_disconnected", syncMobileSession);
    };
  }, []);

  const activeAddress = publicKey?.toBase58() || mobileWalletAddress;
  const isAdmin = activeAddress === "9CmjZcTQ8iovjbBKYgWyH6iEKFZpqAuyDpsmbQj5nRHu";

  // Detect screen viewport height so compact screens (e.g. iPhone 17e) get static full-screen without scrolling,
  // while taller screens keep the bottom-sheet layout.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const checkViewport = () => {
      const vh = window.visualViewport?.height ?? window.innerHeight;
      setIsCompactViewport(vh < 780);
    };
    checkViewport();
    window.addEventListener("resize", checkViewport);
    window.visualViewport?.addEventListener("resize", checkViewport);
    return () => {
      window.removeEventListener("resize", checkViewport);
      window.visualViewport?.removeEventListener("resize", checkViewport);
    };
  }, []);

  // Auto-close menu on route change
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  // Prevent background scroll when mobile drawer is open
  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  // Fetch SOL balance
  useEffect(() => {
    if (!publicKey) {
      setBalance(null);
      return;
    }

    let isMounted = true;
    connection.getBalance(publicKey).then((lamports) => {
      if (isMounted) setBalance(lamports / LAMPORTS_PER_SOL);
    }).catch(console.error);

    let subId: number | null = null;
    try {
      subId = connection.onAccountChange(publicKey, (acc) => {
        if (isMounted) setBalance(acc.lamports / LAMPORTS_PER_SOL);
      });
    } catch (e) {
      console.debug("Account change subscription failed:", e);
    }

    return () => {
      isMounted = false;
      if (subId !== null) {
        try {
          connection.removeAccountChangeListener(subId);
        } catch (e) {
          // ignore
        }
      }
    };
  }, [publicKey, connection]);

  const copyAddress = () => {
    if (!activeAddress) return;
    navigator.clipboard.writeText(activeAddress);
    setCopied(true);
    toast.success(t("nav.walletCopied"), {
      id: "wallet-copied-toast",
      icon: (
        <span
          aria-hidden="true"
          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
            isDark
              ? "bg-[#2081e2]/15 border-[#2081e2]/45 text-[#2081e2]"
              : "bg-[#DA291C]/12 border-[#DA291C]/35 text-[#DA291C]"
          }`}
        >
          <Wallet className="w-3.5 h-3.5" />
        </span>
      ),
    });
    setTimeout(() => setCopied(false), 2000);
  };

  // Explicit mobile navigation handler:
  // 1. Avoids unmounting a drawer <Link> synchronously before Next.js linkClicked() runs.
  // 2. Works reliably across iOS Safari, Android Chrome, and Solana Mobile WebView.
  const handleMobileNavigate = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setIsMenuOpen(false);
    if (pathname === href) return;
    router.push(href);
  };

  // Only render when connected (desktop adapter or mobile deeplink session), matching WalletGate
  if (!connected && !mobileWalletAddress) return null;

  return (
    <>
      {/* 1. Persistent Glassmorphic Bottom Dock (Mobile Only) */}
      <nav 
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-xl border-t border-border shadow-[0_-8px_30px_rgba(0,0,0,0.35)] safe-bottom"
        aria-label="Mobile Navigation Dock"
      >
        <div className="flex items-center justify-around px-2 py-1.5 max-w-md mx-auto">
          {PRIMARY_TABS.map((tab) => {
            const isActive = tab.exact 
              ? pathname === tab.href 
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            const isTabPro = tab.moduleId ? hasAccess(tab.moduleId) : false;
            const Icon = tab.icon;

            return (
              <Link
                key={tab.href}
                href={tab.href}
                onClick={(e) => handleMobileNavigate(e, tab.href)}
                className="relative flex flex-col items-center justify-center min-w-[56px] min-h-[48px] py-1 px-2 rounded-xl transition-all duration-200 select-none touch-manipulation group active:scale-95"
              >
                {/* Active Glow Pill */}
                {isActive && (
                  <motion.div
                    layoutId="activeDockTab"
                    className={`absolute inset-0 rounded-xl border overflow-hidden ${
                      isTabPro
                        ? "bg-primary/15 border-primary/50"
                        : "bg-primary/12 border-primary/30"
                    }`}
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                  >
                    <AnimatedNavTabSurface
                      motif="bolt"
                      isActive
                      isPro={isTabPro}
                      variant="mobile-dock"
                    />
                  </motion.div>
                )}

                <div className="relative z-10">
                  <Icon
                    size={20}
                    className={`transition-colors duration-200 ${
                      isActive
                        ? "text-primary scale-110"
                        : isTabPro
                        ? "text-primary/85"
                        : "text-muted-foreground group-hover:text-foreground"
                    }`}
                  />
                  {isTabPro && (
                    <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-primary ring-2 ring-background animate-pulse" />
                  )}
                </div>

                <span
                  className={`relative z-10 text-[10px] font-bold tracking-tight uppercase font-display mt-0.5 transition-colors duration-200 ${
                    isActive
                      ? "text-primary font-black"
                      : isTabPro
                      ? "text-foreground"
                      : "text-muted-foreground group-hover:text-foreground"
                  }`}
                >
                  {t(tab.labelKey)}
                </span>
              </Link>
            );
          })}

          {/* More / Menu Drawer Button */}
          <button
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-label="Toggle All Modules"
            className="relative flex flex-col items-center justify-center min-w-[56px] min-h-[48px] py-1 px-2 rounded-xl transition-all duration-200 select-none touch-manipulation group active:scale-95 text-muted-foreground hover:text-foreground"
          >
            {isMenuOpen && (
              <div className="absolute inset-0 bg-primary/12 rounded-xl border border-primary/30 overflow-hidden">
                <AnimatedNavTabSurface
                  motif="bolt"
                  isActive
                  variant="mobile-dock"
                />
              </div>
            )}
            <div className="relative">
              {isMenuOpen ? (
                <X size={20} className="text-primary transition-transform duration-200" />
              ) : (
                <Menu size={20} className="text-muted-foreground group-hover:text-primary transition-colors duration-200" />
              )}
              {/* Subtle indicator dot */}
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-primary animate-pulse" />
            </div>
            <span
              className={`text-[10px] font-bold tracking-tight uppercase font-display mt-0.5 ${
                isMenuOpen ? "text-primary font-black" : "text-muted-foreground"
              }`}
            >
              {t("nav.menu")}
            </span>
          </button>
        </div>
      </nav>

      {/* 2. Mobile Drawer / Sheet for Additional Modules */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            key="mobile-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMenuOpen(false)}
            className="md:hidden fixed inset-0 bg-background/80 backdrop-blur-md z-[55]"
          />
        )}
        {isMenuOpen && (
          <motion.div
            key="mobile-drawer-sheet"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 350 }}
            className={`md:hidden fixed bottom-0 left-0 right-0 z-[60] bg-card border-t border-border rounded-t-3xl flex flex-col shadow-2xl overflow-hidden safe-bottom ${
              isCompactViewport ? "max-h-[95dvh]" : "max-h-[90dvh]"
            }`}
          >
              {/* Drag Handle & Header */}
              <div
                className={`px-5 flex flex-col items-center border-b border-border/60 shrink-0 ${
                  isCompactViewport ? "pt-2 pb-1.5" : "pt-3 pb-2"
                }`}
              >
                <div className="w-12 h-1.5 rounded-full bg-muted-foreground/30 mb-2" />
                <div className="w-full flex items-center justify-between">
                  <h3 className="text-base font-black uppercase tracking-wider font-display text-foreground">
                    {t("nav.modulesTitle")}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsMenuOpen(false)}
                    aria-label="Close Modules Menu"
                    className="p-1.5 rounded-full bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors touch-manipulation"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Content Body: Fits statically without scroll on standard/compact iPhones */}
              <div
                className={`flex-1 min-h-0 overflow-y-auto scrollbar-hide ${
                  isCompactViewport ? "p-3 space-y-2" : "p-4 space-y-3.5"
                }`}
              >
                {/* User Identity + Daily Login Streak & Level Progression Card */}
                {activeAddress && (
                  <MobileIdentityStreakCard
                    walletAddress={activeAddress}
                    balance={balance}
                    copied={copied}
                    onCopyAddress={copyAddress}
                    onOpenLeaderboard={() => {
                      setIsMenuOpen(false);
                      router.push("/leaderboard");
                    }}
                    compact={isCompactViewport}
                  />
                )}

                {/* Modules Grid */}
                <div>
                  <h4
                    className={`text-[10px] font-mono uppercase tracking-wider text-muted-foreground px-1 ${
                      isCompactViewport ? "mb-1" : "mb-2"
                    }`}
                  >
                    {t("nav.featuresTools")}
                  </h4>
                  <div className={`grid grid-cols-1 ${isCompactViewport ? "gap-1.5" : "gap-2"}`}>
                    {SECONDARY_MODULES.map((item, idx) => {
                      const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                      const Icon = item.icon;
                      const isSubscribed = item.moduleId ? hasAccess(item.moduleId) : false;
                      const motif: NavTabMotifId = MODULE_NAV_MOTIFS[item.moduleId] ?? "chart";

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={(e) => handleMobileNavigate(e, item.href)}
                          className={`group/item relative overflow-hidden flex items-center justify-between rounded-xl border transition-all touch-manipulation active:scale-[0.985] ${
                            isCompactViewport ? "py-2 px-2.5" : "p-3"
                          } ${
                            isSubscribed
                              ? isDark
                                ? "border-[#7dd3fc]/50 text-white font-bold shadow-[0_4px_18px_rgba(32,129,226,0.30)]"
                                : "border-white/40 text-white font-bold shadow-[0_4px_16px_rgba(218,41,28,0.24)]"
                              : isActive
                              ? "border-primary/45 text-primary font-bold shadow-sm"
                              : "bg-muted/25 border-border text-foreground"
                          }`}
                        >
                          <AnimatedNavTabSurface
                            motif={motif}
                            isActive={isActive}
                            isPro={isSubscribed}
                            variant="mobile-card"
                            entranceDelayMs={idx * 65}
                          />

                          <div className="relative z-10 flex items-center gap-3 min-w-0">
                            <div
                              className={`p-2 rounded-lg border shrink-0 transition-all duration-200 group-active/item:scale-105 ${
                                isSubscribed
                                  ? "bg-white/15 border-white/30 text-white backdrop-blur-sm"
                                  : isActive
                                  ? isDark
                                    ? "bg-[#0b1220]/85 border-[#38bdf8]/45 text-primary"
                                    : "bg-white/95 border-[#DA291C]/40 text-primary"
                                  : "bg-background/90 border-border text-muted-foreground group-hover/item:text-primary group-active/item:text-primary"
                              }`}
                            >
                              <Icon size={18} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-xs font-black uppercase tracking-wide font-display truncate ${
                                    isSubscribed ? "text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.25)]" : ""
                                  }`}
                                >
                                  {t(item.labelKey)}
                                </span>
                              </div>
                              <p
                                className={`text-[10px] truncate ${
                                  isSubscribed ? "text-white/85" : "text-muted-foreground"
                                }`}
                              >
                                {t(item.descKey)}
                              </p>
                            </div>
                          </div>
                          {!isActive && !isSubscribed && (
                            <div className="relative z-10 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ml-2 border bg-background/80 border-primary/25 text-primary transition-all group-hover/item:translate-x-0.5">
                              <ArrowRight size={14} />
                            </div>
                          )}
                        </Link>
                      );
                    })}

                    {/* Admin One-Click Launch */}
                    {isAdmin && (
                      <Link
                        href="/one-click-launch"
                        onClick={(e) => handleMobileNavigate(e, "/one-click-launch")}
                        className="group/item relative overflow-hidden flex items-center justify-between p-3 rounded-xl border border-destructive/40 bg-destructive/10 dark:bg-destructive/15 text-destructive transition-all touch-manipulation active:scale-[0.985]"
                      >
                        <AnimatedNavTabSurface
                          motif="shield"
                          isActive={pathname === "/one-click-launch"}
                          variant="mobile-card"
                          entranceDelayMs={SECONDARY_MODULES.length * 65}
                        />
                        <div className="relative z-10 flex items-center gap-3 min-w-0">
                          <div className="p-2 rounded-lg bg-background/90 dark:bg-background/60 border border-destructive/30 shrink-0">
                            <ShieldCheck size={18} />
                          </div>
                          <div className="min-w-0">
                            <span className="text-xs font-black uppercase tracking-wide font-display block truncate">
                              {t("nav.oneClickLaunch")}
                            </span>
                            <p className="text-[10px] text-destructive/80 truncate">{t("nav.desc.launch")}</p>
                          </div>
                        </div>
                        {pathname !== "/one-click-launch" && (
                          <div className="relative z-10 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ml-2 bg-destructive/15 border border-destructive/30 text-destructive group-hover/item:translate-x-0.5 transition-transform">
                            <ArrowRight size={14} />
                          </div>
                        )}
                      </Link>
                    )}
                  </div>
                </div>

                {/* Solana Live Status Strip */}
                <div
                  className={`rounded-2xl bg-muted/40 border border-border flex items-center justify-between text-[11px] font-mono shrink-0 ${
                    isCompactViewport ? "py-2 px-3" : "p-3"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-foreground font-bold">Solana Devnet</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground text-[10px]">
                    <div className="flex items-center gap-1.5">
                      <SolanaLogo className="w-3.5 h-3.5 drop-shadow-[0_0_6px_rgba(20,241,149,0.35)]" />
                      <span className="text-muted-foreground uppercase font-mono tracking-wider font-semibold">SOL:</span>
                      <span className="font-bold text-foreground font-mono">{formattedSolPrice}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Droplets size={12} className="text-primary shrink-0" />
                      <span className="text-muted-foreground uppercase font-mono tracking-wider font-semibold">{t("footer.fee")}</span>
                      <span className="font-mono text-foreground font-semibold">0.000005 SOL</span>
                    </div>
                  </div>
                </div>

                {/* Socials & Legal */}
                <div className={`flex flex-col shrink-0 ${isCompactViewport ? "pt-0.5 gap-1.5" : "pt-2 gap-3"}`}>
                  <div className="flex items-center justify-center gap-6 text-muted-foreground">
                    <a
                      href="https://discord.gg/gTz6DDmFq"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 hover:text-foreground transition-colors"
                      aria-label="Discord"
                      title="Join Street Sync Discord"
                    >
                      <Discord size={18} />
                    </a>
                    <a
                      href="https://t.me/streetsync"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 hover:text-foreground transition-colors"
                      aria-label="Telegram"
                      title="Join Street Sync Telegram"
                    >
                      <Send size={18} />
                    </a>
                    <a
                      href="https://x.com/streetsyncss"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 hover:text-foreground transition-colors"
                      aria-label="X (Twitter)"
                      title="Follow Street Sync on 𝕏"
                    >
                      <Twitter size={18} />
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] font-mono text-muted-foreground/80 pb-2">
                    <Link href="/about" onClick={() => setIsMenuOpen(false)} className="hover:text-foreground transition-colors">
                      About
                    </Link>
                    <span>•</span>
                    <Link href="/faq" onClick={() => setIsMenuOpen(false)} className="hover:text-foreground transition-colors">
                      FAQ
                    </Link>
                    <span>•</span>
                    <Link href="/terms" onClick={() => setIsMenuOpen(false)} className="hover:text-foreground transition-colors">
                      {t("footer.terms")}
                    </Link>
                    <span>•</span>
                    <Link href="/privacy" onClick={() => setIsMenuOpen(false)} className="hover:text-foreground transition-colors">
                      {t("footer.privacy")}
                    </Link>
                    <span>•</span>
                    <span>© 2026 Street Sync</span>
                  </div>
                </div>
              </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
