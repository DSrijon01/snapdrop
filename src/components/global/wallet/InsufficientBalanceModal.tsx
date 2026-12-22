"use client";

import React, { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  Copy,
  Droplets,
  ExternalLink,
  Loader2,
  Wallet,
  X,
} from "lucide-react";
import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import toast from "react-hot-toast";
import {
  BACKUP_FAUCET_URL,
  DEVNET_FAUCET_URL,
  INSUFFICIENT_BALANCE_EVENT,
  InsufficientBalancePayload,
  consumeQueuedInsufficientBalanceModal,
} from "@/utils/balanceCheck";
import { useTheme } from "@/components/global/theme-logo/ThemeProvider";
import { useLanguage } from "@/context/LanguageContext";
import { getStoredPhantomSession } from "@/lib/wallet/phantomDeeplink";

function shortAddr(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

function getPersistedAuthWalletAddress(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("streetsync_solana_auth_user");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed?.walletAddress === "string" ? parsed.walletAddress : null;
  } catch {
    return null;
  }
}

async function copyTextReliably(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to textarea fallback for mobile in-app WebViews / HTTP contexts
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function InsufficientBalanceModal() {
  const pathname = usePathname();
  const { publicKey, wallet } = useWallet();
  const { connection: contextConnection } = useConnection();
  const { theme } = useTheme();
  const { formatSolFiat } = useLanguage();
  const isDark = theme === "dark";

  const [mounted, setMounted] = useState(false);
  const [payload, setPayload] = useState<InsufficientBalancePayload | null>(null);
  const [liveBalance, setLiveBalance] = useState<number | null>(null);
  const [isLoadingBalance, setIsLoadingBalance] = useState(false);
  const [isAirdropping, setIsAirdropping] = useState(false);
  const [airdropResult, setAirdropResult] = useState<"idle" | "success" | "rate_limited">("idle");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const closeModal = useCallback(() => {
    setPayload(null);
    setAirdropResult("idle");
    setIsAirdropping(false);
  }, []);

  // Resolve connected public key across ALL adapters:
  // Desktop Phantom/Solflare/Coinbase/Trust/Wallet Standard, Android MWA,
  // Mobile Phantom/Solflare universal-link sessions, and persisted auth cache.
  const resolveActivePubkey = useCallback(
    (incoming?: InsufficientBalancePayload | null): PublicKey | null => {
      if (incoming?.publicKey) return incoming.publicKey;
      if (publicKey) return publicKey;
      const addrStr =
        incoming?.walletAddress ||
        getStoredPhantomSession()?.publicKey ||
        getPersistedAuthWalletAddress();
      if (addrStr) {
        try {
          return new PublicKey(addrStr);
        } catch {
          return null;
        }
      }
      return null;
    },
    [publicKey]
  );

  const openWithPayload = useCallback(
    (detail: InsufficientBalancePayload) => {
      setPayload(detail);
      setAirdropResult("idle");
      setCopied(false);

      if (typeof detail.currentBalance === "number" && Number.isFinite(detail.currentBalance)) {
        setLiveBalance(detail.currentBalance);
        setIsLoadingBalance(false);
      } else {
        setLiveBalance(null);
        const pk = resolveActivePubkey(detail);
        const conn = detail.connection || contextConnection;
        if (pk && conn) {
          setIsLoadingBalance(true);
          conn
            .getBalance(pk, "confirmed")
            .then((lamports) => setLiveBalance(lamports / LAMPORTS_PER_SOL))
            .catch(() => {})
            .finally(() => setIsLoadingBalance(false));
        }
      }
    },
    [contextConnection, resolveActivePubkey]
  );

  // Listen for global insufficient balance events from anywhere in the app
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleOpen = (e: Event) => {
      const detail = (e as CustomEvent<InsufficientBalancePayload>).detail || {};
      openWithPayload(detail);
    };

    const handleCloseAll = () => {
      closeModal();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };

    window.addEventListener(INSUFFICIENT_BALANCE_EVENT, handleOpen);
    window.addEventListener("street_sync_close_all_modals", handleCloseAll);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener(INSUFFICIENT_BALANCE_EVENT, handleOpen);
      window.removeEventListener("street_sync_close_all_modals", handleCloseAll);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openWithPayload, closeModal]);

  // Flush any queued modal triggered during a mobile deeplink /callback redirect
  useEffect(() => {
    if (!mounted || pathname === "/callback") return;
    const queued = consumeQueuedInsufficientBalanceModal();
    if (queued) {
      openWithPayload(queued);
    }
  }, [mounted, pathname, openWithPayload]);

  // Lock background scroll while modal is open (prevents iOS/Android background rubber-banding)
  useEffect(() => {
    if (!payload || typeof document === "undefined") return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [payload]);

  const activePubkey = resolveActivePubkey(payload);
  const walletAddress = activePubkey?.toBase58() || payload?.walletAddress || null;
  const activeConnection = payload?.connection || contextConnection;
  const mobileSession = mounted ? getStoredPhantomSession() : null;
  const connectedWalletLabel =
    wallet?.adapter?.name ||
    (mobileSession?.walletType === "solflare"
      ? "Solflare"
      : mobileSession?.publicKey
      ? "Phantom"
      : null);
  const asset = payload?.asset || "SOL";
  const requiredAmount =
    typeof payload?.requiredAmount === "number" && Number.isFinite(payload.requiredAmount)
      ? payload.requiredAmount
      : null;
  const shortfall =
    requiredAmount !== null && liveBalance !== null
      ? Math.max(0, requiredAmount - liveBalance)
      : null;

  const handleCopyAddress = async () => {
    if (!walletAddress) return;
    const ok = await copyTextReliably(walletAddress);
    if (!ok) {
      toast.error("Unable to copy automatically — please copy your address from the wallet bar.");
      return;
    }
    setCopied(true);
    toast.success("Wallet address copied — paste it in the Devnet Faucet!", {
      id: "insufficient-copy-toast",
      icon: (
        <span
          aria-hidden="true"
          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
            isDark
              ? "bg-[#2081e2]/15 border-[#2081e2]/45 text-[#2081e2]"
              : "bg-[#DA291C]/12 border-[#DA291C]/35 text-[#DA291C]"
          }`}
        >
          <Wallet className="w-3.5 h-3.5" />
        </span>
      ),
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleQuickAirdrop = async () => {
    if (!activePubkey || !activeConnection || isAirdropping) return;
    setIsAirdropping(true);
    setAirdropResult("idle");

    try {
      const sig = await activeConnection.requestAirdrop(activePubkey, LAMPORTS_PER_SOL);
      await activeConnection.confirmTransaction(sig, "confirmed");

      const updatedLamports = await activeConnection.getBalance(activePubkey, "confirmed");
      setLiveBalance(updatedLamports / LAMPORTS_PER_SOL);
      setAirdropResult("success");
      toast.success("1 Devnet SOL airdropped to your wallet!");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("storage"));
      }
      if (payload?.onSuccess) {
        payload.onSuccess();
      }
    } catch (err) {
      console.warn("[InsufficientBalanceModal] Quick RPC airdrop rate-limited:", err);
      setAirdropResult("rate_limited");
    } finally {
      setIsAirdropping(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {payload && (
        <motion.div
          key="insufficient-balance-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={closeModal}
          className="fixed inset-0 z-[100050] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="insufficient-balance-title"
        >
          <motion.div
            key="insufficient-balance-card"
            initial={{ opacity: 0, y: 32, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-card border-t sm:border border-border shadow-2xl overflow-hidden text-foreground max-h-[92dvh] sm:max-h-[90dvh] flex flex-col"
          >
            {/* Top Brand Accent Bar */}
            <div
              className={`h-1.5 w-full shrink-0 ${
                isDark
                  ? "bg-gradient-to-r from-[#2081e2] via-[#38bdf8] to-[#1d4ed8]"
                  : "bg-gradient-to-r from-[#DA291C] via-[#ef4444] to-[#b91c1c]"
              }`}
            />

            {/* Mobile bottom-sheet pull handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 shrink-0">
              <div className="w-11 h-1.5 rounded-full bg-muted-foreground/30" />
            </div>

            <div
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pt-3.5 sm:p-6 space-y-4"
              style={{ paddingBottom: "max(22px, env(safe-area-inset-bottom, 22px))" }}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
                      isDark
                        ? "bg-[#2081e2]/15 border-[#2081e2]/40 text-[#60a5fa]"
                        : "bg-[#DA291C]/12 border-[#DA291C]/35 text-[#DA291C]"
                    }`}
                  >
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="insufficient-balance-title"
                      className="text-base sm:text-lg font-black font-display uppercase tracking-tight text-foreground leading-tight"
                    >
                      Insufficient {asset} Balance
                    </h2>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-muted border border-border text-muted-foreground font-bold">
                        Solana Devnet
                      </span>
                      {connectedWalletLabel && (
                        <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-muted/60 border border-border/70 text-muted-foreground font-semibold">
                          {connectedWalletLabel}
                        </span>
                      )}
                      {payload.actionLabel && (
                        <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground truncate">
                          • {payload.actionLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close insufficient balance popup"
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer touch-manipulation shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Description */}
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                This transaction couldn&apos;t go through because your wallet doesn&apos;t have enough{" "}
                <span className="font-bold text-foreground">Devnet {asset}</span> to cover the amount and network gas fees.
              </p>

              {/* Balance Breakdown Box */}
              <div className="rounded-2xl bg-muted/45 border border-border/80 p-3.5 space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground uppercase text-[11px]">Your Balance</span>
                  <span className="font-bold text-foreground text-right">
                    {isLoadingBalance ? (
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <Loader2 className="w-3 h-3 animate-spin" /> Checking...
                      </span>
                    ) : liveBalance !== null ? (
                      <>
                        <span className={requiredAmount !== null && liveBalance < requiredAmount ? "text-destructive" : "text-emerald-500"}>
                          {liveBalance.toFixed(4)} {asset}
                        </span>
                        {asset === "SOL" && formatSolFiat(liveBalance) && (
                          <span className="text-[10px] text-muted-foreground ml-1.5">
                            ({formatSolFiat(liveBalance)})
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-muted-foreground">-- {asset}</span>
                    )}
                  </span>
                </div>

                {requiredAmount !== null && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground uppercase text-[11px]">Required (+ Gas)</span>
                    <span className="font-bold text-foreground">
                      {requiredAmount.toFixed(4)} {asset}
                    </span>
                  </div>
                )}

                {shortfall !== null && shortfall > 0 && (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
                    <span className="text-muted-foreground uppercase text-[11px] font-bold">Needed to Proceed</span>
                    <span
                      className={`font-black ${
                        isDark ? "text-[#60a5fa]" : "text-[#DA291C]"
                      }`}
                    >
                      +{shortfall.toFixed(4)} {asset}
                    </span>
                  </div>
                )}
              </div>

              {/* Wallet Address Quick-Copy Strip */}
              {walletAddress && (
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-background border border-border/70">
                  <div className="flex items-center gap-2 min-w-0">
                    <Wallet
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isDark ? "text-[#2081e2]" : "text-[#DA291C]"
                      }`}
                    />
                    <span className="text-[11px] font-mono text-muted-foreground truncate">
                      {shortAddr(walletAddress)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-lg bg-muted hover:bg-muted/80 text-[10px] font-mono font-bold uppercase tracking-wider text-foreground transition-colors cursor-pointer touch-manipulation shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-500" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Address</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Status Banner for Quick Airdrop */}
              {airdropResult === "success" && (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/35 px-3.5 py-2.5 text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>+1.0000 Devnet SOL added! You can retry your transaction now.</span>
                </div>
              )}

              {airdropResult === "rate_limited" && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/35 px-3.5 py-2.5 text-[11px] font-mono text-amber-700 dark:text-amber-300 leading-relaxed">
                  Public RPC airdrop is rate-limited right now. Copy your address above and claim free Devnet SOL on{" "}
                  <a
                    href={DEVNET_FAUCET_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-bold"
                  >
                    faucet.solana.com
                  </a>{" "}
                  or{" "}
                  <a
                    href={BACKUP_FAUCET_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-bold"
                  >
                    solfaucet.com
                  </a>
                  .
                </div>
              )}

              {/* Action Buttons — Redirect to Devnet SOL Airdrop Section */}
              <div className="space-y-2.5 pt-1">
                <a
                  href={DEVNET_FAUCET_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[48px] py-3.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-display uppercase tracking-wider font-black text-xs sm:text-sm rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/25 cursor-pointer touch-manipulation"
                >
                  <Droplets className="w-4 h-4 shrink-0" />
                  <span>Get Devnet SOL Airdrop</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activePubkey && (
                    <button
                      type="button"
                      onClick={handleQuickAirdrop}
                      disabled={isAirdropping}
                      className="w-full min-h-[44px] py-2.5 px-3 bg-muted hover:bg-muted/80 text-foreground border border-border font-mono uppercase tracking-wider font-bold text-[11px] rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation disabled:opacity-60"
                    >
                      {isAirdropping ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Requesting...</span>
                        </>
                      ) : (
                        <>
                          <Droplets className="w-3.5 h-3.5 text-primary" />
                          <span>Quick +1 SOL</span>
                        </>
                      )}
                    </button>
                  )}

                  <a
                    href={BACKUP_FAUCET_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full min-h-[44px] py-2.5 px-3 bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground border border-border/80 font-mono uppercase tracking-wider font-bold text-[11px] rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation ${
                      !activePubkey ? "sm:col-span-2" : ""
                    }`}
                  >
                    <span>SolFaucet Backup</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
