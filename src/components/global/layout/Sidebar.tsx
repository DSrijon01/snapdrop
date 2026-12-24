"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWallet } from "@solana/wallet-adapter-react";
import { LineChart, Newspaper, Zap, Terminal, PiggyBank, Activity, Menu, X, Rocket, Search, ShieldCheck } from "lucide-react";
import { UserAvatar } from "@/components/global/layout/UserAvatar";
import { useSubscription } from "@/context/SubscriptionContext";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/components/global/theme-logo/ThemeProvider";
import { TranslationKey } from "@/lib/i18n/translations";
import { AnimatedNavTabSurface } from "@/components/global/nav-effects/AnimatedNavTabSurface";
import { MODULE_NAV_MOTIFS, NavTabMotifId } from "@/components/global/nav-effects/navTabThemes";

const NAV_ITEMS: Array<{ labelKey: TranslationKey; href: string; moduleId: string; icon: any }> = [
  { labelKey: "nav.marketData", href: "/market-data", moduleId: "market-data", icon: LineChart },
  { labelKey: "nav.marketNews", href: "/market-news", moduleId: "market-news", icon: Newspaper },
  { labelKey: "nav.ssScan", href: "/ss-scan", moduleId: "ss-scan", icon: Search },
  { labelKey: "nav.ePlays", href: "/e-plays", moduleId: "e-plays", icon: Zap },
  { labelKey: "nav.ssTerminal", href: "/openclaw", moduleId: "openclaw", icon: Terminal },
  { labelKey: "nav.ssStaking", href: "/snbl", moduleId: "snbl", icon: PiggyBank },
  { labelKey: "nav.sessions", href: "/sessions", moduleId: "sessions", icon: Activity },
];

export function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const { connected, publicKey } = useWallet();
  const { hasAccess } = useSubscription();
  const { t } = useLanguage();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const isAdmin = publicKey?.toBase58() === "9CmjZcTQ8iovjbBKYgWyH6iEKFZpqAuyDpsmbQj5nRHu";

  const navItems = [
    ...NAV_ITEMS,
    ...(isAdmin ? [{ labelKey: "nav.oneClickLaunch" as TranslationKey, href: "/one-click-launch", moduleId: "launch", icon: ShieldCheck }] : []),
  ];

  // Auto-close sidebar on mobile when navigating to a new route
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const toggleSidebar = () => setIsOpen(!isOpen);

  if (!connected) return null;

  return (
    <aside
      className="hidden md:flex group sticky top-0 z-40 h-full w-20 hover:w-[284px] bg-background border-r border-border transition-all duration-300 ease-in-out flex-col overflow-hidden shrink-0"
    >
        {/* User Avatar Area (Highest Element) */}
        <div className="px-2.5 py-2.5 border-b border-border shrink-0 bg-secondary/20 flex items-center md:min-h-[96px] min-h-[88px]">
          <UserAvatar />
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 py-6 px-3 space-y-2 overflow-y-auto overflow-x-hidden scrollbar-hide">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            const isSubscribed = item.moduleId ? hasAccess(item.moduleId) : false;
            const motif: NavTabMotifId = MODULE_NAV_MOTIFS[item.moduleId] ?? "chart";

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group/item relative overflow-hidden ${
                  isSubscribed
                    ? isDark
                      ? "text-white font-bold shadow-[0_4px_20px_rgba(32,129,226,0.32)]"
                      : "text-white font-bold shadow-[0_4px_16px_rgba(218,41,28,0.26)]"
                    : isActive
                    ? "text-primary font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <AnimatedNavTabSurface
                  motif={motif}
                  isActive={isActive}
                  isPro={isSubscribed}
                  variant="sidebar"
                />

                <div className="relative z-10 flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0 transition-transform duration-200 ease-out group-hover/item:scale-110 group-hover/item:-rotate-3">
                    <Icon
                      size={20}
                      className={`transition-colors duration-200 ${
                        isSubscribed
                          ? "text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.45)]"
                          : isActive
                          ? "text-primary"
                          : "text-muted-foreground group-hover/item:text-primary"
                      }`}
                    />
                    {isSubscribed && (
                      <span className="md:group-hover:hidden absolute -top-1 -right-1 w-2 h-2 rounded-full bg-white ring-2 ring-primary/60 animate-pulse" />
                    )}
                  </div>
                  <span
                    className={`md:opacity-0 md:w-0 md:group-hover:opacity-100 md:group-hover:w-auto overflow-hidden text-sm uppercase tracking-wide font-display whitespace-nowrap transition-all duration-300 group-hover/item:translate-x-0.5 ${
                      isSubscribed ? "drop-shadow-[0_1px_6px_rgba(0,0,0,0.25)]" : ""
                    }`}
                  >
                    {t(item.labelKey)}
                  </span>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Trade Button */}
        <div className="p-3 mt-auto border-t border-border shrink-0 bg-background/50 backdrop-blur-md">
          <Link
            href="/trade"
            onClick={() => setIsOpen(false)}
            className="relative overflow-hidden flex items-center gap-3 justify-center md:justify-start px-4 py-3 bg-primary/10 hover:bg-primary border border-primary/20 hover:border-primary text-primary hover:text-primary-foreground rounded-xl transition-all duration-300 shadow-[0_0_15px_rgba(var(--primary),0.1)] hover:shadow-[0_0_20px_rgba(var(--primary),0.4)] group/btn group/item"
          >
            <AnimatedNavTabSurface
              motif="rocket"
              isActive={pathname === "/trade"}
              variant="sidebar"
            />
            <Rocket size={20} className="relative z-10 shrink-0 transition-transform duration-200 group-hover/btn:-translate-y-1 group-hover/btn:scale-110" />
            <span className="relative z-10 md:opacity-0 md:w-0 md:group-hover:opacity-100 md:group-hover:w-auto overflow-hidden font-display font-black uppercase tracking-widest whitespace-nowrap transition-all duration-300">
              {t("nav.tradeExclaim")}
            </span>
          </Link>
        </div>
      </aside>
  );
}

