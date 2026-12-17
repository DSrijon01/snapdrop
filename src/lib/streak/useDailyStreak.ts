"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Connection, PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js";
import { MEMO_PROGRAM_ID } from "@/lib/subscriptions/onChainSubscriptions";
import {
  diffUtcDateKeys,
  getDateKeyForOffset,
  getLocalCachedProfile,
  getLocalTzOffsetMinutes,
  getUserLocalDateKey,
  isValidSolanaAddress,
  syncWalletProfileOnLogin,
} from "./streakDb";
import {
  isSessionInactiveExpired,
  isUserActivelyPresent,
} from "./sessionActivity";

export const LEADERBOARD_UNLOCK_LEVEL = 2;

export interface StreakLevelInfo {
  level: number;
  title: string;
  minDays: number;
  nextLevelDays: number | null;
  glowColor: string;
  badgeClass: string;
  solidBadgeClass: string;
  perk: string;
}

export const STREAK_LEVELS: StreakLevelInfo[] = [
  {
    level: 1,
    title: "Rookie SS",
    minDays: 1,
    nextLevelDays: 2,
    glowColor: "#DA291C",
    badgeClass:
      "bg-[#DA291C]/15 text-[#DA291C] border-[#DA291C]/45 shadow-[0_0_12px_rgba(218,41,28,0.35)]",
    solidBadgeClass:
      "bg-[#DA291C] text-white shadow-[0_0_12px_rgba(218,41,28,0.45)]",
    perk: "Wallet profile registered & streak tracking started",
  },
  {
    level: 2,
    title: "Street Scout",
    minDays: 2,
    nextLevelDays: 4,
    glowColor: "#22d3ee",
    badgeClass:
      "bg-cyan-500/15 text-cyan-400 border-cyan-400/45 shadow-[0_0_13px_rgba(34,211,238,0.38)]",
    solidBadgeClass:
      "bg-cyan-500 text-slate-950 shadow-[0_0_13px_rgba(34,211,238,0.48)]",
    perk: "Active daily explorer on Street Sync",
  },
  {
    level: 3,
    title: "SS Runner",
    minDays: 4,
    nextLevelDays: 7,
    glowColor: "#facc15",
    badgeClass:
      "bg-yellow-400/15 text-yellow-400 border-yellow-400/50 shadow-[0_0_14px_rgba(250,204,21,0.4)]",
    solidBadgeClass:
      "bg-yellow-400 text-slate-950 shadow-[0_0_14px_rgba(250,204,21,0.5)]",
    perk: "Golden Runner aura & verified streak badge",
  },
  {
    level: 4,
    title: "SS Grinder",
    minDays: 7,
    nextLevelDays: 14,
    glowColor: "#10b981",
    badgeClass:
      "bg-emerald-500/15 text-emerald-400 border-emerald-400/50 shadow-[0_0_14px_rgba(16,185,129,0.4)]",
    solidBadgeClass:
      "bg-emerald-500 text-white shadow-[0_0_14px_rgba(16,185,129,0.5)]",
    perk: "7-day habit milestone & Emerald Grinder rank",
  },
  {
    level: 5,
    title: "Sync Striker",
    minDays: 14,
    nextLevelDays: 21,
    glowColor: "#84cc16",
    badgeClass:
      "bg-lime-500/15 text-lime-400 border-lime-400/50 shadow-[0_0_15px_rgba(132,204,22,0.4)]",
    solidBadgeClass:
      "bg-lime-500 text-slate-950 shadow-[0_0_15px_rgba(132,204,22,0.5)]",
    perk: "2-week consistency tier on the leaderboard",
  },
  {
    level: 6,
    title: "Block Tactician",
    minDays: 21,
    nextLevelDays: 30,
    glowColor: "#f97316",
    badgeClass:
      "bg-orange-500/15 text-orange-400 border-orange-400/50 shadow-[0_0_15px_rgba(249,115,22,0.42)]",
    solidBadgeClass:
      "bg-orange-500 text-white shadow-[0_0_15px_rgba(249,115,22,0.52)]",
    perk: "21-day habit mastery & Tactician profile glow",
  },
  {
    level: 7,
    title: "SS Whale",
    minDays: 30,
    nextLevelDays: 60,
    glowColor: "#a855f7",
    badgeClass:
      "bg-purple-500/15 text-purple-400 border-purple-400/50 shadow-[0_0_16px_rgba(168,85,247,0.45)]",
    solidBadgeClass:
      "bg-purple-500 text-white shadow-[0_0_16px_rgba(168,85,247,0.55)]",
    perk: "30-day Veteran Whale status & Violet crest",
  },
  {
    level: 8,
    title: "Chain Architect",
    minDays: 60,
    nextLevelDays: 100,
    glowColor: "#ec4899",
    badgeClass:
      "bg-pink-500/15 text-pink-400 border-pink-400/55 shadow-[0_0_17px_rgba(236,72,153,0.48)]",
    solidBadgeClass:
      "bg-pink-500 text-white shadow-[0_0_17px_rgba(236,72,153,0.55)]",
    perk: "60-day elite builder & Architect insignia",
  },
  {
    level: 9,
    title: "Solana Titan",
    minDays: 100,
    nextLevelDays: 180,
    glowColor: "#fbbf24",
    badgeClass:
      "bg-amber-400/20 text-amber-300 border-amber-400/60 shadow-[0_0_18px_rgba(251,191,36,0.5)]",
    solidBadgeClass:
      "bg-amber-400 text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.6)]",
    perk: "100-day Hall of Fame Titan crown",
  },
  {
    level: 10,
    title: "Apex SS",
    minDays: 180,
    nextLevelDays: null,
    glowColor: "#f59e0b",
    badgeClass:
      "bg-gradient-to-r from-[#DA291C]/25 to-amber-500/25 text-amber-400 border-amber-400/70 shadow-[0_0_20px_rgba(245,158,11,0.55)]",
    solidBadgeClass:
      "bg-gradient-to-r from-[#DA291C] via-orange-500 to-amber-400 text-white shadow-[0_0_20px_rgba(245,158,11,0.6)]",
    perk: "Max Level 10 — Supreme Street Sync Legend",
  },
];

export function getLevelForStreak(streak: number): StreakLevelInfo {
  let current = STREAK_LEVELS[0];
  for (const tier of STREAK_LEVELS) {
    if (streak >= tier.minDays) {
      current = tier;
    }
  }
  return current;
}

export function getLocalDateKey(date: Date = new Date()): string {
  return getUserLocalDateKey(date);
}

export function diffCalendarDays(fromKey: string, toKey: string): number {
  return diffUtcDateKeys(fromKey, toKey);
}

export type LevelEvent = "up" | "down" | "none";
export type HabitStatus = "checked_in_today" | "at_risk" | "new_user";

const SESSION_GAP_MS = 30 * 60 * 1000; // Count a new intraday session after 30m gap (local only, 0 DB writes)
const SYNC_ERROR_BACKOFF_MS = 30 * 1000; // Minimum 30s backoff before retrying a failed Firestore sync

interface StoredStreak {
  streak: number;
  bestStreak: number;
  totalActiveDays: number;
  loginPoints: number;
  spendingPoints: number;
  bonusPoints: number;
  lastLoginDate: string;
  lastLevel: number;
  levelEvent: LevelEvent;
  activeDates7d?: string[];
  sessionsToday?: number;
  lastSessionPingAt?: number;
  onChainDate?: string | null;
  onChainTx?: string | null;
  firstSeenAt?: number;
}

export interface OnChainStreakOptions {
  connection?: Connection;
  publicKey?: PublicKey | null;
  sendTransaction?: (tx: Transaction, connection: Connection) => Promise<string>;
  walletProvider?: string | null;
  autoSyncOnLogin?: boolean;
}

export interface DailyStreakState {
  streak: number;
  bestStreak: number;
  totalLogins: number;
  totalPoints: number;
  activeDaysLast7d: number;
  consistencyPercent: number;
  sessionsToday: number;
  habitStatus: HabitStatus;
  levelInfo: StreakLevelInfo;
  levelEvent: LevelEvent;
  progressPercent: number;
  daysToNextLevel: number;
  leaderboardUnlocked: boolean;
  onChainSyncedToday: boolean;
  onChainTx: string | null;
  isSyncingOnChain: boolean;
  dbSynced: boolean;
  simulateNextDay: () => void;
  simulateMissedDay: () => void;
  recordStreakOnChain: () => Promise<boolean>;
}

function pruneRolling7dDates(dates: string[] | undefined, todayKey: string): string[] {
  const unique = new Set<string>();
  for (const d of dates || []) {
    if (typeof d === "string" && d.length === 10) {
      const gap = diffUtcDateKeys(d, todayKey);
      if (gap >= 0 && gap < 7) {
        unique.add(d);
      }
    }
  }
  unique.add(todayKey);
  return Array.from(unique).sort();
}

export const STREAK_SYNC_EVENT = "streetsync_streak_updated";

export function broadcastStreakUpdate(walletAddress: string) {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(STREAK_SYNC_EVENT, { detail: { walletAddress } }));
  } catch {}
}

export function useDailyStreak(
  walletAddress?: string | null,
  chainOptions?: OnChainStreakOptions
): DailyStreakState {
  const storageKey = `streetsync_daily_streak_${walletAddress || "guest"}`;
  const [todayKey, setTodayKey] = useState<string>(() => getUserLocalDateKey());
  const [syncAttemptTick, setSyncAttemptTick] = useState<number>(0);
  const chainCheckedRef = useRef<string | null>(null);
  const dbCheckedRef = useRef<string | null>(null);
  const lastErrorRetryAtRef = useRef<number>(0);

  const [state, setState] = useState<StoredStreak>({
    streak: 1,
    bestStreak: 1,
    totalActiveDays: 1,
    loginPoints: 100,
    spendingPoints: 0,
    bonusPoints: 0,
    lastLoginDate: todayKey,
    lastLevel: 1,
    levelEvent: "none",
    activeDates7d: [todayKey],
    sessionsToday: 1,
    lastSessionPingAt: Date.now(),
    onChainDate: null,
    onChainTx: null,
    firstSeenAt: Date.now(),
  });
  const [isSyncingOnChain, setIsSyncingOnChain] = useState(false);
  const [dbSynced, setDbSynced] = useState(false);

  // Refresh local day key whenever a wallet connects or switches (handles tabs left on timeout screen overnight)
  useEffect(() => {
    if (!walletAddress) return;
    const currentLocal = getUserLocalDateKey();
    setTodayKey((prev) => (prev !== currentLocal ? currentLocal : prev));
  }, [walletAddress]);

  // Detect local-midnight day rollover ONLY when the user is actively present (visible + non-expired).
  // Deliberately avoids background setInterval polling so idle tabs left open overnight
  // never fire ghost midnight check-ins.
  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkActiveDayAndRetry = () => {
      if (!isUserActivelyPresent()) return;
      const currentLocal = getUserLocalDateKey();
      setTodayKey((prev) => (prev !== currentLocal ? currentLocal : prev));
      if (
        isValidSolanaAddress(walletAddress) &&
        dbCheckedRef.current !== `${walletAddress}_${currentLocal}` &&
        Date.now() - lastErrorRetryAtRef.current >= SYNC_ERROR_BACKOFF_MS
      ) {
        setSyncAttemptTick((t) => t + 1);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        checkActiveDayAndRetry();
      }
    };

    window.addEventListener("pointerdown", checkActiveDayAndRetry, { passive: true });
    window.addEventListener("keydown", checkActiveDayAndRetry, { passive: true });
    window.addEventListener("touchstart", checkActiveDayAndRetry, { passive: true });
    window.addEventListener("focus", checkActiveDayAndRetry);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("pointerdown", checkActiveDayAndRetry);
      window.removeEventListener("keydown", checkActiveDayAndRetry);
      window.removeEventListener("touchstart", checkActiveDayAndRetry);
      window.removeEventListener("focus", checkActiveDayAndRetry);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [walletAddress]);

  const saveLocalState = useCallback(
    (updated: StoredStreak, shouldBroadcast = true) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch {}
      if (shouldBroadcast && walletAddress && walletAddress !== "guest") {
        broadcastStreakUpdate(walletAddress);
      }
    },
    [storageKey, walletAddress]
  );

  // 1. Instant local daily check-in & habit signal tracking (user local timezone, 0 DB writes on repeat visits)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const today = todayKey;
    const now = Date.now();

    try {
      const raw = localStorage.getItem(storageKey);
      const cachedProfile = walletAddress ? getLocalCachedProfile(walletAddress) : null;

      if (!raw) {
        const cachedToday = cachedProfile
          ? getDateKeyForOffset(
              new Date(now),
              cachedProfile.tzOffsetMinutes ?? getLocalTzOffsetMinutes(new Date(now))
            )
          : today;
        const cachedGap = cachedProfile
          ? diffUtcDateKeys(cachedProfile.lastLoginDate, cachedToday)
          : 0;
        const resolvedInitStreak =
          !cachedProfile || cachedGap > 1
            ? 1
            : cachedGap === 1
            ? cachedProfile.streak + 1
            : cachedProfile.streak;
        const resolvedInitLevel = getLevelForStreak(resolvedInitStreak).level;

        const initial: StoredStreak = {
          streak: resolvedInitStreak,
          bestStreak: Math.max(cachedProfile?.bestStreak || 1, resolvedInitStreak),
          totalActiveDays: cachedProfile?.totalActiveDays || 1,
          loginPoints: cachedProfile?.loginPoints || 100,
          spendingPoints: cachedProfile?.spendingPoints || 0,
          bonusPoints: cachedProfile?.bonusPoints || 0,
          lastLoginDate: today,
          lastLevel: resolvedInitLevel,
          levelEvent:
            cachedProfile && cachedGap > 1 && cachedProfile.level > 1
              ? "down"
              : "none",
          activeDates7d: pruneRolling7dDates([today], today),
          sessionsToday: 1,
          lastSessionPingAt: now,
          onChainDate: null,
          onChainTx: null,
          firstSeenAt: cachedProfile?.firstSeenAt || now,
        };
        setState(initial);
        saveLocalState(initial, false);
        return;
      }

      const parsedRaw = JSON.parse(raw) as Partial<StoredStreak> & { totalLogins?: number };
      const parsedStreak = Math.max(1, Number(parsedRaw.streak) || 1);
      const parsedBest = Math.max(Number(parsedRaw.bestStreak) || 1, parsedStreak);
      const parsedActiveDays = Math.max(
        Number(parsedRaw.totalActiveDays) || Number(parsedRaw.totalLogins) || 1,
        parsedBest
      );
      const prevPing = Number(parsedRaw.lastSessionPingAt) || 0;
      const parsed: StoredStreak = {
        streak: parsedStreak,
        bestStreak: parsedBest,
        totalActiveDays: parsedActiveDays,
        loginPoints: Math.max(100, Number(parsedRaw.loginPoints) || 100),
        spendingPoints: Math.max(0, Number(parsedRaw.spendingPoints) || 0),
        bonusPoints: Math.max(0, Number(parsedRaw.bonusPoints) || 0),
        lastLoginDate: parsedRaw.lastLoginDate || today,
        lastLevel: Number(parsedRaw.lastLevel) || getLevelForStreak(parsedStreak).level,
        levelEvent: parsedRaw.levelEvent || "none",
        activeDates7d: pruneRolling7dDates(parsedRaw.activeDates7d, today),
        sessionsToday: Math.max(1, Number(parsedRaw.sessionsToday) || 1),
        lastSessionPingAt: prevPing || now,
        onChainDate: parsedRaw.onChainDate || null,
        onChainTx: parsedRaw.onChainTx || null,
        firstSeenAt: parsedRaw.firstSeenAt || now,
      };

      const daysSince = diffUtcDateKeys(parsed.lastLoginDate, today);

      // Never advance a local daily check-in if the session has already timed out for inactivity
      if (daysSince > 0 && isSessionInactiveExpired(now)) {
        setState(parsed);
        return;
      }

      if (daysSince <= 0) {
        const shouldBumpSession = prevPing > 0 && now - prevPing >= SESSION_GAP_MS;
        const normalized: StoredStreak = {
          ...parsed,
          lastLevel: getLevelForStreak(parsed.streak).level,
          sessionsToday: shouldBumpSession
            ? (parsed.sessionsToday || 1) + 1
            : parsed.sessionsToday || 1,
          lastSessionPingAt: shouldBumpSession ? now : parsed.lastSessionPingAt,
        };
        setState(normalized);
        saveLocalState(normalized, false);
        return;
      }

      let nextStreak = 1;
      let event: LevelEvent = "none";
      const prevLevel = parsed.lastLevel || getLevelForStreak(parsed.streak).level;

      if (daysSince === 1) {
        nextStreak = parsed.streak + 1;
        const nextLevel = getLevelForStreak(nextStreak).level;
        if (nextLevel > prevLevel) event = "up";
      } else {
        nextStreak = 1;
        const nextLevel = getLevelForStreak(nextStreak).level;
        if (nextLevel < prevLevel) event = "down";
      }

      const dailyGain = Math.min(2500, 100 + nextStreak * 10);
      const updated: StoredStreak = {
        streak: nextStreak,
        bestStreak: Math.max(parsed.bestStreak, nextStreak),
        totalActiveDays: parsed.totalActiveDays + 1,
        loginPoints: parsed.loginPoints + dailyGain,
        spendingPoints: parsed.spendingPoints,
        bonusPoints: parsed.bonusPoints,
        lastLoginDate: today,
        lastLevel: getLevelForStreak(nextStreak).level,
        levelEvent: event,
        activeDates7d: pruneRolling7dDates(parsed.activeDates7d, today),
        sessionsToday: 1,
        lastSessionPingAt: now,
        onChainDate: parsed.onChainDate || null,
        onChainTx: parsed.onChainTx || null,
        firstSeenAt: parsed.firstSeenAt || now,
      };
      setState(updated);
      saveLocalState(updated, true);
    } catch {
      // Fail-safe: keep default state
    }
  }, [storageKey, walletAddress, todayKey, saveLocalState]);

  // Keep mounted instances (WalletActivityTracker, UserAvatar, MobileIdentityStreakCard, /leaderboard) synced
  useEffect(() => {
    if (typeof window === "undefined" || !walletAddress) return;
    const handleExternalSync = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.walletAddress && detail.walletAddress !== walletAddress) return;
      try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return;
        const parsed = JSON.parse(raw) as StoredStreak;
        setState((prev) => {
          if (
            prev.streak === parsed.streak &&
            prev.bestStreak === parsed.bestStreak &&
            prev.totalActiveDays === parsed.totalActiveDays &&
            prev.loginPoints === parsed.loginPoints &&
            prev.lastLoginDate === parsed.lastLoginDate &&
            prev.onChainTx === parsed.onChainTx
          ) {
            return prev;
          }
          return parsed;
        });
      } catch {}
    };
    window.addEventListener(STREAK_SYNC_EVENT, handleExternalSync);
    return () => window.removeEventListener(STREAK_SYNC_EVENT, handleExternalSync);
  }, [storageKey, walletAddress]);

  // 2. Free-Tier-safe Firestore `/wallet_profiles/{walletAddress}` sync (max 1 read + 1 write per local day)
  // Requires active user presence (visible tab + non-expired session) and retries cleanly
  // if a previous attempt hit the 15-minute write cooldown or a transient network error.
  useEffect(() => {
    if (!isValidSolanaAddress(walletAddress)) return;
    if (!isUserActivelyPresent()) return;

    const checkKey = `${walletAddress}_${todayKey}`;
    if (dbCheckedRef.current === checkKey) return;
    dbCheckedRef.current = checkKey;

    let cancelled = false;
    let cooldownTimer: ReturnType<typeof setTimeout> | null = null;

    syncWalletProfileOnLogin({
      walletAddress,
      walletProvider: chainOptions?.walletProvider,
    })
      .then((res) => {
        if (cancelled) return;
        if (res.syncedToFirestore) {
          setDbSynced(true);
          lastErrorRetryAtRef.current = 0;
        } else {
          // Allow clean retry once cooldown or backoff elapses
          dbCheckedRef.current = null;
          if (res.action === "cooldown" && res.retryAfterMs) {
            cooldownTimer = setTimeout(() => {
              if (!cancelled && isUserActivelyPresent()) {
                setSyncAttemptTick((t) => t + 1);
              }
            }, res.retryAfterMs + 1000);
          } else {
            lastErrorRetryAtRef.current = Date.now();
          }
        }

        const remote = res.profile;
        if (!remote) return;

        setState((prev) => {
          const prevLevel = getLevelForStreak(prev.streak).level;

          // Authoritative confirmed Firestore state (created / updated / cached for today)
          if (res.syncedToFirestore) {
            const nextLevel = getLevelForStreak(remote.streak).level;
            const baselineLevel =
              typeof res.previousStreak === "number"
                ? getLevelForStreak(res.previousStreak).level
                : prevLevel;
            const computedEvent: LevelEvent =
              nextLevel > baselineLevel
                ? "up"
                : nextLevel < baselineLevel
                ? "down"
                : nextLevel > prevLevel
                ? "up"
                : nextLevel < prevLevel
                ? "down"
                : prev.levelEvent;

            const updated: StoredStreak = {
              ...prev,
              streak: remote.streak,
              bestStreak: Math.max(prev.bestStreak, remote.bestStreak, remote.streak),
              totalActiveDays: Math.max(prev.totalActiveDays, remote.totalActiveDays),
              loginPoints: Math.max(prev.loginPoints, remote.loginPoints),
              spendingPoints: remote.spendingPoints,
              bonusPoints: remote.bonusPoints,
              lastLoginDate: remote.lastLoginDate || todayKey,
              lastLevel: nextLevel,
              levelEvent: computedEvent,
              firstSeenAt: Math.min(prev.firstSeenAt || Date.now(), remote.firstSeenAt),
            };
            saveLocalState(updated, true);
            return updated;
          }

          // Unsynced fallback (15m cooldown waiting across midnight or transient network error):
          // Evaluate liveness in the profile's own timezone without overwriting an active local day
          // with a stale failed-write downgrade.
          const remoteTz = remote.tzOffsetMinutes ?? getLocalTzOffsetMinutes();
          const remoteToday = getDateKeyForOffset(new Date(), remoteTz);
          const remoteGap = diffUtcDateKeys(remote.lastLoginDate, remoteToday);
          const effectiveRemoteStreak =
            remoteGap > 1
              ? 1
              : remoteGap === 1
              ? remote.streak + 1
              : remote.streak;
          const nextLevel = getLevelForStreak(effectiveRemoteStreak).level;
          const hadHigherBeforeReset = remoteGap > 1 && remote.level > 1;

          const updated: StoredStreak = {
            ...prev,
            streak: effectiveRemoteStreak,
            bestStreak: Math.max(prev.bestStreak, remote.bestStreak, effectiveRemoteStreak),
            totalActiveDays: Math.max(prev.totalActiveDays, remote.totalActiveDays),
            loginPoints: Math.max(prev.loginPoints, remote.loginPoints),
            spendingPoints: remote.spendingPoints,
            bonusPoints: remote.bonusPoints,
            lastLoginDate: remoteToday,
            lastLevel: nextLevel,
            levelEvent:
              hadHigherBeforeReset || nextLevel < prevLevel
                ? "down"
                : nextLevel > prevLevel
                ? "up"
                : prev.levelEvent,
            firstSeenAt: Math.min(prev.firstSeenAt || Date.now(), remote.firstSeenAt),
          };
          saveLocalState(updated, true);
          return updated;
        });
      })
      .catch(() => {
        if (!cancelled) {
          dbCheckedRef.current = null;
          lastErrorRetryAtRef.current = Date.now();
        }
      });

    return () => {
      cancelled = true;
      if (cooldownTimer) clearTimeout(cooldownTimer);
    };
  }, [walletAddress, todayKey, syncAttemptTick, chainOptions?.walletProvider, saveLocalState]);

  // 3. Non-blocking fail-safe on-chain Memo recovery (SS_STREAK:<date>:<streak>:<level>)
  useEffect(() => {
    const conn = chainOptions?.connection;
    const pubkey = chainOptions?.publicKey;
    if (!conn || !pubkey || !walletAddress) return;

    const checkKey = `${walletAddress}_${todayKey}`;
    if (chainCheckedRef.current === checkKey) return;
    chainCheckedRef.current = checkKey;

    let cancelled = false;
    const recoverFromChain = async () => {
      try {
        const timeout = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Streak RPC timeout")), 3000)
        );
        const sigs = await Promise.race([
          conn.getSignaturesForAddress(pubkey, { limit: 20 }),
          timeout,
        ]);
        if (cancelled || !Array.isArray(sigs)) return;

        for (const sigInfo of sigs) {
          if (sigInfo.err || !sigInfo.memo || typeof sigInfo.memo !== "string") continue;
          const cleanMemo = sigInfo.memo.replace(/^\[\d+\]\s*/, "").trim();
          if (!cleanMemo.startsWith("SS_STREAK:")) continue;

          const parts = cleanMemo.split(":");
          if (parts.length < 4) continue;
          const memoDate = parts[1];
          const memoStreak = Number(parts[2]);
          if (!memoDate || !Number.isFinite(memoStreak) || memoStreak < 1) continue;

          const gap = diffUtcDateKeys(memoDate, todayKey);
          setState((prev) => {
            let resolvedStreak = prev.streak;
            let resolvedDate = prev.lastLoginDate;
            let resolvedEvent = prev.levelEvent;

            if (gap === 0 && memoStreak > prev.streak) {
              resolvedStreak = memoStreak;
              resolvedDate = todayKey;
            } else if (gap === 1 && memoStreak + 1 > prev.streak) {
              resolvedStreak = memoStreak + 1;
              resolvedDate = todayKey;
              if (getLevelForStreak(resolvedStreak).level > getLevelForStreak(prev.streak).level) {
                resolvedEvent = "up";
              }
            }

            const updated: StoredStreak = {
              ...prev,
              streak: resolvedStreak,
              bestStreak: Math.max(prev.bestStreak, resolvedStreak),
              totalActiveDays: Math.max(prev.totalActiveDays, resolvedStreak),
              lastLoginDate: resolvedDate,
              lastLevel: getLevelForStreak(resolvedStreak).level,
              levelEvent: resolvedEvent,
              onChainDate: gap === 0 ? todayKey : prev.onChainDate || null,
              onChainTx: gap === 0 ? sigInfo.signature : prev.onChainTx || null,
            };
            saveLocalState(updated, true);
            return updated;
          });
          break;
        }
      } catch {
        // Fail-safe: silently fall back to local/DB streak if RPC is unavailable
      }
    };

    recoverFromChain();
    return () => {
      cancelled = true;
    };
  }, [chainOptions?.connection, chainOptions?.publicKey, walletAddress, todayKey, saveLocalState]);

  // 4. Optional manual on-chain check-in via Solana Memo Program (strictly user-initiated — NEVER auto-triggered on wallet connect)
  const recordStreakOnChain = useCallback(async (): Promise<boolean> => {
    const conn = chainOptions?.connection;
    const pubkey = chainOptions?.publicKey;
    const sendTx = chainOptions?.sendTransaction;
    if (!conn || !pubkey || !sendTx || isSyncingOnChain) return false;

    setIsSyncingOnChain(true);
    try {
      const level = getLevelForStreak(state.streak).level;
      const memoText = `SS_STREAK:${todayKey}:${state.streak}:${level}`;
      const ix = new TransactionInstruction({
        keys: [{ pubkey, isSigner: true, isWritable: true }],
        programId: MEMO_PROGRAM_ID,
        data: Buffer.from(memoText, "utf-8"),
      });

      const tx = new Transaction().add(ix);
      const { blockhash } = await conn.getLatestBlockhash("confirmed");
      tx.recentBlockhash = blockhash;
      tx.feePayer = pubkey;

      const sig = await sendTx(tx, conn);
      setState((prev) => {
        const updated: StoredStreak = {
          ...prev,
          onChainDate: todayKey,
          onChainTx: sig,
        };
        saveLocalState(updated, true);
        return updated;
      });
      return true;
    } catch {
      return false;
    } finally {
      setIsSyncingOnChain(false);
    }
  }, [
    chainOptions?.connection,
    chainOptions?.publicKey,
    chainOptions?.sendTransaction,
    isSyncingOnChain,
    state.streak,
    todayKey,
    saveLocalState,
  ]);

  // Note: Automatic on-login Memo transactions are intentionally disabled.
  // Connecting a wallet must remain 100% free and never trigger an unsolicited
  // Phantom/Solflare signing popup or network fee. Daily streaks sync off-chain
  // to Firestore (/wallet_profiles) automatically at zero SOL cost.

  const simulateNextDay = useCallback(() => {
    setState((prev) => {
      const nextStreak = prev.streak + 1;
      const prevLevel = getLevelForStreak(prev.streak).level;
      const nextLevel = getLevelForStreak(nextStreak).level;
      const updated: StoredStreak = {
        ...prev,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        totalActiveDays: prev.totalActiveDays + 1,
        loginPoints: prev.loginPoints + Math.min(2500, 100 + nextStreak * 10),
        lastLoginDate: getUserLocalDateKey(),
        lastLevel: nextLevel,
        levelEvent: nextLevel > prevLevel ? "up" : "none",
      };
      saveLocalState(updated, true);
      return updated;
    });
  }, [saveLocalState]);

  const simulateMissedDay = useCallback(() => {
    setState((prev) => {
      const prevLevel = getLevelForStreak(prev.streak).level;
      const nextStreak = 1;
      const nextLevel = getLevelForStreak(nextStreak).level;
      const updated: StoredStreak = {
        ...prev,
        streak: nextStreak,
        lastLoginDate: getUserLocalDateKey(),
        lastLevel: nextLevel,
        levelEvent: nextLevel < prevLevel ? "down" : "none",
      };
      saveLocalState(updated, true);
      return updated;
    });
  }, [saveLocalState]);

  const levelInfo = getLevelForStreak(state.streak);
  const nextMin = levelInfo.nextLevelDays;
  const progressPercent = nextMin
    ? Math.min(
        100,
        Math.max(
          8,
          Math.round(
            ((state.streak - levelInfo.minDays + 1) / (nextMin - levelInfo.minDays + 1)) * 100
          )
        )
      )
    : 100;

  const daysToNextLevel = nextMin ? Math.max(0, nextMin - state.streak) : 0;
  const activeDaysLast7d = Math.min(
    7,
    Math.max(1, (state.activeDates7d || [todayKey]).length)
  );
  const consistencyPercent = Math.min(100, Math.round((activeDaysLast7d / 7) * 100));
  const loginGap = diffUtcDateKeys(state.lastLoginDate, todayKey);
  const habitStatus: HabitStatus =
    state.totalActiveDays <= 1 && state.streak <= 1
      ? "new_user"
      : loginGap <= 0
      ? "checked_in_today"
      : "at_risk";

  return {
    streak: state.streak,
    bestStreak: state.bestStreak,
    totalLogins: state.totalActiveDays,
    totalPoints: state.loginPoints + state.spendingPoints + state.bonusPoints,
    activeDaysLast7d,
    consistencyPercent,
    sessionsToday: state.sessionsToday || 1,
    habitStatus,
    levelInfo,
    levelEvent: state.levelEvent,
    progressPercent,
    daysToNextLevel,
    leaderboardUnlocked: levelInfo.level >= LEADERBOARD_UNLOCK_LEVEL,
    onChainSyncedToday: state.onChainDate === todayKey,
    onChainTx: state.onChainTx || null,
    isSyncingOnChain,
    dbSynced,
    simulateNextDay,
    simulateMissedDay,
    recordStreakOnChain,
  };
}
