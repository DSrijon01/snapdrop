"use client";

import React, { useState, useCallback, useSyncExternalStore } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useSubscription } from "@/context/SubscriptionContext";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldAlert, Sparkles, CheckCircle2 } from "lucide-react";
import { SubscriptionBadge } from "@/components/global/subscription/SubscriptionCountdown";
import { ProBackButton } from "@/components/global/subscription/ProBackButton";
import { SSLoader } from "@/components/global/theme-logo/SSLoader";
import { useTheme } from "@/components/global/theme-logo/ThemeProvider";
import { LendingBorrowingDashboard } from "./bnl";
import { StockLendingDashboard } from "./sbl";
import { TransactionHistoryView } from "./TransactionHistoryView";
import {
  BankingTransaction,
  NewBankingTransaction,
  VaultSnapshot,
  createInitialBankingTransactions,
} from "./types";

const emptySubscribe = () => () => {};

const HISTORY_STORAGE_PREFIX = "streetsync_snbl_pro_tx_history_v1_";

function loadStoredTransactions(storageKey: string): BankingTransaction[] {
  if (typeof window === "undefined") return createInitialBankingTransactions();
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return createInitialBankingTransactions();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as BankingTransaction[];
    }
  } catch {
    // Fallback to initial entries
  }
  return createInitialBankingTransactions();
}

const DEFAULT_CRYPTO_VAULT: VaultSnapshot = {
  mode: "crypto",
  depositedUsd: 13805.5,
  borrowedUsd: 4200,
  availableUsd: 6154.13,
  dueDays: 28,
  pledgedItems: [
    { symbol: "SOL", amount: 10, badgeColor: "#14F195" },
    { symbol: "BTC", amount: 0.15, badgeColor: "#F7931A" },
    { symbol: "ETH", amount: 1, badgeColor: "#627EEA" },
  ],
};

const DEFAULT_STOCKS_VAULT: VaultSnapshot = {
  mode: "stocks",
  depositedUsd: 2151.5,
  borrowedUsd: 1450,
  availableUsd: 0,
  dueDays: 30,
  pledgedItems: [
    { symbol: "NVDA", amount: 10, badgeColor: "#76B900" },
    { symbol: "AAPL", amount: 5, badgeColor: "#111827" },
  ],
};

interface SnblProWorkspaceProps {
  storageKey: string;
  isDark: boolean;
}

function SnblProWorkspace({ storageKey, isDark }: SnblProWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<"crypto" | "stocks" | "history">("crypto");
  const [transactions, setTransactions] = useState<BankingTransaction[]>(() =>
    loadStoredTransactions(storageKey)
  );
  const [cryptoVault, setCryptoVault] = useState<VaultSnapshot>(DEFAULT_CRYPTO_VAULT);
  const [stocksVault, setStocksVault] = useState<VaultSnapshot>(DEFAULT_STOCKS_VAULT);

  const handleRecordTransaction = useCallback(
    (entry: NewBankingTransaction) => {
      const created: BankingTransaction = {
        ...entry,
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
      };
      setTransactions((prev) => {
        const next = [created, ...prev].slice(0, 60);
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey]
  );

  const handleOpenHistory = useCallback(() => {
    setActiveTab("history");
  }, []);

  const headingCopy =
    activeTab === "crypto"
      ? {
          title: "Borrow with Crypto",
          subtitle: "Deposit crypto collateral and receive USDSS or your preferred currency.",
        }
      : activeTab === "stocks"
      ? {
          title: "Borrow with Stocks",
          subtitle: "Deposit stock collateral and receive USDSS or your preferred currency.",
        }
      : {
          title: "Transaction History",
          subtitle: "Review your past borrows, repayments, and deposited collateral.",
        };

  return (
    <motion.div
      key="authorized"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full flex flex-col items-center space-y-6"
    >
      {/* Calm Centered Title */}
      <div className="text-center space-y-1.5 max-w-lg">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          {headingCopy.title}
        </h1>
        <p className="text-sm text-muted-foreground">{headingCopy.subtitle}</p>
      </div>

      {/* Clean Segmented Switcher: Crypto | Stocks | History */}
      <div
        className={`inline-flex p-1 rounded-2xl border ${
          isDark
            ? "bg-[#161619] border-white/10"
            : "bg-neutral-100/90 border-neutral-200/80"
        }`}
      >
        <button
          type="button"
          onClick={() => setActiveTab("crypto")}
          className={`px-5 sm:px-6 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === "crypto"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Crypto
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("stocks")}
          className={`px-5 sm:px-6 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === "stocks"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Stocks
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`px-5 sm:px-6 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
            activeTab === "history"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>History</span>
          {transactions.length > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                activeTab === "history"
                  ? "bg-white/20 text-white"
                  : isDark
                  ? "bg-white/10 text-neutral-300"
                  : "bg-neutral-200/80 text-neutral-700"
              }`}
            >
              {transactions.length}
            </span>
          )}
        </button>
      </div>

      {/* Active Banking Module (Keep Crypto & Stocks mounted so balances persist across tabs) */}
      <div className="w-full">
        <div className={activeTab === "crypto" ? "block" : "hidden"}>
          <LendingBorrowingDashboard
            onRecordTransaction={handleRecordTransaction}
            onVaultSnapshotChange={setCryptoVault}
            onOpenHistory={handleOpenHistory}
          />
        </div>

        <div className={activeTab === "stocks" ? "block" : "hidden"}>
          <StockLendingDashboard
            onRecordTransaction={handleRecordTransaction}
            onVaultSnapshotChange={setStocksVault}
            onOpenHistory={handleOpenHistory}
          />
        </div>

        {activeTab === "history" && (
          <TransactionHistoryView
            transactions={transactions}
            cryptoVault={cryptoVault}
            stocksVault={stocksVault}
            onStartBorrowing={(tab) => setActiveTab(tab)}
          />
        )}
      </div>
    </motion.div>
  );
}

export function SnblPro() {
  const { publicKey } = useWallet();
  const { subscriptions, hasAccess, openSubscriptionModal, loading } = useSubscription();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [devAccessOverride, setDevAccessOverride] = useState(false);

  if (!isMounted || loading) {
    return (
      <div
        className={`flex min-h-[65dvh] h-full w-full items-center justify-center ${
          isDark ? "bg-[#121212]" : "bg-white"
        }`}
      >
        <SSLoader mode="auto" size={110} label />
      </div>
    );
  }

  const access = devAccessOverride || hasAccess("snbl");
  const snblSub = subscriptions["snbl"];
  const storageKey = `${HISTORY_STORAGE_PREFIX}${publicKey?.toBase58() || "default"}`;

  return (
    <div
      className={`min-h-full text-foreground -mb-20 md:mb-0 pb-28 md:pb-16 flex flex-col transition-colors ${
        isDark ? "bg-[#121212]" : "bg-white"
      }`}
    >
      {/* Minimal Top Bar: Unified Back to Layer 1 on Left, Subscription Status Pill on Top-Right */}
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-2 flex items-center justify-between gap-3">
        <ProBackButton href="/snbl" label="Back to Staking" mobileLabel="Staking" />

        {/* Top-Right Compact Subscription Status Pill */}
        <div className="flex items-center gap-2">
          {snblSub?.isSubscribed && !snblSub?.isCancelled ? (
            <SubscriptionBadge
              expiresAt={snblSub.expiresAt}
              isCancelled={snblSub.isCancelled}
              onClick={() => openSubscriptionModal("snbl")}
              className="!rounded-full cursor-pointer"
            />
          ) : (
            <button
              type="button"
              onClick={() => openSubscriptionModal("snbl")}
              className="px-3 py-1.5 rounded-full bg-primary/10 hover:bg-primary/15 text-primary border border-primary/25 text-xs font-semibold transition-colors cursor-pointer"
            >
              Manage Pro
            </button>
          )}
        </div>
      </header>

      {/* Main Centered Banking Area */}
      <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-8 pb-10 flex-1 flex flex-col items-center">
        <AnimatePresence mode="wait">
          {!access ? (
            /* LOCKED SCREEN */
            <motion.div
              key="locked"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className={`w-full max-w-md mt-8 rounded-[28px] border p-7 text-center ${
                isDark
                  ? "bg-[#161619] border-white/10 shadow-2xl"
                  : "bg-white border-neutral-200 shadow-[0_8px_36px_rgba(0,0,0,0.06)]"
              }`}
            >
              <div className="w-12 h-12 bg-primary/10 border border-primary/20 rounded-2xl flex items-center justify-center text-primary mx-auto mb-4">
                <ShieldAlert size={24} />
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Street Sync Pro Banking
              </h1>
              <p className="text-sm text-muted-foreground mt-1.5 mb-6">
                Unlock instant borrowing against your crypto and stock holdings.
              </p>

              <div
                className={`rounded-2xl border p-4 mb-6 text-left space-y-2.5 text-xs ${
                  isDark
                    ? "bg-[#1e1e23] border-white/[0.08]"
                    : "bg-neutral-50 border-neutral-200/80"
                }`}
              >
                <div className="flex items-center gap-2 text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                  <span>Borrow USDSS or preferred currencies against crypto</span>
                </div>
                <div className="flex items-center gap-2 text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                  <span>Borrow against tokenized stocks with flexible terms</span>
                </div>
                <div className="flex items-center gap-2 text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                  <span>Simple repay &amp; instant collateral release</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => openSubscriptionModal("snbl")}
                  className="w-full py-3.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-2xl font-semibold text-sm transition-all cursor-pointer shadow-sm"
                >
                  Unlock Pro Access
                </button>
                <button
                  type="button"
                  onClick={() => setDevAccessOverride(true)}
                  className={`w-full py-3 rounded-2xl border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    isDark
                      ? "bg-[#1e1e23] border-white/10 text-neutral-300 hover:bg-white/[0.06]"
                      : "bg-neutral-50 border-neutral-200 text-neutral-700 hover:bg-neutral-100"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  <span>Preview Banking Interface</span>
                </button>
              </div>
            </motion.div>
          ) : (
            <SnblProWorkspace
              key={storageKey}
              storageKey={storageKey}
              isDark={isDark}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
