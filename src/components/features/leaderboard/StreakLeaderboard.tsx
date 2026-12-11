"use client";

import React, { useMemo } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { motion } from "framer-motion";
import { RefreshCw } from "lucide-react";
import { useDailyStreak } from "@/lib/streak/useDailyStreak";
import {
  LeaderboardEntry,
  useStreakLeaderboard,
} from "@/lib/streak/useStreakLeaderboard";

function shortAddr(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 4)}...${addr.slice(-4)}`;
}

export function StreakLeaderboard() {
  const { publicKey, sendTransaction, wallet } = useWallet();
  const { connection } = useConnection();
  const walletAddress = publicKey ? publicKey.toBase58() : null;

  const {
    streak,
    bestStreak,
    totalLogins,
    totalPoints,
  } = useDailyStreak(walletAddress, {
    connection,
    publicKey,
    sendTransaction,
    walletProvider: wallet?.adapter?.name,
    autoSyncOnLogin: false,
  });

  const currentUserOverride = useMemo(() => {
    if (!walletAddress) return null;
    return {
      walletAddress,
      streak,
      bestStreak,
      totalLogins,
      totalPoints,
    };
  }, [walletAddress, streak, bestStreak, totalLogins, totalPoints]);

  const {
    entries,
    totalTrackedWallets,
    isAtDisplayCap,
    loading,
    isRefreshing,
    refresh,
  } = useStreakLeaderboard(currentUserOverride);

  return (
    <div className="container mx-auto max-w-3xl px-3 sm:px-6 py-4 sm:py-6 pb-24 md:pb-10 space-y-4">
      {/* Simple Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-black font-display uppercase tracking-tight text-foreground">
            Leaderboard
          </h1>
          <p className="text-[11px] sm:text-xs font-mono text-muted-foreground">
            {isAtDisplayCap
              ? `${totalTrackedWallets}+ users`
              : `${totalTrackedWallets} ${totalTrackedWallets === 1 ? "user" : "users"}`}
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={isRefreshing}
          className="p-2 rounded-xl bg-card hover:bg-muted border border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
          title="Refresh Leaderboard"
          aria-label="Refresh Leaderboard"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Plain Ranked User List */}
      {loading && entries.length === 0 ? (
        <div className="space-y-2.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-20 rounded-2xl bg-card border border-border animate-pulse"
            />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-2xl bg-card border border-border p-8 text-center text-xs sm:text-sm font-mono text-muted-foreground">
          No users logged in yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {entries.map((entry: LeaderboardEntry) => (
            <div
              key={entry.walletAddress}
              className={`rounded-2xl bg-card border p-3 sm:p-4 transition-colors ${
                entry.isCurrentUser
                  ? "border-primary/60 bg-primary/5"
                  : "border-border"
              }`}
            >
              <div className="flex items-center gap-3">
                {/* Rank */}
                <div className="w-8 text-center shrink-0">
                  <span
                    className={`text-xs sm:text-sm font-mono font-black ${
                      entry.rank === 1
                        ? "text-amber-400"
                        : entry.rank === 2
                        ? "text-slate-400"
                        : entry.rank === 3
                        ? "text-orange-400"
                        : "text-muted-foreground"
                    }`}
                  >
                    #{entry.rank}
                  </span>
                </div>

                {/* Bot Avatar */}
                <div
                  style={{
                    borderColor: `${entry.levelInfo.glowColor}88`,
                    boxShadow: `0 0 10px ${entry.levelInfo.glowColor}35`,
                  }}
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-background border p-1 shrink-0 relative"
                >
                  <img
                    src={`https://api.dicebear.com/7.x/bottts/svg?seed=${entry.walletAddress}&backgroundColor=transparent`}
                    alt={entry.displayName}
                    className="w-full h-full object-contain"
                  />
                  {entry.isActiveToday && (
                    <span
                      title="Logged in today"
                      className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-card"
                    />
                  )}
                </div>

                {/* Wallet + Level + Progress Bar */}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs sm:text-sm font-mono font-bold text-foreground truncate">
                        {shortAddr(entry.walletAddress)}
                      </span>
                      {entry.isCurrentUser && (
                        <span className="px-1.5 py-0.5 rounded bg-primary text-primary-foreground text-[9px] font-mono font-black uppercase shrink-0">
                          YOU
                        </span>
                      )}
                    </div>

                    <span
                      className={`inline-flex items-center justify-center px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-mono font-black uppercase tracking-wider shrink-0 ${entry.levelInfo.solidBadgeClass}`}
                    >
                      Level {entry.levelInfo.level}
                    </span>
                  </div>

                  {/* Level Progression Bar */}
                  <div className="h-1.5 sm:h-2 w-full rounded-full bg-background border border-border/60 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${entry.progressPercent}%` }}
                      transition={{ type: "spring", stiffness: 220, damping: 24 }}
                      style={{
                        backgroundColor: entry.levelInfo.glowColor,
                        boxShadow: `0 0 8px ${entry.levelInfo.glowColor}`,
                      }}
                      className="h-full rounded-full"
                    />
                  </div>

                  {/* Title, Streak Day & Days to Next Level */}
                  <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[10px] font-mono text-muted-foreground uppercase">
                    <span className="truncate font-bold text-foreground/85">
                      {entry.levelInfo.title} • Day {entry.streak}
                    </span>
                    <span className="shrink-0">
                      {entry.levelInfo.nextLevelDays
                        ? `${entry.daysToNextLevel}d to L${entry.levelInfo.level + 1}`
                        : "MAX"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
