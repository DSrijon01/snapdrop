"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Copy, Check, TrendingUp, TrendingDown, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import {
  LEADERBOARD_UNLOCK_LEVEL,
  useDailyStreak,
} from "@/lib/streak/useDailyStreak";
import { useLanguage } from "@/context/LanguageContext";

interface MobileIdentityStreakCardProps {
  walletAddress: string;
  balance: number | null;
  copied: boolean;
  onCopyAddress: () => void;
  onOpenLeaderboard?: () => void;
  compact?: boolean;
}

/**
 * Mobile-only User Identity + Daily Login Streak & Level Progression Card.
 * Lives inside the MobileNavDock drawer right under "STREET SYNC MODULES".
 * At Level 2+, displays a slim right-edge vertical arrow bar (Option B, matching desktop)
 * with zero added vertical height.
 */
export function MobileIdentityStreakCard({
  walletAddress,
  balance,
  copied,
  onCopyAddress,
  onOpenLeaderboard,
  compact = false,
}: MobileIdentityStreakCardProps) {
  const router = useRouter();
  const { connection } = useConnection();
  const { publicKey, sendTransaction, wallet } = useWallet();
  const { formatSolFiat, t } = useLanguage();
  const {
    streak,
    levelInfo,
    levelEvent,
    progressPercent,
    daysToNextLevel,
    leaderboardUnlocked,
  } = useDailyStreak(walletAddress, {
    connection,
    publicKey,
    sendTransaction,
    walletProvider: wallet?.adapter?.name,
  });

  const handleOpenLeaderboard = () => {
    if (!leaderboardUnlocked) return;
    if (onOpenLeaderboard) {
      onOpenLeaderboard();
    } else {
      router.push("/leaderboard");
    }
  };

  return (
    <div
      role={leaderboardUnlocked ? "button" : undefined}
      tabIndex={leaderboardUnlocked ? 0 : undefined}
      onClick={leaderboardUnlocked ? handleOpenLeaderboard : undefined}
      onKeyDown={
        leaderboardUnlocked
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleOpenLeaderboard();
              }
            }
          : undefined
      }
      title={
        leaderboardUnlocked
          ? t("streak.openLeaderboard")
          : t("streak.unlockHint", { level: LEADERBOARD_UNLOCK_LEVEL })
      }
      style={{
        boxShadow: `0 0 16px ${levelInfo.glowColor}1F`,
      }}
      className={`md:hidden rounded-2xl bg-secondary/45 border border-border/90 relative overflow-hidden shrink-0 flex items-stretch ${
        leaderboardUnlocked
          ? "cursor-pointer active:scale-[0.99] transition-transform"
          : "cursor-default"
      }`}
    >
      {/* Subtle ambient glow matching user's current level */}
      <div
        style={{ backgroundColor: levelInfo.glowColor }}
        className="absolute -top-8 -right-8 w-24 h-24 rounded-full opacity-15 blur-2xl pointer-events-none"
      />

      {/* Main Card Content */}
      <div
        className={`flex-1 min-w-0 relative z-10 ${
          compact ? "p-2.5 space-y-1.5" : "p-3 space-y-2.5"
        }`}
      >
        {/* Top Row: Robot Avatar + Wallet Address + SOL Balance + Solid Level Tab + Copy */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="relative w-10 h-10 rounded-xl bg-white border border-border/80 shadow-[0_0_10px_rgba(255,255,255,0.18)] p-1 shrink-0"
            >
              <img
                src={`https://api.dicebear.com/7.x/bottts/svg?seed=${walletAddress}&backgroundColor=transparent`}
                alt="Avatar"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-mono font-bold text-foreground truncate">
                  {walletAddress.slice(0, 4)}...{walletAddress.slice(-4)}
                </span>
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              </div>
              <p className="text-[11px] font-mono text-muted-foreground truncate">
                {balance !== null ? (
                  <>
                    {balance.toFixed(2)} SOL
                    {formatSolFiat(balance, { compact: true }) ? (
                      <span className="text-foreground/75"> · {formatSolFiat(balance, { compact: true })}</span>
                    ) : null}
                  </>
                ) : (
                  t("streak.loading")
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Boxy Level Badge */}
            <span
              className={`inline-flex items-center justify-center px-2 py-1 rounded-sm text-[10px] font-mono font-black uppercase tracking-wider ${levelInfo.solidBadgeClass}`}
              title={levelInfo.title}
            >
              {t("streak.level")} {levelInfo.level}
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCopyAddress();
              }}
              className="p-1.5 rounded-xl bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
              title="Copy Address"
              aria-label="Copy Address"
            >
              {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
            </button>
          </div>
        </div>

        {/* Bottom Row: Level Progression Bar with Day Count */}
        <div className="space-y-1.5 pt-2 border-t border-border/50">
          <div className="flex items-center justify-between text-[10px] font-mono gap-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-bold text-foreground uppercase tracking-wide truncate">
                {levelInfo.title} • {t("streak.day")} {streak}
              </span>
              {levelEvent === "up" && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-400/50 text-[8px] font-black uppercase shrink-0">
                  <TrendingUp size={9} /> {t("streak.levelUp")}
                </span>
              )}
              {levelEvent === "down" && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-400/50 text-[8px] font-black uppercase shrink-0">
                  <TrendingDown size={9} /> {t("streak.levelDown")}
                </span>
              )}
            </div>

            <span className="text-muted-foreground shrink-0">
              {levelInfo.nextLevelDays
                ? t("streak.toLevelFull", { days: daysToNextLevel, level: levelInfo.level + 1 })
                : t("streak.maxLevel")}
            </span>
          </div>

          {/* Animated Glowing Progress Track */}
          <div className="h-2 w-full rounded-full bg-background/80 border border-border/60 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ type: "spring", stiffness: 220, damping: 24 }}
              style={{
                backgroundColor: levelInfo.glowColor,
                boxShadow: `0 0 10px ${levelInfo.glowColor}`,
              }}
              className="h-full rounded-full"
            />
          </div>
        </div>
      </div>

      {/* Option B: Level 2+ Slim Right-Edge Vertical Arrow Rail (0px added height, mirrors desktop) */}
      {leaderboardUnlocked && (
        <div
          aria-hidden="true"
          style={{
            backgroundColor: `${levelInfo.glowColor}16`,
            borderLeftColor: `${levelInfo.glowColor}38`,
          }}
          className="relative z-10 w-6 shrink-0 flex items-center justify-center border-l"
        >
          <ChevronRight
            size={15}
            strokeWidth={2.75}
            style={{ color: levelInfo.glowColor }}
          />
        </div>
      )}
    </div>
  );
}
