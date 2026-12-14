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
  getUtcDateKey,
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
  peekSessionExpiredNotice,
  recordUserActivity,
  SESSION_EXPIRED_EVENT,
} from "@/lib/streak/sessionActivity";

const INACTIVITY_CHECK_INTERVAL_MS = 30_000;
let bootExpiryToastShown = false;

/**
 * Headless wallet session lifecycle & daily check-in tracker mounted once at root layout.
 *
 * Responsibilities:
 * 1. Enforces a 30-minute inactivity session timeout across desktop extensions,
 *    Android MWA, and iOS/mobile Phantom/Solflare deeplink sessions so idle tabs
 *    left open overnight disconnect cleanly instead of staying logged in indefinitely.
 * 2. Registers/updates active daily check-ins in Firestore `/wallet_profiles` ONLY when
 *    the user is genuinely active and visible (never from sleeping/background tabs).
 * 3. Free-Tier safe: short-circuits locally after 1 confirmed sync per UTC day (0 extra reads/writes).
 */
export function WalletActivityTracker() {
  const { publicKey, connected, wallet, disconnect, select } = useWallet();
  const [mobileWalletAddress, setMobileWalletAddress] = useState<string | null>(null);
  const [activeUtcDay, setActiveUtcDay] = useState<string>(() => getUtcDateKey());
  const wasConnectedRef = useRef(false);
  const isExpiringRef = useRef(false);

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
      toast("Session expired after 30 min of inactivity. Reconnect your wallet to continue.", {
        id: "session-timeout-toast",
        icon: "⏱️",
        duration: 6000,
      });
    }
  }, []);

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
          toast("Session expired after 30 min of inactivity. Reconnect your wallet to continue.", {
            id: "session-timeout-toast",
            icon: "⏱️",
            duration: 6000,
          });
        }
      } finally {
        isExpiringRef.current = false;
      }
    },
    [disconnect, select]
  );

  // Track connection transitions: stamp fresh activity on login, clear on manual disconnect
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (isSessionConnected && !wasConnectedRef.current) {
      wasConnectedRef.current = true;
      clearSessionExpiredNotice();
      if (document.visibilityState === "visible") {
        recordUserActivity(true);
      }
    } else if (!isSessionConnected && wasConnectedRef.current) {
      wasConnectedRef.current = false;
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

    const handleUserInteraction = () => {
      // Check expiry BEFORE recording new activity so waking a sleeping tab expires cleanly
      if (checkTimeout()) return;
      if (document.visibilityState === "visible") {
        recordUserActivity(false);
        const currentUtc = getUtcDateKey();
        setActiveUtcDay((prev) => (prev !== currentUtc ? currentUtc : prev));
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        if (checkTimeout()) return;
        const currentUtc = getUtcDateKey();
        setActiveUtcDay((prev) => (prev !== currentUtc ? currentUtc : prev));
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
  }, [isSessionConnected, isDemo, expireActiveSession]);

  // Trigger Firestore daily check-in sync ONLY when user is actively present (not idle/hidden)
  useEffect(() => {
    if (!isSessionConnected || isDemo) return;
    if (!isValidSolanaAddress(activeAddress)) return;
    if (!isUserActivelyPresent()) return;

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
          if (res.action === "created" || res.action === "updated") {
            broadcastStreakUpdate(activeAddress);
          } else if (res.action === "cooldown" && res.retryAfterMs) {
            cooldownTimer = setTimeout(runSync, res.retryAfterMs + 1000);
          }
        })
        .catch(() => {});
    };

    runSync();

    return () => {
      cancelled = true;
      if (cooldownTimer) clearTimeout(cooldownTimer);
    };
  }, [activeAddress, isSessionConnected, adapterName, isDemo, activeUtcDay]);

  return null;
}
