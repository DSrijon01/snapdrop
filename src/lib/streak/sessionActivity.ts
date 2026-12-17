"use client";

/**
 * Client-side wallet session inactivity timeout & active-presence tracker.
 *
 * Ensures idle browser tabs left open overnight are automatically disconnected
 * after 30 minutes of inactivity instead of staying logged in indefinitely and
 * firing ghost check-ins at local midnight.
 *
 * Cross-tab safe: persists the throttled last-activity timestamp in localStorage
 * so activity in any open Street Sync tab keeps the session alive across tabs.
 */

export const SESSION_INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
export const LAST_USER_ACTIVITY_KEY = "streetsync_last_user_activity_at";
export const SESSION_EXPIRED_NOTICE_KEY = "streetsync_session_expired_notice";
export const SESSION_EXPIRED_EVENT = "streetsync_session_expired";

const ACTIVITY_WRITE_THROTTLE_MS = 15_000;
const MOBILE_SESSION_KEY = "street_sync_phantom_mobile_session";
const MOBILE_DAPP_KEYS_KEY = "street_sync_phantom_dapp_keys";
export const MWA_AUTH_CACHE_KEY = "SolanaMobileWalletAdapterDefaultAuthorizationCache";

let lastMemoryWriteAt = 0;

export function getLastUserActivityAt(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LAST_USER_ACTIVITY_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function recordUserActivity(force = false): number {
  const now = Date.now();
  if (typeof window === "undefined") return now;

  if (!force) {
    if (typeof document !== "undefined" && document.visibilityState !== "visible") {
      return getLastUserActivityAt() ?? now;
    }
    if (now - lastMemoryWriteAt < ACTIVITY_WRITE_THROTTLE_MS) {
      return now;
    }
  }

  lastMemoryWriteAt = now;
  try {
    localStorage.setItem(LAST_USER_ACTIVITY_KEY, String(now));
  } catch {
    // ignore storage errors
  }
  return now;
}

export function clearUserActivityTimestamp(): void {
  lastMemoryWriteAt = 0;
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(LAST_USER_ACTIVITY_KEY);
  } catch {}
}

export function isSessionInactiveExpired(now: number = Date.now()): boolean {
  const last = getLastUserActivityAt();
  if (last === null) return false;
  return now - last >= SESSION_INACTIVITY_TIMEOUT_MS;
}

export function isUserActivelyPresent(now: number = Date.now()): boolean {
  if (typeof window === "undefined") return false;
  if (typeof document !== "undefined" && document.visibilityState !== "visible") {
    return false;
  }
  return !isSessionInactiveExpired(now);
}

export function markSessionExpiredNotice(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(SESSION_EXPIRED_NOTICE_KEY, "1");
  } catch {}
}

export function peekSessionExpiredNotice(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(SESSION_EXPIRED_NOTICE_KEY) === "1";
  } catch {
    return false;
  }
}

export function clearSessionExpiredNotice(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(SESSION_EXPIRED_NOTICE_KEY);
  } catch {}
}

export function consumeSessionExpiredNotice(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const hasNotice = sessionStorage.getItem(SESSION_EXPIRED_NOTICE_KEY) === "1";
    if (hasNotice) {
      sessionStorage.removeItem(SESSION_EXPIRED_NOTICE_KEY);
    }
    return hasNotice;
  } catch {
    return false;
  }
}

function isIncomingMobileWalletCallback(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const params = new URLSearchParams(window.location.search);
    return Boolean(
      params.get("phantom_encryption_public_key") ||
        params.get("solflare_encryption_public_key") ||
        (params.get("nonce") && params.get("data"))
    );
  } catch {
    return false;
  }
}

export function hasStoredMwaAuthorization(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(MWA_AUTH_CACHE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { accounts?: unknown[] };
    return Boolean(parsed && Array.isArray(parsed.accounts) && parsed.accounts.length > 0);
  } catch {
    return false;
  }
}

/**
 * Synchronous startup guard called before WalletProvider decides whether to autoConnect.
 * If a stored desktop or mobile wallet session has been idle for >= 30 minutes,
 * purges the stale session so returning the next day requires an active wallet reconnect.
 */
export function purgeExpiredWalletSessionOnBoot(): boolean {
  if (typeof window === "undefined") return false;

  // Never expire an incoming Phantom/Solflare redirect callback — treat it as fresh activity.
  if (isIncomingMobileWalletCallback()) {
    recordUserActivity(true);
    return false;
  }

  try {
    const rawWalletName = localStorage.getItem("walletName");
    const hasDesktopStoredWallet = Boolean(
      rawWalletName && rawWalletName !== "null" && rawWalletName !== '""'
    );

    const rawMobileSession = localStorage.getItem(MOBILE_SESSION_KEY);
    let mobileConnectedAt: number | null = null;
    if (rawMobileSession) {
      try {
        const parsed = JSON.parse(rawMobileSession) as { connectedAt?: number; publicKey?: string };
        if (parsed?.publicKey && typeof parsed.connectedAt === "number") {
          mobileConnectedAt = parsed.connectedAt;
        }
      } catch {}
    }

    const hasMwaCache = Boolean(localStorage.getItem(MWA_AUTH_CACHE_KEY));
    const hasStoredSession = hasDesktopStoredWallet || Boolean(rawMobileSession) || hasMwaCache;
    const now = Date.now();
    const lastActivity = getLastUserActivityAt();

    // Even if no wallet session is stored, purge any stale (>30m old) activity timestamp
    // so a fresh wallet login on a new day is never misclassified as an expired idle session.
    if (!hasStoredSession) {
      if (lastActivity !== null && now - lastActivity >= SESSION_INACTIVITY_TIMEOUT_MS) {
        clearUserActivityTimestamp();
      }
      return false;
    }

    const expiredByActivity =
      lastActivity !== null && now - lastActivity >= SESSION_INACTIVITY_TIMEOUT_MS;
    const expiredLegacyMobile =
      lastActivity === null &&
      mobileConnectedAt !== null &&
      now - mobileConnectedAt >= SESSION_INACTIVITY_TIMEOUT_MS;

    if (!expiredByActivity && !expiredLegacyMobile) {
      return false;
    }

    localStorage.removeItem("walletName");
    localStorage.removeItem("streetsync_solana_auth_user");
    localStorage.removeItem(MOBILE_SESSION_KEY);
    localStorage.removeItem(MOBILE_DAPP_KEYS_KEY);
    localStorage.removeItem(MWA_AUTH_CACHE_KEY);
    sessionStorage.removeItem(MOBILE_DAPP_KEYS_KEY);
    sessionStorage.removeItem("street_sync_temp_dapp_pubkey");
    sessionStorage.removeItem("street_sync_temp_dapp_seckey");
    sessionStorage.removeItem("mobile_wallet_type");
    clearUserActivityTimestamp();
    markSessionExpiredNotice();

    return true;
  } catch {
    return false;
  }
}
