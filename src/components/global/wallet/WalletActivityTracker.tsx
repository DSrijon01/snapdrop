"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import toast from "react-hot-toast";
import {
  disconnectPhantomMobileSession,
  getStoredPhantomSession,
} from "@/lib/wallet/phantomDeeplink";
import {
  detectWalletPlatform,
  getUserLocalDateKey,
  isValidSolanaAddress,
  syncWalletProfileOnLogin,
} from "@/lib/streak/streakDb";
import { broadcastStreakUpdate } from "@/lib/streak/useDailyStreak";
import {
  clearSessionExpiredNotice,
  clearUserActivityTimestamp,
  isSessionInactiveExpired,
  isUserActivelyPresent,
  markSessionExpiredNotice,
  MWA_AUTH_CACHE_KEY,
  peekSessionExpiredNotice,
  recordUserActivity,
  SESSION_EXPIRED_EVENT,
} from "@/lib/streak/sessionActivity";
import { useLanguage } from "@/context/LanguageContext";

const INACTIVITY_CHECK_INTERVAL_MS = 30_000;
const SYNC_ERROR_BACKOFF_MS = 30_000;
let bootExpiryToastShown = false;

function AnimatedYellowClockIcon() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-yellow-400/15 border border-yellow-500/40"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-4 w-4"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="12" cy="12" r="9.25" fill="#FACC15" fillOpacity="0.18">
          <animate
            attributeName="fill-opacity"
            values="0.12;0.3;0.12"
            dur="3.6s"
            repeatCount="indefinite"
          />
        </circle>
        <circle
          cx="12"
          cy="12"
          r="9.25"
          stroke="#EAB308"
          strokeWidth="2.1"
        />
        <line
          x1="12"
          y1="12"
          x2="15.8"
          y2="12"
          stroke="#CA8A04"
          strokeWidth="2.1"
          strokeLinecap="round"
        >
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 12 12"
            to="360 12 12"
            dur="24s"
            repeatCount="indefinite"
          />
        </line>
        <line
          x1="12"
          y1="12"
          x2="12"
          y2="6.2"
          stroke="#EAB308"
          strokeWidth="2.1"
          strokeLinecap="round"
        >
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 12 12"
            to="360 12 12"
            dur="6s"
            repeatCount="indefinite"
          />
        </line>
        <circle cx="12" cy="12" r="1.4" fill="#CA8A04" />
      </svg>
    </span>
  );
}

function showSessionTimeoutToast(message: string) {
  toast(message, {
    id: "session-timeout-toast",
    icon: <AnimatedYellowClockIcon />,
    duration: 6000,
  });
}

/**
 * Headless wallet session lifecycle & daily check-in tracker mounted once at root layout.
 *
 * Responsibilities:
 * 1. Enforces a 30-minute inactivity session timeout across desktop extensions,
 *    Android MWA, and iOS/mobile Phantom/Solflare deeplink sessions so idle tabs
 *    left open overnight disconnect cleanly instead of staying logged in indefinitely.
 * 2. Registers/updates active daily check-ins in Firestore `/wallet_profiles` ONLY when
 *    the user is genuinely active and visible (never from sleeping/background tabs).
 * 3. Free-Tier safe: short-circuits locally after 1 confirmed sync per local day (0 extra reads/writes).
 */
export function WalletActivityTracker() {
  const { publicKey, connected, wallet, disconnect, select } = useWallet();
  const { t } = useLanguage();
  const [mobileWalletAddress, setMobileWalletAddress] = useState<string | null>(null);
  const [activeLocalDay, setActiveLocalDay] = useState<string>(() => getUserLocalDateKey());
  const [syncRetryTick, setSyncRetryTick] = useState<number>(0);
  const wasConnectedRef = useRef(false);
  const isExpiringRef = useRef(false);
  const syncedWalletDayRef = useRef<string | null>(null);
  const lastErrorRetryAtRef = useRef<number>(0);

  // Sync mobile deeplink session state
  useEffect(() => {
    if (typeof window === "undefined") return;

    const readMobileSession = () => {
      const session = getStoredPhantomSession();
      setMobileWalletAddress(session?.publicKey || null);
    };

    readMobileSession();
    window.addEventListener("phantom_mobile_connected", readMobileSession);
    window.addEventListener("phantom_mobile_disconnected", readMobileSession);
    return () => {
      window.removeEventListener("phantom_mobile_connected", readMobileSession);
      window.removeEventListener("phantom_mobile_disconnected", readMobileSession);
    };
  }, []);

  // Surface toast notice once if an idle session was expired on page boot
  useEffect(() => {
    if (typeof window === "undefined" || bootExpiryToastShown) return;
    if (peekSessionExpiredNotice()) {
      bootExpiryToastShown = true;
      window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
      showSessionTimeoutToast(t("toast.sessionTimedOut"));
    }
  }, [t]);

  const activeAddress = publicKey?.toBase58() || mobileWalletAddress;
  const isSessionConnected = Boolean((connected || mobileWalletAddress) && activeAddress);
  const adapterName = wallet?.adapter?.name || (mobileWalletAddress ? "Phantom Mobile" : null);
  const isDemo = adapterName === "Street Sync Demo";

  const expireActiveSession = useCallback(
    async (showNotice = true) => {
      if (isExpiringRef.current) return;
      isExpiringRef.current = true;

      try {
        clearUserActivityTimestamp();
        markSessionExpiredNotice();

        if (getStoredPhantomSession()) {
          disconnectPhantomMobileSession();
        }
        setMobileWalletAddress(null);

        try {
          localStorage.removeItem("walletName");
          localStorage.removeItem("streetsync_solana_auth_user");
          localStorage.removeItem(MWA_AUTH_CACHE_KEY);
          window.dispatchEvent(new Event("streetsync_auth_changed"));
          window.dispatchEvent(new CustomEvent("street_sync_close_all_modals"));
          window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
        } catch {}

        try {
          await disconnect();
        } catch {}
        try {
          select(null);
        } catch {}

        if (showNotice) {
          showSessionTimeoutToast(t("toast.sessionTimedOut"));
        }
      } finally {
        isExpiringRef.current = false;
      }
    },
    [disconnect, select, t]
  );

  // Track connection transitions: always stamp fresh activity & refresh local day on login
  // (even if visibilityState is still settling from a wallet extension popup or mobile deeplink)
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (isSessionConnected && !wasConnectedRef.current) {
      wasConnectedRef.current = true;
      clearSessionExpiredNotice();
      recordUserActivity(true);
      const currentLocal = getUserLocalDateKey();
      setActiveLocalDay((prev) => (prev !== currentLocal ? currentLocal : prev));
    } else if (!isSessionConnected && wasConnectedRef.current) {
      wasConnectedRef.current = false;
      syncedWalletDayRef.current = null;
      lastErrorRetryAtRef.current = 0;
      clearUserActivityTimestamp();
    }
  }, [isSessionConnected]);

  // Monitor real user interaction and enforce 30-minute inactivity session timeout
  useEffect(() => {
    if (typeof window === "undefined" || !isSessionConnected || isDemo) return;

    const checkTimeout = (): boolean => {
      if (isSessionInactiveExpired()) {
        expireActiveSession(true);
        return true;
      }
      return false;
    };

    const maybeRolloverOrRetrySync = () => {
      const currentLocal = getUserLocalDateKey();
      setActiveLocalDay((prev) => (prev !== currentLocal ? currentLocal : prev));
      if (
        isValidSolanaAddress(activeAddress) &&
        syncedWalletDayRef.current !== `${activeAddress}_${currentLocal}` &&
        Date.now() - lastErrorRetryAtRef.current >= SYNC_ERROR_BACKOFF_MS
      ) {
        setSyncRetryTick((tick) => tick + 1);
      }
    };

    const handleUserInteraction = () => {
      // Check expiry BEFORE recording new activity so waking a sleeping tab expires cleanly
      if (checkTimeout()) return;
      if (document.visibilityState === "visible") {
        recordUserActivity(false);
        maybeRolloverOrRetrySync();
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        if (checkTimeout()) return;
        maybeRolloverOrRetrySync();
      }
    };

    // Multi-tab sync: if another tab cleared walletName / mobile session, mirror disconnect
    const handleStorageChange = (e: StorageEvent) => {
      if (
        (e.key === "walletName" && !e.newValue) ||
        (e.key === "street_sync_phantom_mobile_session" && !e.newValue)
      ) {
        if (isSessionInactiveExpired()) {
          expireActiveSession(false);
        }
      }
    };

    const interval = setInterval(checkTimeout, INACTIVITY_CHECK_INTERVAL_MS);

    window.addEventListener("pointerdown", handleUserInteraction, { passive: true });
    window.addEventListener("keydown", handleUserInteraction, { passive: true });
    window.addEventListener("touchstart", handleUserInteraction, { passive: true });
    window.addEventListener("scroll", handleUserInteraction, { passive: true });
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("storage", handleStorageChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener("pointerdown", handleUserInteraction);
      window.removeEventListener("keydown", handleUserInteraction);
      window.removeEventListener("touchstart", handleUserInteraction);
      window.removeEventListener("scroll", handleUserInteraction);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [isSessionConnected, isDemo, activeAddress, expireActiveSession]);

  // Trigger Firestore daily check-in sync ONLY when user is actively present (not idle/hidden)
  useEffect(() => {
    if (!isSessionConnected || isDemo) return;
    if (!isValidSolanaAddress(activeAddress)) return;
    if (!isUserActivelyPresent()) return;

    const targetKey = `${activeAddress}_${activeLocalDay}`;
    if (syncedWalletDayRef.current === targetKey) return;

    let cancelled = false;
    let cooldownTimer: ReturnType<typeof setTimeout> | null = null;

    const runSync = () => {
      if (cancelled || !isUserActivelyPresent()) return;
      syncWalletProfileOnLogin({
        walletAddress: activeAddress,
        walletProvider: adapterName,
        platform: detectWalletPlatform(),
      })
        .then((res) => {
          if (cancelled) return;
          if (res.syncedToFirestore) {
            syncedWalletDayRef.current = targetKey;
            lastErrorRetryAtRef.current = 0;
            if (res.action === "created" || res.action === "updated") {
              broadcastStreakUpdate(activeAddress);
            }
          } else if (res.action === "cooldown" && res.retryAfterMs) {
            cooldownTimer = setTimeout(runSync, res.retryAfterMs + 1000);
          } else {
            lastErrorRetryAtRef.current = Date.now();
          }
        })
        .catch(() => {
          if (!cancelled) {
            lastErrorRetryAtRef.current = Date.now();
          }
        });
    };

    runSync();

    return () => {
      cancelled = true;
      if (cooldownTimer) clearTimeout(cooldownTimer);
    };
  }, [activeAddress, isSessionConnected, adapterName, isDemo, activeLocalDay, syncRetryTick]);

  return null;
}
