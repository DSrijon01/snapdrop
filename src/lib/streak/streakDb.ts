import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { signInAnonymously } from "firebase/auth";
import { auth, db } from "@/lib/l2database/config";
import { isStandaloneApp } from "@/utils/isStandaloneApp";

export const WALLET_PROFILES_COLLECTION = "wallet_profiles";
export const LEADERBOARD_MAX_LIMIT = 50; // Matches firestore.rules isBoundedListQuery()
const LEADERBOARD_CACHE_TTL_MS = 5 * 60 * 1000; // 5-minute cache to protect Spark Free Tier reads
const REFRESH_THROTTLE_MS = 30 * 1000; // Minimum 30s between manual leaderboard refreshes
const UPDATE_COOLDOWN_MS = 15 * 60 * 1000; // Matches firestore.rules 15-minute cooldown (900,000 ms)
const UPDATE_COOLDOWN_SKEW_BUFFER_MS = 5 * 1000; // 5s client/server clock skew margin
const TZ_CHANGE_COOLDOWN_MS = 24 * 60 * 60 * 1000; // Matches firestore.rules 24h anti-spoof TZ lock
const MIN_TZ_OFFSET_MINUTES = -720; // UTC-12:00
const MAX_TZ_OFFSET_MINUTES = 840;  // UTC+14:00

const LOCAL_DIRECTORY_KEY = "streetsync_wallet_profiles_cache_v1";
const LEADERBOARD_SNAPSHOT_KEY = "streetsync_leaderboard_snapshot_v1";
const BASE58_WALLET_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export type WalletPlatform = "web-desktop" | "web-mobile" | "android-app";

export interface WalletProfileRecord {
  walletAddress: string;
  displayName: string;
  walletProvider: string;
  platform: WalletPlatform;
  firstSeenAt: number;
  lastSeenAt: number;
  lastLoginDate: string; // YYYY-MM-DD in user's local timezone (or UTC for legacy docs)
  tzOffsetMinutes?: number; // Integer offset from UTC in minutes (-720..840), e.g. +420 for UTC+7
  streak: number;
  bestStreak: number;
  totalActiveDays: number;
  level: number;
  loginPoints: number;
  spendingPoints: number;
  bonusPoints: number;
  totalPoints: number;
  ownerUid: string;
}

export interface WalletLoginSyncResult {
  profile: WalletProfileRecord | null;
  syncedToFirestore: boolean;
  action: "created" | "updated" | "cached" | "cooldown" | "skipped" | "error";
  previousStreak?: number;
  retryAfterMs?: number;
  error?: string;
}

// Level curve matching STREAK_LEVELS (10 levels)
const LEVEL_MIN_DAYS = [1, 2, 4, 7, 14, 21, 30, 60, 100, 180] as const;

export function computeLevelFromStreak(streak: number): number {
  let level = 1;
  for (let i = 0; i < LEVEL_MIN_DAYS.length; i++) {
    if (streak >= LEVEL_MIN_DAYS[i]) {
      level = i + 1;
    }
  }
  return Math.min(10, Math.max(1, level));
}

export function clampTzOffsetMinutes(offsetMinutes: number): number {
  if (!Number.isFinite(offsetMinutes)) return 0;
  const clamped = Math.min(
    MAX_TZ_OFFSET_MINUTES,
    Math.max(MIN_TZ_OFFSET_MINUTES, Math.trunc(offsetMinutes))
  );
  // Normalize JavaScript -0 (from -(0) in UTC/London timezones) to +0 so Firestore
  // always encodes tzOffsetMinutes as an integerValue instead of doubleValue(-0.0).
  return clamped === 0 ? 0 : clamped;
}

/**
 * Returns the browser's current timezone offset east of UTC in minutes
 * (e.g. Bangkok UTC+7 -> +420, India UTC+5:30 -> +330, New York UTC-5 -> -300).
 */
export function getLocalTzOffsetMinutes(date: Date = new Date()): number {
  return clampTzOffsetMinutes(-date.getTimezoneOffset());
}

/**
 * Formats a Date into YYYY-MM-DD in the given UTC offset (minutes).
 * Matches Firestore Security Rules `toUtcDateString(timestamp.value(request.time.toMillis() + tzOffset * 60000))` bit-for-bit.
 */
export function getDateKeyForOffset(
  date: Date = new Date(),
  tzOffsetMinutes: number = 0
): string {
  const safeOffset = clampTzOffsetMinutes(tzOffsetMinutes);
  return new Date(date.getTime() + safeOffset * 60_000).toISOString().slice(0, 10);
}

export function getUserLocalDateKey(date: Date = new Date()): string {
  return getDateKeyForOffset(date, getLocalTzOffsetMinutes(date));
}

export function getUtcDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function diffUtcDateKeys(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split("-").map(Number);
  const [ty, tm, td] = toKey.split("-").map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;
  return Math.round(
    (Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / (1000 * 60 * 60 * 24)
  );
}

export function isValidSolanaAddress(addr?: string | null): addr is string {
  return Boolean(addr && BASE58_WALLET_RE.test(addr));
}

export function detectWalletPlatform(): WalletPlatform {
  if (typeof window === "undefined") return "web-desktop";
  if (isStandaloneApp()) return "android-app";
  const ua = navigator.userAgent || "";
  if (/Android|iPhone|iPad|iPod/i.test(ua)) return "web-mobile";
  return "web-desktop";
}

export function sanitizeProviderName(provider?: string | null): string {
  const clean = (provider || "Solana Wallet").trim().slice(0, 32);
  return clean.length > 0 ? clean : "Solana Wallet";
}

export function defaultDisplayName(walletAddress: string): string {
  return `User_${walletAddress.slice(0, 4).toUpperCase()}`.slice(0, 24);
}

// Shared singleton promise so concurrent components trigger only 1 anonymous sign-in
let pendingAuthPromise: Promise<string | null> | null = null;

export async function ensureFirebaseAnonymousAuth(): Promise<string | null> {
  if (auth.currentUser?.uid) {
    return auth.currentUser.uid;
  }
  if (!pendingAuthPromise) {
    pendingAuthPromise = signInAnonymously(auth)
      .then((cred) => cred.user?.uid || null)
      .catch((err) => {
        console.debug("[WalletActivity] Anonymous auth note:", err);
        return null;
      })
      .finally(() => {
        pendingAuthPromise = null;
      });
  }
  return pendingAuthPromise;
}

function timestampToMillis(value: unknown, fallback: number): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (value && typeof value === "object" && "toMillis" in value && typeof (value as { toMillis: () => number }).toMillis === "function") {
    return (value as { toMillis: () => number }).toMillis();
  }
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return fallback;
}

function normalizeProfileDoc(
  id: string,
  data: Record<string, unknown>
): WalletProfileRecord | null {
  const walletAddress =
    typeof data.walletAddress === "string" && isValidSolanaAddress(data.walletAddress)
      ? data.walletAddress
      : isValidSolanaAddress(id)
      ? id
      : null;
  if (!walletAddress) return null;

  const now = Date.now();
  const streak = Math.min(3650, Math.max(1, Math.trunc(Number(data.streak) || 1)));
  const bestStreak = Math.min(
    3650,
    Math.max(streak, Math.trunc(Number(data.bestStreak) || streak))
  );
  const totalActiveDays = Math.min(
    36500,
    Math.max(bestStreak, Math.trunc(Number(data.totalActiveDays) || bestStreak))
  );
  const level = Math.min(
    10,
    Math.max(1, Math.trunc(Number(data.level) || computeLevelFromStreak(streak)))
  );
  const loginPoints = Math.max(100, Math.trunc(Number(data.loginPoints) || 100));
  const spendingPoints = Math.max(0, Math.trunc(Number(data.spendingPoints) || 0));
  const bonusPoints = Math.max(0, Math.trunc(Number(data.bonusPoints) || 0));
  const totalPoints = loginPoints + spendingPoints + bonusPoints;

  const rawPlatform = data.platform;
  const platform: WalletPlatform =
    rawPlatform === "web-desktop" ||
    rawPlatform === "web-mobile" ||
    rawPlatform === "android-app"
      ? rawPlatform
      : "web-desktop";

  const rawTzOffset = data.tzOffsetMinutes;
  const tzOffsetMinutes =
    typeof rawTzOffset === "number" &&
    Number.isInteger(rawTzOffset) &&
    rawTzOffset >= MIN_TZ_OFFSET_MINUTES &&
    rawTzOffset <= MAX_TZ_OFFSET_MINUTES
      ? rawTzOffset
      : undefined;

  return {
    walletAddress,
    displayName:
      typeof data.displayName === "string" && data.displayName.trim()
        ? data.displayName.trim().slice(0, 24)
        : defaultDisplayName(walletAddress),
    walletProvider: sanitizeProviderName(
      typeof data.walletProvider === "string" ? data.walletProvider : undefined
    ),
    platform,
    firstSeenAt: timestampToMillis(data.firstSeenAt, now),
    lastSeenAt: timestampToMillis(data.lastSeenAt, now),
    lastLoginDate:
      typeof data.lastLoginDate === "string" && data.lastLoginDate.length === 10
        ? data.lastLoginDate
        : getDateKeyForOffset(new Date(now), tzOffsetMinutes ?? 0),
    ...(tzOffsetMinutes !== undefined ? { tzOffsetMinutes } : {}),
    streak,
    bestStreak,
    totalActiveDays,
    level,
    loginPoints,
    spendingPoints,
    bonusPoints,
    totalPoints,
    ownerUid: typeof data.ownerUid === "string" ? data.ownerUid : "",
  };
}

function readLocalDirectory(): Record<string, WalletProfileRecord> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(LOCAL_DIRECTORY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalProfile(record: WalletProfileRecord): void {
  if (typeof window === "undefined" || !isValidSolanaAddress(record.walletAddress)) return;
  try {
    const dir = readLocalDirectory();
    dir[record.walletAddress] = record;
    localStorage.setItem(LOCAL_DIRECTORY_KEY, JSON.stringify(dir));
  } catch {
    // ignore quota errors
  }
}

export function getLocalCachedProfiles(): WalletProfileRecord[] {
  return Object.values(readLocalDirectory());
}

export function getLocalCachedProfile(walletAddress: string): WalletProfileRecord | null {
  if (!isValidSolanaAddress(walletAddress)) return null;
  return readLocalDirectory()[walletAddress] || null;
}

// In-flight deduplication per wallet so mounted components never duplicate Firestore calls
const inFlightWalletSync = new Map<string, Promise<WalletLoginSyncResult>>();

/**
 * Phase 1 + Phase 2 wallet login sync against Firestore `/wallet_profiles/{walletAddress}`.
 *
 * Timezone-Aware & Free-Tier Cost Design:
 * - Evaluates daily check-ins in the user's local timezone (`tzOffsetMinutes`, locked for 24h against spoofing).
 * - Same local day already synced locally -> 0 Firestore reads, 0 Firestore writes.
 * - First check-in of a local day -> 1 read (`getDoc`) + at most 1 write (`setDoc` create or `updateDoc`).
 * - Strictly honors all schema fields, `serverTimestamp()`, `ownerUid`, and 15-minute cooldown in `firestore.rules`.
 */
export async function syncWalletProfileOnLogin(params: {
  walletAddress: string;
  walletProvider?: string | null;
  platform?: WalletPlatform;
  forceCheck?: boolean;
}): Promise<WalletLoginSyncResult> {
  const { walletAddress, forceCheck = false } = params;
  if (!isValidSolanaAddress(walletAddress)) {
    return { profile: null, syncedToFirestore: false, action: "skipped" };
  }

  const nowDate = new Date();
  const browserTzOffset = getLocalTzOffsetMinutes(nowDate);
  const syncedDateKey = `streetsync_wp_synced_${walletAddress}`;

  // 0-read / 0-write short-circuit if already synced today in this browser & timezone
  if (!forceCheck && typeof window !== "undefined") {
    try {
      const lastSyncedToken = localStorage.getItem(syncedDateKey);
      const cached = getLocalCachedProfile(walletAddress);
      const cachedTz = cached?.tzOffsetMinutes ?? browserTzOffset;
      const expectedToday = getDateKeyForOffset(nowDate, cachedTz);
      const expectedToken = `${expectedToday}:${cachedTz}`;
      if (
        cached &&
        cached.lastLoginDate === expectedToday &&
        (lastSyncedToken === expectedToken || lastSyncedToken === expectedToday)
      ) {
        return { profile: cached, syncedToFirestore: true, action: "cached" };
      }
    } catch {}
  }

  const existingPromise = inFlightWalletSync.get(walletAddress);
  if (existingPromise) return existingPromise;

  const task = (async (): Promise<WalletLoginSyncResult> => {
    const uid = await ensureFirebaseAnonymousAuth();
    if (!uid) {
      return {
        profile: getLocalCachedProfile(walletAddress),
        syncedToFirestore: false,
        action: "skipped",
      };
    }

    const provider = sanitizeProviderName(params.walletProvider);
    const platform = params.platform || detectWalletPlatform();
    const docRef = doc(db, WALLET_PROFILES_COLLECTION, walletAddress);

    try {
      const snap = await getDoc(docRef);
      const now = Date.now();

      // CASE A: Brand new wallet -> Create initial Day-1 profile in user's local timezone (1 write)
      if (!snap.exists()) {
        const createTodayKey = getDateKeyForOffset(new Date(now), browserTzOffset);
        const displayName = defaultDisplayName(walletAddress);
        const createPayload = {
          walletAddress,
          displayName,
          walletProvider: provider,
          platform,
          firstSeenAt: serverTimestamp(),
          lastSeenAt: serverTimestamp(),
          lastLoginDate: createTodayKey,
          tzOffsetMinutes: browserTzOffset,
          streak: 1,
          bestStreak: 1,
          totalActiveDays: 1,
          level: 1,
          loginPoints: 100,
          spendingPoints: 0,
          bonusPoints: 0,
          totalPoints: 100,
          ownerUid: uid,
        };

        await setDoc(docRef, createPayload);

        const createdRecord: WalletProfileRecord = {
          walletAddress,
          displayName,
          walletProvider: provider,
          platform,
          firstSeenAt: now,
          lastSeenAt: now,
          lastLoginDate: createTodayKey,
          tzOffsetMinutes: browserTzOffset,
          streak: 1,
          bestStreak: 1,
          totalActiveDays: 1,
          level: 1,
          loginPoints: 100,
          spendingPoints: 0,
          bonusPoints: 0,
          totalPoints: 100,
          ownerUid: uid,
        };

        writeLocalProfile(createdRecord);
        invalidateLeaderboardCache();
        try {
          localStorage.setItem(syncedDateKey, `${createTodayKey}:${browserTzOffset}`);
        } catch {}

        return { profile: createdRecord, syncedToFirestore: true, action: "created" };
      }

      // CASE B: Existing wallet in Firestore
      const existing = normalizeProfileDoc(
        snap.id,
        snap.data() as Record<string, unknown>
      );
      if (!existing) {
        return { profile: null, syncedToFirestore: false, action: "skipped" };
      }

      writeLocalProfile(existing);

      const elapsedSinceLastWrite = now - existing.lastSeenAt;
      // Honor firestore.rules 24h anti-spoof timezone lock:
      // - Legacy docs (tzOffsetMinutes === undefined) adopt the user's browser timezone on next check-in.
      // - Docs with a stored tzOffsetMinutes keep it unless >= 24h have elapsed (real travel).
      const effectiveTzOffset =
        existing.tzOffsetMinutes === undefined
          ? browserTzOffset
          : elapsedSinceLastWrite >= TZ_CHANGE_COOLDOWN_MS + UPDATE_COOLDOWN_SKEW_BUFFER_MS
          ? browserTzOffset
          : existing.tzOffsetMinutes;
      const todayLocal = getDateKeyForOffset(new Date(now), effectiveTzOffset);

      // Already checked in today in user's timezone -> 0 writes!
      if (existing.lastLoginDate >= todayLocal) {
        try {
          localStorage.setItem(syncedDateKey, `${todayLocal}:${effectiveTzOffset}`);
        } catch {}
        return { profile: existing, syncedToFirestore: true, action: "cached" };
      }

      // Respect 15-minute server-side cooldown (plus 5s clock-skew buffer) before sending updateDoc.
      // Do NOT mark syncedDateKey so the client retries once the cooldown elapses.
      const requiredCooldown = UPDATE_COOLDOWN_MS + UPDATE_COOLDOWN_SKEW_BUFFER_MS;
      if (elapsedSinceLastWrite < requiredCooldown) {
        return {
          profile: existing,
          syncedToFirestore: false,
          action: "cooldown",
          retryAfterMs: Math.max(1_000, requiredCooldown - elapsedSinceLastWrite),
        };
      }

      // Compute deterministic new-local-day progression (matches firestore.rules Path B
      // isValidNewDayCheckIn / isValidNewDayProgression bit-for-bit across all devices,
      // including iOS Safari/Chrome sessions where Firebase Anonymous Auth UID rotates).
      // Immutable & owner-only fields (walletAddress, displayName, firstSeenAt,
      // spendingPoints, bonusPoints, ownerUid) are deliberately omitted from updateDoc.
      const dayGap = diffUtcDateKeys(existing.lastLoginDate, todayLocal);
      const nextStreak = dayGap === 1 ? Math.min(3650, existing.streak + 1) : 1;
      const nextBestStreak = Math.max(existing.bestStreak, nextStreak);
      const nextTotalActiveDays = Math.min(36500, existing.totalActiveDays + 1);
      const nextLevel = computeLevelFromStreak(nextStreak);
      const dailyPointsGain = Math.min(2500, 100 + nextStreak * 10);
      const nextLoginPoints = Math.min(10_000_000, existing.loginPoints + dailyPointsGain);
      const nextTotalPoints =
        nextLoginPoints + existing.spendingPoints + existing.bonusPoints;

      await updateDoc(docRef, {
        walletProvider: provider,
        platform,
        lastSeenAt: serverTimestamp(),
        lastLoginDate: todayLocal,
        tzOffsetMinutes: effectiveTzOffset,
        streak: nextStreak,
        bestStreak: nextBestStreak,
        totalActiveDays: nextTotalActiveDays,
        level: nextLevel,
        loginPoints: nextLoginPoints,
        totalPoints: nextTotalPoints,
      });

      const updatedRecord: WalletProfileRecord = {
        ...existing,
        walletProvider: provider,
        platform,
        lastSeenAt: now,
        lastLoginDate: todayLocal,
        tzOffsetMinutes: effectiveTzOffset,
        streak: nextStreak,
        bestStreak: nextBestStreak,
        totalActiveDays: nextTotalActiveDays,
        level: nextLevel,
        loginPoints: nextLoginPoints,
        totalPoints: nextTotalPoints,
      };

      writeLocalProfile(updatedRecord);
      invalidateLeaderboardCache();
      try {
        localStorage.setItem(syncedDateKey, `${todayLocal}:${effectiveTzOffset}`);
      } catch {}

      return {
        profile: updatedRecord,
        syncedToFirestore: true,
        action: "updated",
        previousStreak: existing.streak,
      };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.warn("[WalletActivity] Firestore syncWalletProfileOnLogin failed:", errMsg, err);
      return {
        profile: getLocalCachedProfile(walletAddress),
        syncedToFirestore: false,
        action: "error",
        error: errMsg,
      };
    }
  })();

  inFlightWalletSync.set(walletAddress, task);
  try {
    return await task;
  } finally {
    inFlightWalletSync.delete(walletAddress);
  }
}

// ============================================================================
// Free-Tier-Safe Leaderboard Fetcher (One-Shot Bounded Query + 5-Min TTL Cache)
// ============================================================================

interface CachedLeaderboardSnapshot {
  records: WalletProfileRecord[];
  fetchedAt: number;
  fromFirestore: boolean;
}

let memoryLeaderboardCache: CachedLeaderboardSnapshot | null = null;
let lastManualRefreshAt = 0;

export function invalidateLeaderboardCache(): void {
  memoryLeaderboardCache = null;
  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem(LEADERBOARD_SNAPSHOT_KEY);
    } catch {}
  }
}

function readSessionLeaderboardCache(): CachedLeaderboardSnapshot | null {
  if (memoryLeaderboardCache) return memoryLeaderboardCache;
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(LEADERBOARD_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedLeaderboardSnapshot;
    if (parsed && Array.isArray(parsed.records) && typeof parsed.fetchedAt === "number") {
      memoryLeaderboardCache = parsed;
      return parsed;
    }
  } catch {}
  return null;
}

function writeSessionLeaderboardCache(snap: CachedLeaderboardSnapshot): void {
  memoryLeaderboardCache = snap;
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(LEADERBOARD_SNAPSHOT_KEY, JSON.stringify(snap));
  } catch {}
}

/**
 * Fetches up to 50 top wallet profiles from Firestore `/wallet_profiles` via a single
 * one-shot `getDocs` call (NO `onSnapshot` listener to protect Spark Free Tier reads).
 * Cached for 5 minutes in memory + sessionStorage; manual refreshes throttled to 30s.
 */
export async function fetchLeaderboardProfiles(options?: {
  forceRefresh?: boolean;
  maxResults?: number;
}): Promise<{
  records: WalletProfileRecord[];
  fromFirestore: boolean;
  fetchedAt: number;
  throttled?: boolean;
}> {
  const now = Date.now();
  const cappedLimit = Math.min(
    LEADERBOARD_MAX_LIMIT,
    Math.max(1, options?.maxResults || LEADERBOARD_MAX_LIMIT)
  );
  const cached = readSessionLeaderboardCache();

  if (!options?.forceRefresh && cached && now - cached.fetchedAt < LEADERBOARD_CACHE_TTL_MS) {
    return {
      records: cached.records,
      fromFirestore: cached.fromFirestore,
      fetchedAt: cached.fetchedAt,
    };
  }

  if (options?.forceRefresh && cached && now - lastManualRefreshAt < REFRESH_THROTTLE_MS) {
    return {
      records: cached.records,
      fromFirestore: cached.fromFirestore,
      fetchedAt: cached.fetchedAt,
      throttled: true,
    };
  }

  const uid = await ensureFirebaseAnonymousAuth();
  if (!uid) {
    return {
      records: cached?.records || getLocalCachedProfiles(),
      fromFirestore: false,
      fetchedAt: now,
    };
  }

  try {
    if (options?.forceRefresh) {
      lastManualRefreshAt = now;
    }
    const colRef = collection(db, WALLET_PROFILES_COLLECTION);
    const q = query(colRef, orderBy("totalPoints", "desc"), limit(cappedLimit));
    const snapshot = await getDocs(q);

    const records: WalletProfileRecord[] = [];
    snapshot.forEach((docSnap) => {
      const normalized = normalizeProfileDoc(
        docSnap.id,
        docSnap.data() as Record<string, unknown>
      );
      if (normalized) {
        records.push(normalized);
        writeLocalProfile(normalized);
      }
    });

    const result: CachedLeaderboardSnapshot = {
      records,
      fetchedAt: now,
      fromFirestore: true,
    };
    writeSessionLeaderboardCache(result);
    return result;
  } catch (err) {
    console.debug("[WalletActivity] fetchLeaderboardProfiles note:", err);
    return {
      records: cached?.records || getLocalCachedProfiles(),
      fromFirestore: false,
      fetchedAt: now,
    };
  }
}
