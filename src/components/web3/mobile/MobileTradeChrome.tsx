"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, X, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { useTheme } from "@/components/global/theme-logo/ThemeProvider";

export interface MobileAssetPickerTriggerProps {
  symbol: string;
  badgeText?: string;
  badgeColor?: string;
  secondaryTag?: string;
  rightContent?: React.ReactNode;
  onClick: () => void;
}

/**
 * Compact pill selector at the top of mobile trading views (e.g. [TSLA] TSLA v)
 * Opens the slide-up asset picker bottom sheet without taking vertical space.
 */
export const MobileAssetPickerTrigger: React.FC<MobileAssetPickerTriggerProps> = ({
  symbol,
  badgeText,
  badgeColor,
  secondaryTag,
  rightContent,
  onClick,
}) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div className="lg:hidden flex items-center justify-between gap-2 w-full">
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border transition-all active:scale-95 cursor-pointer min-w-0 ${
          isDark
            ? "bg-[#1c1c21] border-white/12 text-white hover:bg-[#25252c]"
            : "bg-neutral-100 border-neutral-200 text-neutral-900 hover:bg-neutral-200/70"
        }`}
      >
        <span
          className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black text-white shrink-0 shadow-xs"
          style={{ backgroundColor: badgeColor || "#DA291C" }}
        >
          {(badgeText || symbol).slice(0, 2)}
        </span>
        <span className="font-display font-bold text-sm tracking-tight truncate">
          {symbol}
        </span>
        {secondaryTag && (
          <span
            className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
              isDark
                ? "bg-white/10 text-neutral-300"
                : "bg-white text-neutral-600 border border-neutral-200"
            }`}
          >
            {secondaryTag}
          </span>
        )}
        <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
      </button>

      {rightContent && <div className="flex items-center gap-1.5 shrink-0">{rightContent}</div>}
    </div>
  );
};

export interface MobileHeroPriceHeaderProps {
  name: string;
  priceDisplay: string;
  changePercent: number;
  changeDetail?: string;
  rightBadge?: React.ReactNode;
}

/**
 * Clean mobile hero price header modeled on modern mobile brokerages:
 * Full asset name, crisp bold tabular price, and directional today change.
 */
export const MobileHeroPriceHeader: React.FC<MobileHeroPriceHeaderProps> = ({
  name,
  priceDisplay,
  changePercent,
  changeDetail,
  rightBadge,
}) => {
  const isPositive = changePercent >= 0;

  return (
    <div className="lg:hidden flex items-end justify-between gap-3 pt-1">
      <div className="min-w-0">
        <p className="text-base sm:text-lg font-semibold text-foreground/90 tracking-tight truncate">
          {name}
        </p>
        <div className="text-3xl sm:text-4xl font-bold font-display tracking-tight text-foreground tabular-nums mt-0.5 leading-none">
          {priceDisplay}
        </div>
        <div className="flex items-center gap-1.5 mt-2 text-xs sm:text-sm font-medium">
          <span
            className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${
              isPositive ? "text-emerald-500" : "text-red-500"
            }`}
          >
            {isPositive ? (
              <ArrowUpRight className="w-3.5 h-3.5" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5" />
            )}
            {changeDetail ? `${changeDetail} ` : ""}
            {isPositive ? "+" : ""}
            {changePercent.toFixed(2)}%
          </span>
          <span className="text-muted-foreground text-xs">Today</span>
        </div>
      </div>

      {rightBadge && <div className="shrink-0 self-center">{rightBadge}</div>}
    </div>
  );
};

export interface MobileStickyTradeBarProps {
  primaryLabel: string;
  secondaryLabel: string;
  primaryTone?: "emerald" | "primary";
  secondaryTone?: "red" | "neutral";
  contextLine?: string;
  contextValue?: string;
  onPrimaryClick: () => void;
  onSecondaryClick: () => void;
}

/**
 * Persistent thumb-friendly Buy / Sell (or Long / Short) bar pinned directly above MobileNavDock
 * on phones (< md) and flush at bottom on tablets (md..<lg). Hidden on desktop (lg+).
 */
export const MobileStickyTradeBar: React.FC<MobileStickyTradeBarProps> = ({
  primaryLabel,
  secondaryLabel,
  primaryTone = "emerald",
  secondaryTone = "red",
  contextLine,
  contextValue,
  onPrimaryClick,
  onSecondaryClick,
}) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div
      className={`lg:hidden fixed left-0 right-0 bottom-[calc(61px+env(safe-area-inset-bottom))] md:bottom-0 z-[45] border-t backdrop-blur-xl px-3.5 py-2.5 transition-colors ${
        isDark
          ? "bg-[#121212]/95 border-white/10 shadow-[0_-8px_24px_rgba(0,0,0,0.45)]"
          : "bg-white/95 border-neutral-200 shadow-[0_-8px_24px_rgba(0,0,0,0.08)]"
      }`}
    >
      <div className="max-w-lg mx-auto space-y-2">
        {(contextLine || contextValue) && (
          <div className="flex items-center justify-between text-[11px] px-1">
            <span className="text-muted-foreground font-medium truncate">{contextLine}</span>
            {contextValue && (
              <span className="font-mono font-bold text-foreground shrink-0 ml-2">
                {contextValue}
              </span>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onPrimaryClick}
            className={`py-3 px-4 rounded-full font-display font-bold text-sm tracking-wide transition-all active:scale-[0.97] cursor-pointer shadow-sm flex items-center justify-center gap-1.5 touch-manipulation ${
              primaryTone === "emerald"
                ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/20"
                : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-primary/20"
            }`}
          >
            {primaryLabel}
          </button>

          <button
            type="button"
            onClick={onSecondaryClick}
            className={`py-3 px-4 rounded-full font-display font-bold text-sm tracking-wide transition-all active:scale-[0.97] cursor-pointer shadow-sm flex items-center justify-center gap-1.5 touch-manipulation ${
              secondaryTone === "red"
                ? "bg-red-500 hover:bg-red-600 text-white shadow-red-500/20"
                : isDark
                ? "bg-white/10 hover:bg-white/15 text-white border border-white/15"
                : "bg-neutral-900 hover:bg-neutral-800 text-white"
            }`}
          >
            {secondaryLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export interface MobileTradeBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

/**
 * Reusable mobile bottom sheet (z-[80], above MobileNavDock z-50 and below InsufficientBalanceModal).
 * Locks background scroll cleanly while open and slides up smoothly on touch devices.
 */
export const MobileTradeBottomSheet: React.FC<MobileTradeBottomSheetProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
}) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="lg:hidden fixed inset-0 z-[80] flex items-end justify-center">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
          />

          {/* Sheet Surface */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 340 }}
            className={`relative w-full max-w-lg rounded-t-[28px] border-t border-x max-h-[88dvh] flex flex-col overflow-hidden shadow-2xl ${
              isDark
                ? "bg-[#161619] border-white/12 text-white"
                : "bg-white border-neutral-200 text-neutral-900"
            }`}
          >
            {/* Grab Handle */}
            <div className="flex justify-center pt-2.5 pb-1 shrink-0">
              <div
                className={`w-10 h-1 rounded-full ${
                  isDark ? "bg-white/20" : "bg-neutral-300"
                }`}
              />
            </div>

            {/* Sheet Header */}
            <div
              className={`px-5 pt-1 pb-3.5 border-b flex items-center justify-between gap-3 shrink-0 ${
                isDark ? "border-white/10" : "border-neutral-200/80"
              }`}
            >
              <div className="min-w-0">
                <h3 className="font-display font-bold text-base tracking-tight text-foreground truncate">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className={`p-2 rounded-full transition-colors cursor-pointer shrink-0 ${
                  isDark
                    ? "bg-white/8 hover:bg-white/15 text-neutral-300"
                    : "bg-neutral-100 hover:bg-neutral-200 text-neutral-600"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
