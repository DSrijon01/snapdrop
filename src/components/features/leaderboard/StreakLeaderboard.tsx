"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { motion } from "framer-motion";
import { ChevronDown, ChevronRight, Lock, RefreshCw } from "lucide-react";
import {
  LEADERBOARD_UNLOCK_LEVEL,
  useDailyStreak,
} from "@/lib/streak/useDailyStreak";
import {
  LeaderboardEntry,
  LeaderboardTierGroup,
  useStreakLeaderboard,
} from "@/lib/streak/useStreakLeaderboard";
import {
  getLocalTzOffsetMinutes,
  getUserLocalDateKey,
  WalletProfileRecord,
} from "@/lib/streak/streakDb";
import { useLanguage } from "@/context/LanguageContext";

const TIER_PREVIEW_LIMIT = 5;

function shortAddr(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 4)}...${addr.slice(-4)}`;
}

/**
 * Localhost-only in-memory preview cohort (NEVER written to Firestore or localStorage)
 * so developers can visually test multi-level grouping, ties, percentiles, and
 * crowded-tier "Around You" slicing locally.
 */
function buildLocalPreviewCrowd(): WalletProfileRecord[] {
  const today = getUserLocalDateKey();
  const tzOffsetMinutes = getLocalTzOffsetMinutes();
  const baseTs = Date.now() - 86_400_000 * 40;
  const specs: Array<{ addr: string; streak: number; pts: number; offset: number }> = [
    // Level 7 (2 users)
    { addr: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", streak: 34, pts: 6420, offset: 1 },
    { addr: "9CmjZcTQ8iovjbBKYgWyH6iEKFZpqAuyDpsmbQj5nRHu", streak: 31, pts: 5890, offset: 2 },
    // Level 4 (3 users, with a tie)
    { addr: "6ky3r5z4QvF7P9s2kLmN8wXcVb4nM1qR3tY5uI8oPXut", streak: 9, pts: 1450, offset: 3 },
    { addr: "4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKiM", streak: 8, pts: 1210, offset: 4 },
    { addr: "8qbHbw2BbbTHBW1sbeqakYXVKRQM8Ne7pLK7m6CVfeR", streak: 8, pts: 1210, offset: 5 },
    // Level 2 (8 users — triggers crowded-tier Top 5 + "Around You" + "Show all")
    { addr: "3mN7pQ9rS2tU4vW6xY8zA1bC3dE5fG7hJ9kL2mN4pQ6r", streak: 3, pts: 430, offset: 6 },
    { addr: "5pQ8rS1tU3vW5xY7zA9bC2dE4fG6hJ8kL1mN3pQ5rS7t", streak: 3, pts: 410, offset: 7 },
    { addr: "2bC4dE6fG8hJ1kL3mN5pQ7rS9tU2vW4xY6zA8bC1dE3f", streak: 2, pts: 290, offset: 8 },
    { addr: "9fG1hJ3kL5mN7pQ9rS2tU4vW6xY8zA1bC3dE5fG7hJ9k", streak: 2, pts: 260, offset: 9 },
    { addr: "6hJ8kL1mN3pQ5rS7tU9vW2xY4zA6bC8dE1fG3hJ5kL7m", streak: 2, pts: 240, offset: 10 },
    { addr: "A2bC4dE6fG8hJ1kL3mN5pQ7rS9tU2vW4xY6zA8bC1dE3", streak: 2, pts: 220, offset: 11 },
    { addr: "B4dE6fG8hJ1kL3mN5pQ7rS9tU2vW4xY6zA8bC1dE3fG5", streak: 2, pts: 220, offset: 12 },
    { addr: "C6fG8hJ1kL3mN5pQ7rS9tU2vW4xY6zA8bC1dE3fG5hJ7", streak: 2, pts: 210, offset: 13 },
    // Level 1 (6 users — triggers crowded tier)
    { addr: "D8hJ1kL3mN5pQ7rS9tU2vW4xY6zA8bC1dE3fG5hJ7kL9", streak: 1, pts: 100, offset: 14 },
    { addr: "E1kL3mN5pQ7rS9tU2vW4xY6zA8bC1dE3fG5hJ7kL9mN2", streak: 1, pts: 100, offset: 15 },
    { addr: "F3mN5pQ7rS9tU2vW4xY6zA8bC1dE3fG5hJ7kL9mN2pQ4", streak: 1, pts: 100, offset: 16 },
    { addr: "G5pQ7rS9tU2vW4xY6zA8bC1dE3fG5hJ7kL9mN2pQ4rS6", streak: 1, pts: 100, offset: 17 },
    { addr: "H7rS9tU2vW4xY6zA8bC1dE3fG5hJ7kL9mN2pQ4rS6tU8", streak: 1, pts: 100, offset: 18 },
    { addr: "J9tU2vW4xY6zA8bC1dE3fG5hJ7kL9mN2pQ4rS6tU8vW1", streak: 1, pts: 100, offset: 19 },
  ];

  return specs.map((s) => ({
    walletAddress: s.addr,
    displayName: `User_${s.addr.slice(0, 4).toUpperCase()}`,
    walletProvider: "Phantom",
    platform: "web-desktop",
    firstSeenAt: baseTs + s.offset * 60_000,
    lastSeenAt: Date.now(),
    lastLoginDate: today,
    tzOffsetMinutes,
    streak: s.streak,
    bestStreak: s.streak,
    totalActiveDays: s.streak,
    level: 1,
    loginPoints: s.pts,
    spendingPoints: 0,
    bonusPoints: 0,
    totalPoints: s.pts,
    ownerUid: "local_preview",
  }));
}

function LeaderboardRow({
  entry,
  compactBorder = false,
}: {
  entry: LeaderboardEntry;
  compactBorder?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <div
      className={`p-3 sm:p-4 transition-colors ${
        compactBorder
          ? entry.isCurrentUser
            ? "bg-primary/5"
            : "hover:bg-muted/20"
          : `rounded-2xl bg-card border ${
              entry.isCurrentUser ? "border-primary/60 bg-primary/5" : "border-border"
            }`
      }`}
    >
      <div className="flex items-center gap-3">
        {/* Rank (shows T-# for exact score ties) */}
        <div className="w-9 text-center shrink-0">
          <span
            title={entry.isTied ? `Tied for Rank #${entry.rank}` : `Rank #${entry.rank}`}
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
            {entry.isTied ? `T-#${entry.rank}` : `#${entry.rank}`}
          </span>
        </div>

        {/* Bot Avatar (static clean white hue) */}
        <div
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white border border-border/80 shadow-[0_0_10px_rgba(255,255,255,0.18)] p-1 shrink-0 relative"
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
                  {t("leaderboard.you")}
                </span>
              )}
            </div>

            <span
              className={`inline-flex items-center justify-center px-2 py-0.5 rounded-sm text-[9px] sm:text-[10px] font-mono font-black uppercase tracking-wider shrink-0 ${entry.levelInfo.solidBadgeClass}`}
            >
              {t("streak.level")} {entry.levelInfo.level}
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

          {/* Title, Streak Day, Points & Days to Next Level */}
          <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[10px] font-mono text-muted-foreground uppercase">
            <span className="truncate font-bold text-foreground/85">
              {entry.levelInfo.title} •{" "}
              {entry.isStreakAlive ? `${t("streak.day")} ${entry.streak}` : "Reset (Inactive)"} •{" "}
              {entry.totalPoints.toLocaleString()} {t("leaderboard.pts")}
            </span>
            <span className="shrink-0">
              {!entry.isStreakAlive
                ? "Missed day"
                : entry.levelInfo.nextLevelDays
                ? t("streak.toLevel", { days: entry.daysToNextLevel, level: entry.levelInfo.level + 1 })
                : t("streak.max")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StreakLeaderboard() {
  const { publicKey, sendTransaction, wallet } = useWallet();
  const { connection } = useConnection();
  const { t } = useLanguage();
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

  const [isLocalhost, setIsLocalhost] = useState(false);
  const [showLocalCrowd, setShowLocalCrowd] = useState(false);
  const [viewMode, setViewMode] = useState<"grouped" | "all">("grouped");
  const [collapsedLevels, setCollapsedLevels] = useState<Record<number, boolean>>({});
  const [expandedCrowdedLevels, setExpandedCrowdedLevels] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (typeof window !== "undefined") {
      const host = window.location.hostname;
      setIsLocalhost(host === "localhost" || host === "127.0.0.1");
    }
  }, []);

  const previewRecords = useMemo(
    () => (isLocalhost && showLocalCrowd ? buildLocalPreviewCrowd() : undefined),
    [isLocalhost, showLocalCrowd]
  );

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
    tierGroups,
    currentUserTopPercent,
    totalTrackedWallets,
    isAtDisplayCap,
    loading,
    isRefreshing,
    refresh,
  } = useStreakLeaderboard(currentUserOverride, undefined, previewRecords);

  const toggleCollapseLevel = (lvl: number) => {
    setCollapsedLevels((prev) => ({ ...prev, [lvl]: !prev[lvl] }));
  };

  const toggleExpandCrowded = (lvl: number) => {
    setExpandedCrowdedLevels((prev) => ({ ...prev, [lvl]: !prev[lvl] }));
  };

  const habitLabel =
    habitStatus === "checked_in_today"
      ? t("leaderboard.checkedInToday")
      : habitStatus === "at_risk"
      ? "Streak at risk"
      : `${activeDaysLast7d}/7d active`;

  return (
    <div className="container mx-auto max-w-3xl px-3 sm:px-6 py-4 sm:py-6 pb-24 md:pb-10 space-y-4">
      {/* Simple Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border pb-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-black font-display uppercase tracking-tight text-foreground">
            {t("leaderboard.title")}
          </h1>
          <p className="text-[11px] sm:text-xs font-mono text-muted-foreground">
            {leaderboardUnlocked ? (
              <>
                {isAtDisplayCap
                  ? t("leaderboard.users", { count: `${totalTrackedWallets}+` })
                  : totalTrackedWallets === 1
                  ? t("leaderboard.user", { count: totalTrackedWallets })
                  : t("leaderboard.users", { count: totalTrackedWallets })}
                {currentUserTopPercent !== null && totalTrackedWallets >= 3
                  ? ` • ${t("leaderboard.topPercent", { pct: currentUserTopPercent })}`
                  : ""}
                {" • "}
                {habitLabel}
              </>
            ) : (
              t("streak.unlockHint", { level: LEADERBOARD_UNLOCK_LEVEL })
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Localhost-only preview controls (never rendered in production) */}
          {isLocalhost && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={simulateNextDay}
                className="px-2 py-1.5 rounded-lg bg-muted hover:bg-muted/80 border border-border text-[10px] font-mono font-bold text-foreground transition-colors cursor-pointer"
              >
                +1d
              </button>
              <button
                type="button"
                onClick={simulateMissedDay}
                className="px-2 py-1.5 rounded-lg bg-muted hover:bg-muted/80 border border-border text-[10px] font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setShowLocalCrowd((prev) => !prev)}
                className={`px-2 py-1.5 rounded-lg border text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                  showLocalCrowd
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted text-muted-foreground border-border hover:text-foreground"
                }`}
                title="Preview 20 sample users across tiers locally (in-memory only)"
              >
                Crowd
              </button>
            </div>
          )}

          {leaderboardUnlocked && (
            <>
              <div className="inline-flex bg-muted p-0.5 rounded-xl border border-border">
                <button
                  type="button"
                  onClick={() => setViewMode("grouped")}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase transition-colors cursor-pointer ${
                    viewMode === "grouped"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t("leaderboard.byLevel")}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("all")}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase transition-colors cursor-pointer ${
                    viewMode === "all"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t("leaderboard.all")}
                </button>
              </div>

              <button
                type="button"
                onClick={refresh}
                disabled={isRefreshing}
                className="p-2 rounded-xl bg-card hover:bg-muted border border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
                title={t("leaderboard.refresh")}
                aria-label={t("leaderboard.refresh")}
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
              </button>
            </>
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
                {t("leaderboard.lockedTitle")}
              </h2>
              <p className="text-xs font-mono text-muted-foreground mt-0.5">
                {t("leaderboard.lockedDesc")}
              </p>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-border/60">
            <div className="flex items-center justify-between text-[10px] sm:text-xs font-mono uppercase">
              <span className="font-bold text-foreground">
                {t("streak.level")} {levelInfo.level} • {levelInfo.title} • {t("streak.day")} {streak}
              </span>
              <span className="text-muted-foreground">
                {t("streak.toLevel", { days: daysToNextLevel, level: levelInfo.level + 1 })}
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
      ) : viewMode === "all" ? (
        /* Flat Plain Ranked List */
        <div className="space-y-2.5">
          {entries.map((entry: LeaderboardEntry) => (
            <LeaderboardRow key={entry.walletAddress} entry={entry} />
          ))}
        </div>
      ) : (
        /* Phase 3: Level-Grouped Plain List (handles 2–100+ concurrent users per level) */
        <div className="space-y-3.5">
          {tierGroups.map((group: LeaderboardTierGroup) => {
            const isCollapsed = Boolean(collapsedLevels[group.level]);
            const isExpandedFull = Boolean(expandedCrowdedLevels[group.level]);
            const isCrowded = group.count > TIER_PREVIEW_LIMIT;

            const topSlice =
              isCrowded && !isExpandedFull
                ? group.entries.slice(0, TIER_PREVIEW_LIMIT)
                : group.entries;

            // If user is deeper inside a crowded tier (> Top 5), surface an "Around You" slice
            const showAroundYou =
              isCrowded &&
              !isExpandedFull &&
              group.containsCurrentUser &&
              group.currentUserIndexInTier >= TIER_PREVIEW_LIMIT;

            const aroundStart = showAroundYou
              ? Math.max(TIER_PREVIEW_LIMIT, group.currentUserIndexInTier - 1)
              : 0;
            const aroundEnd = showAroundYou
              ? Math.min(group.count, group.currentUserIndexInTier + 2)
              : 0;
            const aroundSlice = showAroundYou
              ? group.entries.slice(aroundStart, aroundEnd)
              : [];

            return (
              <section
                key={group.level}
                className="rounded-2xl bg-card border border-border overflow-hidden"
              >
                {/* Level Tier Header */}
                <button
                  type="button"
                  onClick={() => toggleCollapseLevel(group.level)}
                  className="w-full px-3.5 sm:px-4 py-2.5 bg-muted/35 hover:bg-muted/55 border-b border-border/70 flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      style={{
                        backgroundColor: group.levelInfo.glowColor,
                        boxShadow: `0 0 8px ${group.levelInfo.glowColor}`,
                      }}
                      className="w-2 h-2 rounded-full shrink-0"
                    />
                    <span
                      className={`px-2 py-0.5 rounded-sm text-[9px] sm:text-[10px] font-mono font-black uppercase shrink-0 ${group.levelInfo.solidBadgeClass}`}
                    >
                      {t("streak.level")} {group.level}
                    </span>
                    <span className="text-xs sm:text-sm font-black font-display uppercase tracking-tight text-foreground truncate">
                      {group.levelInfo.title}
                    </span>
                    {group.containsCurrentUser && (
                      <span className="px-1.5 py-0.5 rounded bg-primary/15 text-primary border border-primary/30 text-[9px] font-mono font-black uppercase shrink-0">
                        {t("leaderboard.yourTier")}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 text-[10px] sm:text-xs font-mono text-muted-foreground">
                    <span className="font-bold text-foreground/85">
                      {group.count === 1
                        ? t("leaderboard.user", { count: group.count })
                        : t("leaderboard.users", { count: group.count })}
                    </span>
                    {totalTrackedWallets >= 3 && (
                      <span className="hidden sm:inline">• {t("leaderboard.topPercent", { pct: group.topPercent })}</span>
                    )}
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                </button>

                {/* Tier Entries */}
                {!isCollapsed && (
                  <div className="divide-y divide-border/60">
                    {topSlice.map((entry) => (
                      <LeaderboardRow
                        key={entry.walletAddress}
                        entry={entry}
                        compactBorder
                      />
                    ))}

                    {showAroundYou && aroundSlice.length > 0 && (
                      <>
                        <div className="px-4 py-1.5 bg-muted/25 text-[10px] font-mono uppercase tracking-wider text-muted-foreground text-center">
                          ••• Around You in Level {group.level} •••
                        </div>
                        {aroundSlice.map((entry) => (
                          <LeaderboardRow
                            key={entry.walletAddress}
                            entry={entry}
                            compactBorder
                          />
                        ))}
                      </>
                    )}

                    {isCrowded && (
                      <button
                        type="button"
                        onClick={() => toggleExpandCrowded(group.level)}
                        className="w-full py-2.5 text-[11px] font-mono font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors cursor-pointer"
                      >
                        {isExpandedFull
                          ? t("leaderboard.showLess")
                          : t("leaderboard.showAll", { count: group.count })}
                      </button>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
