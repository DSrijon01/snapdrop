"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { getStoredPhantomSession } from "@/lib/wallet/phantomDeeplink";
import {
  detectWalletPlatform,
  isValidSolanaAddress,
  syncWalletProfileOnLogin,
} from "@/lib/streak/streakDb";
import { broadcastStreakUpdate } from "@/lib/streak/useDailyStreak";

/**
 * Headless Phase-1 wallet capture component mounted once at the root layout.
 * Ensures every wallet login across Phantom, Solflare, Android MWA, and
 * Phantom Mobile Deeplink sessions is registered in Firestore `/wallet_profiles`
 * even if the user never opens the sidebar or mobile menu drawer.
 *
 * Free-Tier safe: short-circuits locally after 1 sync per UTC day (0 extra reads/writes).
 */
export function WalletActivityTracker() {
  const { publicKey, connected, wallet } = useWallet();
  const [mobileWalletAddress, setMobileWalletAddress] = useState<string | null>(null);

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

  const activeAddress = publicKey?.toBase58() || mobileWalletAddress;
  const adapterName = wallet?.adapter?.name || (mobileWalletAddress ? "Phantom Mobile" : null);
  const isDemo = adapterName === "Street Sync Demo";

  useEffect(() => {
    if ((!connected && !mobileWalletAddress) || isDemo) return;
    if (!isValidSolanaAddress(activeAddress)) return;

    let cancelled = false;
    syncWalletProfileOnLogin({
      walletAddress: activeAddress,
      walletProvider: adapterName,
      platform: detectWalletPlatform(),
    })
      .then((res) => {
        if (!cancelled && (res.action === "created" || res.action === "updated")) {
          broadcastStreakUpdate(activeAddress);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [activeAddress, connected, mobileWalletAddress, adapterName, isDemo]);

  return null;
}
