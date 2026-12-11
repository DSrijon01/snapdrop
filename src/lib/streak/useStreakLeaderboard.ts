"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  defaultDisplayName,
  detectWalletPlatform,
  diffUtcDateKeys,
  fetchLeaderboardProfiles,
  getLocalCachedProfiles,
  getUtcDateKey,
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
  levelInfo: StreakLevelInfo;
  progressPercent: number;
  daysToNextLevel: number;
  effectiveActiveStreak: number;
  isActiveToday: boolean;
  isStreakAlive: boolean;
  isCurrentUser: boolean;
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
  topThree: LeaderboardEntry[];
  currentUserEntry: LeaderboardEntry | null;
  currentUserRank: number | null;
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
 * Free-Tier-Safe Leaderboard Hook.
 * Uses bounded one-shot `getDocs(..., limit(50))` + 5-minute TTL cache (no `onSnapshot`)
 * so Spark Free Tier reads stay minimal even under concurrent user traffic.
 */
export function useStreakLeaderboard(
  currentUser?: CurrentUserStreakOverride | null,
  maxResults = LEADERBOARD_MAX_LIMIT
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

  const rankedEntries = useMemo<LeaderboardEntry[]>(() => {
    const todayKey = getUtcDateKey();
    const mergedMap = new Map<string, WalletProfileRecord>();

    for (const rec of rawRecords) {
      if (isValidSolanaAddress(rec.walletAddress)) {
        mergedMap.set(rec.walletAddress, rec);
      }
    }

    // Ensure connected user's live profile is always visible immediately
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
      const now = Date.now();

      mergedMap.set(addr, {
        walletAddress: addr,
        displayName: existing?.displayName || defaultDisplayName(addr),
        walletProvider: existing?.walletProvider || "Solana Wallet",
        platform: existing?.platform || detectWalletPlatform(),
        firstSeenAt: existing?.firstSeenAt || now,
        lastSeenAt: existing?.lastSeenAt || now,
        lastLoginDate: existing?.lastLoginDate || todayKey,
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
      const daysGap = diffUtcDateKeys(rec.lastLoginDate, todayKey);
      const isActiveToday = daysGap <= 0;
      const isStreakAlive = daysGap <= 1;
      const effectiveActiveStreak = isStreakAlive ? rec.streak : 0;
      const displayStreak =
        sortBy === "bestStreak" ? rec.bestStreak : Math.max(1, rec.streak);
      const levelInfo = getLevelForStreak(displayStreak);
      const nextMin = levelInfo.nextLevelDays;
      const progressPercent = nextMin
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
      const daysToNextLevel = nextMin ? Math.max(0, nextMin - displayStreak) : 0;

      return {
        ...rec,
        rank: 0,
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

    // Deterministic tie-breaking: Level -> Active Streak -> Total Points -> Best Streak -> Earliest OG User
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

    return enriched.map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));
  }, [rawRecords, currentUser, sortBy]);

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
    topThree: rankedEntries.slice(0, 3),
    currentUserEntry,
    currentUserRank: currentUserEntry?.rank ?? null,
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
