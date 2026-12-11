"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { motion } from "framer-motion";
import { Lock, RefreshCw } from "lucide-react";
import {
  LEADERBOARD_UNLOCK_LEVEL,
  useDailyStreak,
} from "@/lib/streak/useDailyStreak";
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
    levelInfo,
    progressPercent,
    daysToNextLevel,
    leaderboardUnlocked,
    activeDaysLast7d,
    habitStatus,
    simulateNextDay,
    simulateMissedDay,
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

  const [isLocalhost, setIsLocalhost] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const host = window.location.hostname;
      setIsLocalhost(host === "localhost" || host === "127.0.0.1");
    }
  }, []);

  const habitLabel =
    habitStatus === "checked_in_today"
      ? "Checked in today"
      : habitStatus === "at_risk"
      ? "Streak at risk"
      : `${activeDaysLast7d}/7d active`;

  return (
    <div className="container mx-auto max-w-3xl px-3 sm:px-6 py-4 sm:py-6 pb-24 md:pb-10 space-y-4">
      {/* Simple Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-black font-display uppercase tracking-tight text-foreground">
            Leaderboard
          </h1>
          <p className="text-[11px] sm:text-xs font-mono text-muted-foreground">
            {leaderboardUnlocked ? (
              <>
                {isAtDisplayCap
                  ? `${totalTrackedWallets}+ users`
                  : `${totalTrackedWallets} ${totalTrackedWallets === 1 ? "user" : "users"}`}
                {" • "}
                {habitLabel}
              </>
            ) : (
              `Unlocks at Level ${LEADERBOARD_UNLOCK_LEVEL}`
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Localhost-only preview stepper so developer can preview Level 1 locked vs Level 2+ unlocked */}
          {isLocalhost && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={simulateNextDay}
                className="px-2.5 py-1.5 rounded-lg bg-muted hover:bg-muted/80 border border-border text-[10px] font-mono font-bold text-foreground transition-colors cursor-pointer"
              >
                +1 Day
              </button>
              <button
                type="button"
                onClick={simulateMissedDay}
                className="px-2.5 py-1.5 rounded-lg bg-muted hover:bg-muted/80 border border-border text-[10px] font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                Reset
              </button>
            </div>
          )}

          {leaderboardUnlocked && (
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
          )}
        </div>
      </div>

      {/* Level 1 Lock Gate -> Unlocks at Level 2 */}
      {!leaderboardUnlocked ? (
        <div className="rounded-2xl bg-card border border-border p-5 sm:p-8 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black font-display uppercase text-foreground">
                Reach Level {LEADERBOARD_UNLOCK_LEVEL} to Unlock Leaderboard
              </h2>
              <p className="text-xs font-mono text-muted-foreground mt-0.5">
                Log in {daysToNextLevel} more {daysToNextLevel === 1 ? "day" : "days"} (next check-in at 00:00 UTC).
              </p>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-border/60">
            <div className="flex items-center justify-between text-[10px] sm:text-xs font-mono uppercase">
              <span className="font-bold text-foreground">
                Level {levelInfo.level} • {levelInfo.title} • Day {streak}
              </span>
              <span className="text-muted-foreground">
                {daysToNextLevel}d to L{levelInfo.level + 1}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-background border border-border/60 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ type: "spring", stiffness: 220, damping: 24 }}
                style={{
                  backgroundColor: levelInfo.glowColor,
                  boxShadow: `0 0 8px ${levelInfo.glowColor}`,
                }}
                className="h-full rounded-full"
              />
            </div>
          </div>
        </div>
      ) : loading && entries.length === 0 ? (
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
        /* Plain Ranked User List (Level 2+ Unlocked) */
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
