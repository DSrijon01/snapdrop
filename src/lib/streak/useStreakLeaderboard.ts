"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  defaultDisplayName,
  detectWalletPlatform,
  diffUtcDateKeys,
  fetchLeaderboardProfiles,
  getDateKeyForOffset,
  getLocalCachedProfiles,
  getLocalTzOffsetMinutes,
  getUserLocalDateKey,
  isValidSolanaAddress,
  LEADERBOARD_MAX_LIMIT,
  WalletProfileRecord,
} from "./streakDb";
import {
  getLevelForStreak,
  STREAK_SYNC_EVENT,
  StreakLevelInfo,
} from "./useDailyStreak";

export type LeaderboardSortMode = "streak" | "bestStreak" | "totalLogins";

export interface LeaderboardEntry extends WalletProfileRecord {
  rank: number;
  isTied: boolean;
  rankInTier: number;
  levelInfo: StreakLevelInfo;
  progressPercent: number;
  daysToNextLevel: number;
  effectiveActiveStreak: number;
  isActiveToday: boolean;
  isStreakAlive: boolean;
  isCurrentUser: boolean;
}

export interface LeaderboardTierGroup {
  level: number;
  levelInfo: StreakLevelInfo;
  entries: LeaderboardEntry[];
  count: number;
  /** Cumulative top percentile for this tier (e.g. Top 12%), CS2-style */
  topPercent: number;
  containsCurrentUser: boolean;
  currentUserIndexInTier: number;
}

export interface CurrentUserStreakOverride {
  walletAddress: string;
  streak: number;
  bestStreak: number;
  totalLogins: number;
  totalPoints?: number;
}

export interface StreakLeaderboardState {
  entries: LeaderboardEntry[];
  tierGroups: LeaderboardTierGroup[];
  topThree: LeaderboardEntry[];
  currentUserEntry: LeaderboardEntry | null;
  currentUserRank: number | null;
  currentUserTopPercent: number | null;
  totalTrackedWallets: number;
  isAtDisplayCap: boolean;
  activeTodayCount: number;
  loading: boolean;
  isRefreshing: boolean;
  source: "firestore" | "local";
  lastSyncedAt: number | null;
  sortBy: LeaderboardSortMode;
  setSortBy: (mode: LeaderboardSortMode) => void;
  refresh: () => Promise<void>;
}

/**
 * Free-Tier-Safe Leaderboard Hook (Phase 3: Level Grouping + Percentiles + Tie-Breaking).
 * Uses bounded one-shot `getDocs(..., limit(50))` + 5-minute TTL cache (no `onSnapshot`)
 * so Spark Free Tier reads stay minimal even under concurrent user traffic.
 */
export function useStreakLeaderboard(
  currentUser?: CurrentUserStreakOverride | null,
  maxResults = LEADERBOARD_MAX_LIMIT,
  extraPreviewRecords?: WalletProfileRecord[]
): StreakLeaderboardState {
  const [rawRecords, setRawRecords] = useState<WalletProfileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [source, setSource] = useState<"firestore" | "local">("firestore");
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<LeaderboardSortMode>("streak");

  const loadProfiles = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) {
        setIsRefreshing(true);
      }
      try {
        const res = await fetchLeaderboardProfiles({ forceRefresh, maxResults });
        setRawRecords(res.records);
        setSource(res.fromFirestore ? "firestore" : "local");
        setLastSyncedAt(res.fetchedAt);
      } finally {
        setIsRefreshing(false);
        setLoading(false);
      }
    },
    [maxResults]
  );

  // Initial one-shot cached fetch (0 extra reads if fetched within last 5 minutes)
  useEffect(() => {
    const cached = getLocalCachedProfiles();
    if (cached.length > 0) {
      setRawRecords(cached);
    }
    loadProfiles(false);
  }, [loadProfiles]);

  // Re-read cached list cleanly when a wallet profile finishes syncing
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleSync = () => {
      loadProfiles(false);
    };
    window.addEventListener(STREAK_SYNC_EVENT, handleSync);
    return () => window.removeEventListener(STREAK_SYNC_EVENT, handleSync);
  }, [loadProfiles]);

  const refresh = useCallback(async () => {
    await loadProfiles(true);
  }, [loadProfiles]);

  const { rankedEntries, tierGroups, currentUserTopPercent } = useMemo(() => {
    const nowDate = new Date();
    const viewerTzOffset = getLocalTzOffsetMinutes(nowDate);
    const viewerTodayKey = getUserLocalDateKey(nowDate);
    const mergedMap = new Map<string, WalletProfileRecord>();

    for (const rec of rawRecords) {
      if (isValidSolanaAddress(rec.walletAddress)) {
        mergedMap.set(rec.walletAddress, rec);
      }
    }

    // Optional localhost-only in-memory preview records (never persisted)
    if (extraPreviewRecords && extraPreviewRecords.length > 0) {
      for (const rec of extraPreviewRecords) {
        if (isValidSolanaAddress(rec.walletAddress) && !mergedMap.has(rec.walletAddress)) {
          mergedMap.set(rec.walletAddress, rec);
        }
      }
    }

    // Ensure connected user's live profile is always reflected immediately
    if (isValidSolanaAddress(currentUser?.walletAddress)) {
      const addr = currentUser.walletAddress;
      const existing = mergedMap.get(addr);
      const streak = Math.max(1, currentUser.streak);
      const bestStreak = Math.max(currentUser.bestStreak, existing?.bestStreak ?? 0, streak);
      const totalActiveDays = Math.max(
        currentUser.totalLogins,
        existing?.totalActiveDays ?? 0,
        bestStreak
      );
      const levelInfo = getLevelForStreak(streak);
      const loginPoints = Math.max(
        existing?.loginPoints ?? 100,
        currentUser.totalPoints ?? 100
      );
      const spendingPoints = existing?.spendingPoints ?? 0;
      const bonusPoints = existing?.bonusPoints ?? 0;
      const now = nowDate.getTime();
      const userTzOffset = existing?.tzOffsetMinutes ?? viewerTzOffset;
      const userTodayKey = getDateKeyForOffset(nowDate, userTzOffset);

      mergedMap.set(addr, {
        walletAddress: addr,
        displayName: existing?.displayName || defaultDisplayName(addr),
        walletProvider: existing?.walletProvider || "Solana Wallet",
        platform: existing?.platform || detectWalletPlatform(),
        firstSeenAt: existing?.firstSeenAt || now,
        lastSeenAt: existing?.lastSeenAt || now,
        lastLoginDate: existing?.lastLoginDate || userTodayKey || viewerTodayKey,
        tzOffsetMinutes: userTzOffset,
        streak,
        bestStreak,
        totalActiveDays,
        level: levelInfo.level,
        loginPoints,
        spendingPoints,
        bonusPoints,
        totalPoints: loginPoints + spendingPoints + bonusPoints,
        ownerUid: existing?.ownerUid || "",
      });
    }

    const enriched = Array.from(mergedMap.values()).map((rec) => {
      // Evaluate each wallet's daily streak liveness in THAT wallet's own timezone
      // (legacy records without tzOffsetMinutes default to UTC offset 0).
      const walletTodayKey = getDateKeyForOffset(nowDate, rec.tzOffsetMinutes ?? 0);
      const daysGap = diffUtcDateKeys(rec.lastLoginDate, walletTodayKey);
      const isActiveToday = daysGap <= 0;
      const isStreakAlive = daysGap <= 1;
      const effectiveActiveStreak = isStreakAlive ? rec.streak : 0;
      // Strict daily login decay on leaderboard:
      // Anyone who missed > 1 local day drops back to Level 1 immediately (no stale high-level parking)
      const displayStreak =
        sortBy === "bestStreak"
          ? rec.bestStreak
          : isStreakAlive
          ? Math.max(1, rec.streak)
          : 1;
      const levelInfo = getLevelForStreak(displayStreak);
      const nextMin = levelInfo.nextLevelDays;
      const progressPercent = !isStreakAlive && sortBy !== "bestStreak"
        ? 0
        : nextMin
        ? Math.min(
            100,
            Math.max(
              8,
              Math.round(
                ((displayStreak - levelInfo.minDays + 1) /
                  (nextMin - levelInfo.minDays + 1)) *
                  100
              )
            )
          )
        : 100;
      const daysToNextLevel = nextMin
        ? Math.max(0, nextMin - (isStreakAlive ? displayStreak : 0))
        : 0;

      return {
        ...rec,
        streak: isStreakAlive || sortBy === "bestStreak" ? rec.streak : 0,
        rank: 0,
        isTied: false,
        rankInTier: 0,
        levelInfo,
        progressPercent,
        daysToNextLevel,
        effectiveActiveStreak,
        isActiveToday,
        isStreakAlive,
        isCurrentUser: Boolean(
          currentUser?.walletAddress && rec.walletAddress === currentUser.walletAddress
        ),
      };
    });

    // Deterministic order: Level -> Active Streak -> Total Points -> Best Streak -> Earliest OG User
    enriched.sort((a, b) => {
      if (sortBy === "bestStreak") {
        if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        return a.firstSeenAt - b.firstSeenAt;
      }
      if (sortBy === "totalLogins") {
        if (b.totalActiveDays !== a.totalActiveDays) {
          return b.totalActiveDays - a.totalActiveDays;
        }
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        return a.firstSeenAt - b.firstSeenAt;
      }
      if (b.levelInfo.level !== a.levelInfo.level) {
        return b.levelInfo.level - a.levelInfo.level;
      }
      if (b.effectiveActiveStreak !== a.effectiveActiveStreak) {
        return b.effectiveActiveStreak - a.effectiveActiveStreak;
      }
      if (b.totalPoints !== a.totalPoints) {
        return b.totalPoints - a.totalPoints;
      }
      if (b.bestStreak !== a.bestStreak) {
        return b.bestStreak - a.bestStreak;
      }
      return a.firstSeenAt - b.firstSeenAt;
    });

    // Standard competition ranking (1, 2, 2, 4) for exact score ties while keeping stable OG order
    const tieKey = (e: LeaderboardEntry) =>
      `${e.levelInfo.level}:${e.effectiveActiveStreak}:${e.totalPoints}:${e.bestStreak}`;

    const tieCounts = new Map<string, number>();
    for (const e of enriched) {
      const k = tieKey(e);
      tieCounts.set(k, (tieCounts.get(k) || 0) + 1);
    }

    let prevKey = "";
    let prevRank = 1;
    const finalEntries: LeaderboardEntry[] = enriched.map((entry, idx) => {
      const k = tieKey(entry);
      const rank = idx === 0 ? 1 : k === prevKey ? prevRank : idx + 1;
      prevKey = k;
      prevRank = rank;
      return {
        ...entry,
        rank,
        isTied: (tieCounts.get(k) || 0) > 1,
      };
    });

    // Group entries into Level tiers (Level 10 down to Level 1) with cumulative Top %
    const groupsByLevel = new Map<number, LeaderboardEntry[]>();
    for (const entry of finalEntries) {
      const lvl = entry.levelInfo.level;
      const list = groupsByLevel.get(lvl) || [];
      list.push(entry);
      groupsByLevel.set(lvl, list);
    }

    const total = finalEntries.length || 1;
    const sortedLevels = Array.from(groupsByLevel.keys()).sort((a, b) => b - a);
    let cumulativeCount = 0;

    const groups: LeaderboardTierGroup[] = sortedLevels.map((lvl) => {
      const tierEntries = (groupsByLevel.get(lvl) || []).map((entry, idx) => ({
        ...entry,
        rankInTier: idx + 1,
      }));
      cumulativeCount += tierEntries.length;
      const topPercent = Math.min(100, Math.max(1, Math.ceil((cumulativeCount / total) * 100)));
      const currentUserIndexInTier = tierEntries.findIndex((e) => e.isCurrentUser);

      return {
        level: lvl,
        levelInfo: tierEntries[0].levelInfo,
        entries: tierEntries,
        count: tierEntries.length,
        topPercent,
        containsCurrentUser: currentUserIndexInTier !== -1,
        currentUserIndexInTier,
      };
    });

    const userEntry = finalEntries.find((e) => e.isCurrentUser);
    const userTopPercent = userEntry
      ? Math.min(100, Math.max(1, Math.ceil((userEntry.rank / total) * 100)))
      : null;

    return {
      rankedEntries: finalEntries,
      tierGroups: groups,
      currentUserTopPercent: userTopPercent,
    };
  }, [rawRecords, extraPreviewRecords, currentUser, sortBy]);

  const currentUserEntry = useMemo(
    () => rankedEntries.find((e) => e.isCurrentUser) || null,
    [rankedEntries]
  );

  const activeTodayCount = useMemo(
    () => rankedEntries.filter((e) => e.isActiveToday).length,
    [rankedEntries]
  );

  return {
    entries: rankedEntries,
    tierGroups,
    topThree: rankedEntries.slice(0, 3),
    currentUserEntry,
    currentUserRank: currentUserEntry?.rank ?? null,
    currentUserTopPercent,
    totalTrackedWallets: rankedEntries.length,
    isAtDisplayCap: rankedEntries.length >= LEADERBOARD_MAX_LIMIT,
    activeTodayCount,
    loading,
    isRefreshing,
    source,
    lastSyncedAt,
    sortBy,
    setSortBy,
    refresh,
  };
}
