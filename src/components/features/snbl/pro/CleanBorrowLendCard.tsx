"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  Clock,
  Lock,
  Unlock,
  Check,
  Sparkles,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { useTheme } from "@/components/global/theme-logo/ThemeProvider";
import { useLanguage } from "@/context/LanguageContext";
import { UsdssIcon } from "@/components/common/UsdssIcon";
import { NewBankingTransaction, VaultSnapshot } from "./types";

export interface CollateralAssetOption {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  ltvBps: number; // e.g., 7500 = 75%
  liquidationThresholdBps: number;
  baseRateBps: number; // e.g., 350 = 3.5%
  badgeColor: string;
  unitLabel?: string; // e.g., "shares" for stocks
}

export interface PayoutCurrencyOption {
  code: string;
  name: string;
  symbol: string;
  /** Units of this currency per 1.00 USD (e.g. USDSS=1, EURC=0.92, JPYC=150) */
  ratePerUsd: number;
  decimals: number;
  isUsdss?: boolean;
}

export const PAYOUT_CURRENCIES: PayoutCurrencyOption[] = [
  { code: "USDSS", name: "Street Sync Dollar", symbol: "$", ratePerUsd: 1.0, decimals: 2, isUsdss: true },
  { code: "USDC", name: "USD Coin", symbol: "$", ratePerUsd: 1.0, decimals: 2 },
  { code: "EURC", name: "Euro Coin", symbol: "€", ratePerUsd: 0.92, decimals: 2 },
  { code: "GBP", name: "British Pound", symbol: "£", ratePerUsd: 0.79, decimals: 2 },
  { code: "JPYC", name: "Japanese Yen", symbol: "¥", ratePerUsd: 152.0, decimals: 0 },
];

export interface TermTimerOption {
  shortLabel: string;
  label: string;
  days: number; // 0 = flexible / open term
  rateRampBps: number;
}

export const BANKING_TERM_OPTIONS: TermTimerOption[] = [
  { shortLabel: "30d", label: "30 Days", days: 30, rateRampBps: 0 },
  { shortLabel: "60d", label: "60 Days", days: 60, rateRampBps: 40 },
  { shortLabel: "90d", label: "90 Days", days: 90, rateRampBps: 80 },
  { shortLabel: "180d", label: "180 Days", days: 180, rateRampBps: 150 },
  { shortLabel: "365d", label: "365 Days", days: 365, rateRampBps: 250 },
  { shortLabel: "Open", label: "Flexible", days: 0, rateRampBps: 300 },
];

export type DepositPrecheckResult = boolean | { ok: boolean; signature?: string };

export interface CleanBorrowLendCardProps {
  mode: "crypto" | "stocks";
  assets: CollateralAssetOption[];
  defaultAssetSymbol: string;
  initialWalletBalances: Record<string, number>;
  initialPledgedBalances: Record<string, number>;
  initialBorrowedUsd: number;
  initialPayoutBalanceUsd: number;
  initialDueDays?: number;
  /** Optional real on-chain pre-flight / transfer hook (e.g., Devnet SOL deposit + InsufficientBalanceModal) */
  onBeforeDeposit?: (
    assetSymbol: string,
    amount: number,
    available: number
  ) => Promise<DepositPrecheckResult>;
  /** Optional callback to add test balances */
  onAddTestAssets?: (
    setWalletBalances: React.Dispatch<React.SetStateAction<Record<string, number>>>,
    setPayoutWalletUsd: React.Dispatch<React.SetStateAction<number>>
  ) => void;
  /** Emits each completed borrow, repay, or collateral withdrawal to the History tab */
  onRecordTransaction?: (tx: NewBankingTransaction) => void;
  /** Keeps the parent vault overview in sync with live balances */
  onVaultSnapshotChange?: (snapshot: VaultSnapshot) => void;
  /** Optional shortcut to jump straight to the History tab */
  onOpenHistory?: () => void;
}

function formatDueDate(days: number): string {
  if (days <= 0) return "Flexible";
  const target = new Date();
  target.setDate(target.getDate() + days);
  return target.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function formatAmount(val: number, maxDecimals = 4): string {
  if (!Number.isFinite(val) || val === 0) return "0";
  if (Math.abs(val) >= 1000) {
    return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  return val.toLocaleString(undefined, { maximumFractionDigits: maxDecimals });
}

export const CleanBorrowLendCard: React.FC<CleanBorrowLendCardProps> = ({
  mode,
  assets,
  defaultAssetSymbol,
  initialWalletBalances,
  initialPledgedBalances,
  initialBorrowedUsd,
  initialPayoutBalanceUsd,
  initialDueDays = 28,
  onBeforeDeposit,
  onAddTestAssets,
  onRecordTransaction,
  onVaultSnapshotChange,
  onOpenHistory,
}) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const {
    formatFiat,
    currency: userLocaleCurrency,
    currencySymbol: userLocaleSymbol,
    rates,
  } = useLanguage();

  // Live payout currency options: USDSS + major currencies using live FX rates + user's selected locale currency
  const payoutCurrencies = useMemo<PayoutCurrencyOption[]>(() => {
    const base: PayoutCurrencyOption[] = PAYOUT_CURRENCIES.map((c) => {
      if (c.code === "EURC" && rates.EUR) return { ...c, ratePerUsd: rates.EUR };
      if (c.code === "JPYC" && rates.JPY) return { ...c, ratePerUsd: rates.JPY };
      return c;
    });

    const alreadyListed =
      userLocaleCurrency === "USD" ||
      userLocaleCurrency === "EUR" ||
      userLocaleCurrency === "JPY" ||
      base.some((c) => c.code === userLocaleCurrency);

    if (!alreadyListed && rates[userLocaleCurrency]) {
      const zeroDec =
        userLocaleCurrency === "KRW" ||
        userLocaleCurrency === "IDR" ||
        userLocaleCurrency === "IRR";
      base.push({
        code: userLocaleCurrency,
        name: "Local Currency",
        symbol: userLocaleSymbol || "$",
        ratePerUsd: rates[userLocaleCurrency],
        decimals: zeroDec ? 0 : 2,
      });
    }

    return base;
  }, [rates, userLocaleCurrency, userLocaleSymbol]);

  // Primary card action: Borrow vs Repay
  const [action, setAction] = useState<"borrow" | "repay">("borrow");

  // Asset & payout currency selection
  const [selectedAssetSymbol, setSelectedAssetSymbol] = useState<string>(defaultAssetSymbol);
  const [selectedCurrencyCode, setSelectedCurrencyCode] = useState<string>("USDSS");
  const [selectedTermIdx, setSelectedTermIdx] = useState<number>(0);

  // Dropdown visibility
  const [assetMenuOpen, setAssetMenuOpen] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);

  const assetMenuRef = useRef<HTMLDivElement>(null);
  const currencyMenuRef = useRef<HTMLDivElement>(null);

  // Balances & loan state
  const [walletBalances, setWalletBalances] = useState<Record<string, number>>(initialWalletBalances);
  const [pledgedBalances, setPledgedBalances] = useState<Record<string, number>>(initialPledgedBalances);
  const [borrowedUsd, setBorrowedUsd] = useState<number>(initialBorrowedUsd);
  const [payoutWalletUsd, setPayoutWalletUsd] = useState<number>(initialPayoutBalanceUsd);
  const [dueDate, setDueDate] = useState<Date>(() => {
    const d = new Date();
    d.setDate(d.getDate() + initialDueDays);
    return d;
  });

  // Inputs
  const [depositInput, setDepositInput] = useState<string>("");
  const [receiveInput, setReceiveInput] = useState<string>("");
  const [repayInput, setRepayInput] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (assetMenuRef.current && !assetMenuRef.current.contains(e.target as Node)) {
        setAssetMenuOpen(false);
      }
      if (currencyMenuRef.current && !currencyMenuRef.current.contains(e.target as Node)) {
        setCurrencyMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedAsset = useMemo(
    () => assets.find((a) => a.symbol === selectedAssetSymbol) || assets[0],
    [assets, selectedAssetSymbol]
  );

  const selectedCurrency = useMemo(
    () => payoutCurrencies.find((c) => c.code === selectedCurrencyCode) || payoutCurrencies[0],
    [payoutCurrencies, selectedCurrencyCode]
  );

  const selectedTerm = BANKING_TERM_OPTIONS[selectedTermIdx] || BANKING_TERM_OPTIONS[0];

  // Portfolio metrics
  const { totalCollateralUsd, maxBorrowLimitUsd } = useMemo(() => {
    let total = 0;
    let limit = 0;
    assets.forEach((a) => {
      const qty = pledgedBalances[a.symbol] || 0;
      if (qty > 0) {
        const val = qty * a.price;
        total += val;
        limit += val * (a.ltvBps / 10000);
      }
    });
    return { totalCollateralUsd: total, maxBorrowLimitUsd: limit };
  }, [assets, pledgedBalances]);

  const effectiveApr = useMemo(
    () => (selectedAsset.baseRateBps + selectedTerm.rateRampBps) / 100,
    [selectedAsset, selectedTerm]
  );

  const daysUntilDue = useMemo(() => {
    const diffMs = dueDate.getTime() - Date.now();
    return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  }, [dueDate]);

  const accruedInterestUsd = useMemo(() => {
    if (borrowedUsd <= 0) return 0;
    const termDays = selectedTerm.days || 30;
    return (borrowedUsd * (effectiveApr / 100) * termDays) / 365;
  }, [borrowedUsd, effectiveApr, selectedTerm]);

  const totalDueUsd = borrowedUsd + accruedInterestUsd;
  const totalDueInCurrency = totalDueUsd * selectedCurrency.ratePerUsd;
  const payoutBalanceInCurrency = payoutWalletUsd * selectedCurrency.ratePerUsd;

  const availableCollateralQty = walletBalances[selectedAsset.symbol] || 0;
  const existingBorrowPowerUsd = Math.max(0, maxBorrowLimitUsd - borrowedUsd);

  const parsedDeposit = parseFloat(depositInput) || 0;
  const depositValueUsd = parsedDeposit * selectedAsset.price;
  const depositBorrowPowerUsd = depositValueUsd * (selectedAsset.ltvBps / 10000);
  const totalAvailableToBorrowUsd = existingBorrowPowerUsd + depositBorrowPowerUsd;

  const parsedReceive = parseFloat(receiveInput) || 0;
  const receiveValueUsd = parsedReceive / selectedCurrency.ratePerUsd;

  const parsedRepay = parseFloat(repayInput) || 0;
  const repayValueUsd = parsedRepay / selectedCurrency.ratePerUsd;

  const ltvPercent = Math.round(selectedAsset.ltvBps / 100);
  const unitConversionInCurrency =
    selectedAsset.price * (selectedAsset.ltvBps / 10000) * selectedCurrency.ratePerUsd;

  const pledgedList = useMemo(
    () => assets.filter((a) => (pledgedBalances[a.symbol] || 0) > 0),
    [assets, pledgedBalances]
  );

  // Keep parent Transaction History / Vault overview in sync
  const onVaultSnapshotRef = useRef(onVaultSnapshotChange);
  useEffect(() => {
    onVaultSnapshotRef.current = onVaultSnapshotChange;
  }, [onVaultSnapshotChange]);

  useEffect(() => {
    onVaultSnapshotRef.current?.({
      mode,
      depositedUsd: totalCollateralUsd,
      borrowedUsd,
      availableUsd: existingBorrowPowerUsd,
      dueDays: daysUntilDue,
      pledgedItems: pledgedList.map((a) => ({
        symbol: a.symbol,
        amount: pledgedBalances[a.symbol] || 0,
        badgeColor: a.badgeColor,
      })),
    });
  }, [
    mode,
    totalCollateralUsd,
    borrowedUsd,
    existingBorrowPowerUsd,
    daysUntilDue,
    pledgedList,
    pledgedBalances,
  ]);

  // Sync Deposit -> auto-calculated Receive amount
  const handleDepositChange = (raw: string) => {
    setDepositInput(raw);
    const num = parseFloat(raw);
    if (!Number.isFinite(num) || num <= 0) {
      setReceiveInput("");
      return;
    }
    const borrowUsd = num * selectedAsset.price * (selectedAsset.ltvBps / 10000);
    const outInCur = borrowUsd * selectedCurrency.ratePerUsd;
    setReceiveInput(outInCur.toFixed(selectedCurrency.decimals));
  };

  // Sync Receive -> keep deposit as-is if user already has credit power, or allow custom borrow
  const handleReceiveChange = (raw: string) => {
    setReceiveInput(raw);
  };

  // Switching currency converts current receive/repay display cleanly
  const handleSelectCurrency = (nextCode: string) => {
    const prevRate = selectedCurrency.ratePerUsd;
    const nextCur = payoutCurrencies.find((c) => c.code === nextCode) || payoutCurrencies[0];
    setSelectedCurrencyCode(nextCode);
    setCurrencyMenuOpen(false);

    if (parsedReceive > 0) {
      const usd = parsedReceive / prevRate;
      setReceiveInput((usd * nextCur.ratePerUsd).toFixed(nextCur.decimals));
    }
    if (parsedRepay > 0) {
      const usd = parsedRepay / prevRate;
      setRepayInput((usd * nextCur.ratePerUsd).toFixed(nextCur.decimals));
    }
  };

  // Switching collateral asset recalculates receive from deposit input
  const handleSelectAsset = (symbol: string) => {
    const nextAsset = assets.find((a) => a.symbol === symbol) || assets[0];
    setSelectedAssetSymbol(symbol);
    setAssetMenuOpen(false);
    if (parsedDeposit > 0) {
      const borrowUsd = parsedDeposit * nextAsset.price * (nextAsset.ltvBps / 10000);
      setReceiveInput((borrowUsd * selectedCurrency.ratePerUsd).toFixed(selectedCurrency.decimals));
    }
  };

  // Execute unified Borrow (deposits collateral if entered + issues preferred currency)
  const handleBorrowSubmit = async () => {
    if (parsedDeposit <= 0 && parsedReceive <= 0) {
      toast.error("Enter an amount to borrow");
      return;
    }

    if (parsedDeposit > 0 && parsedDeposit > availableCollateralQty) {
      if (onBeforeDeposit) {
        await onBeforeDeposit(
          selectedAsset.symbol,
          parsedDeposit,
          availableCollateralQty
        );
      } else {
        toast.error(`Not enough ${selectedAsset.symbol} in your wallet`);
      }
      return;
    }

    const effectiveBorrowUsd =
      parsedReceive > 0 ? receiveValueUsd : depositBorrowPowerUsd;

    if (effectiveBorrowUsd > totalAvailableToBorrowUsd + 0.01) {
      toast.error("Amount exceeds your available borrow limit");
      return;
    }

    setIsSubmitting(true);
    try {
      let txSignature: string | undefined;
      if (parsedDeposit > 0 && onBeforeDeposit) {
        const result = await onBeforeDeposit(
          selectedAsset.symbol,
          parsedDeposit,
          availableCollateralQty
        );
        const ok = typeof result === "boolean" ? result : result.ok;
        if (!ok) return;
        if (typeof result === "object" && result.signature) {
          txSignature = result.signature;
        }
      }

      await new Promise((r) => setTimeout(r, 420));

      if (parsedDeposit > 0) {
        setWalletBalances((prev) => ({
          ...prev,
          [selectedAsset.symbol]: Math.max(0, (prev[selectedAsset.symbol] || 0) - parsedDeposit),
        }));
        setPledgedBalances((prev) => ({
          ...prev,
          [selectedAsset.symbol]: (prev[selectedAsset.symbol] || 0) + parsedDeposit,
        }));
      }

      if (effectiveBorrowUsd > 0) {
        setBorrowedUsd((prev) => prev + effectiveBorrowUsd);
        setPayoutWalletUsd((prev) => prev + effectiveBorrowUsd);

        if (selectedTerm.days > 0) {
          const nextDue = new Date();
          nextDue.setDate(nextDue.getDate() + selectedTerm.days);
          setDueDate(nextDue);
        }
      }

      const issuedDisplay = (effectiveBorrowUsd * selectedCurrency.ratePerUsd).toFixed(
        selectedCurrency.decimals
      );

      onRecordTransaction?.({
        category: mode,
        type: "borrow",
        title: `Borrowed ${issuedDisplay} ${selectedCurrency.code}`,
        subtitle:
          parsedDeposit > 0
            ? `Deposited ${formatAmount(parsedDeposit)} ${selectedAsset.symbol} as collateral`
            : `Drawn from existing ${mode === "crypto" ? "crypto" : "stock"} collateral`,
        amountDisplay: `+${issuedDisplay} ${selectedCurrency.code}`,
        usdValue: effectiveBorrowUsd,
        currencyCode: selectedCurrency.code,
        termLabel: `${selectedTerm.shortLabel} · ${effectiveApr.toFixed(1)}% APR`,
        dueDateLabel:
          selectedTerm.days > 0 ? `Due ${formatDueDate(selectedTerm.days)}` : "Flexible term",
        status: "Active Loan",
        txSignature,
      });

      toast.success(
        `Borrowed ${issuedDisplay} ${selectedCurrency.code}${
          selectedTerm.days > 0 ? ` · Due in ${selectedTerm.days} days` : ""
        }`
      );
      setDepositInput("");
      setReceiveInput("");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Execute Repay
  const handleRepaySubmit = async () => {
    if (borrowedUsd <= 0) {
      handleWithdrawAll();
      return;
    }

    if (parsedRepay <= 0) {
      toast.error("Enter a repayment amount");
      return;
    }

    if (repayValueUsd > payoutWalletUsd + 0.01) {
      toast.error(`Not enough ${selectedCurrency.code} balance to repay`);
      return;
    }

    setIsSubmitting(true);
    try {
      await new Promise((r) => setTimeout(r, 420));

      const actualPayUsd = Math.min(repayValueUsd, totalDueUsd);
      const paysFull = actualPayUsd >= totalDueUsd - 0.02;

      setPayoutWalletUsd((prev) => Math.max(0, prev - actualPayUsd));

      if (paysFull) {
        setBorrowedUsd(0);
        toast.success("Loan repaid in full! Your collateral is now unlocked.");
      } else {
        const interestPart = Math.min(actualPayUsd, accruedInterestUsd);
        const principalPart = Math.max(0, actualPayUsd - interestPart);
        setBorrowedUsd((prev) => Math.max(0, prev - principalPart));
        toast.success(
          `Repaid ${(actualPayUsd * selectedCurrency.ratePerUsd).toFixed(
            selectedCurrency.decimals
          )} ${selectedCurrency.code}`
        );
      }

      const repaidDisplay = (actualPayUsd * selectedCurrency.ratePerUsd).toFixed(
        selectedCurrency.decimals
      );

      onRecordTransaction?.({
        category: mode,
        type: "repay",
        title: paysFull
          ? `Repaid loan in full (${repaidDisplay} ${selectedCurrency.code})`
          : `Repaid ${repaidDisplay} ${selectedCurrency.code}`,
        subtitle: paysFull
          ? `All ${mode === "crypto" ? "crypto" : "stock"} collateral unlocked`
          : `Partial repayment applied toward balance`,
        amountDisplay: `-${repaidDisplay} ${selectedCurrency.code}`,
        usdValue: actualPayUsd,
        currencyCode: selectedCurrency.code,
        dueDateLabel: paysFull ? "Settled" : `Due in ${daysUntilDue}d`,
        status: paysFull ? "Unlocked" : "Completed",
      });
      setRepayInput("");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Withdraw unlocked collateral (only when debt === 0)
  const handleWithdrawAll = () => {
    if (borrowedUsd > 0) {
      toast.error("Repay your active loan first to unlock collateral.");
      return;
    }
    if (pledgedList.length === 0) return;

    setWalletBalances((prev) => {
      const next = { ...prev };
      pledgedList.forEach((a) => {
        next[a.symbol] = (next[a.symbol] || 0) + (pledgedBalances[a.symbol] || 0);
      });
      return next;
    });

    setPledgedBalances((prev) => {
      const cleared: Record<string, number> = {};
      Object.keys(prev).forEach((k) => {
        cleared[k] = 0;
      });
      return cleared;
    });

    const withdrawnLabels = pledgedList
      .map((a) => `${formatAmount(pledgedBalances[a.symbol] || 0)} ${a.symbol}`)
      .join(", ");

    onRecordTransaction?.({
      category: mode,
      type: "withdraw",
      title: `Withdrew ${mode === "crypto" ? "crypto" : "stock"} collateral`,
      subtitle: withdrawnLabels || "Returned collateral to wallet",
      amountDisplay: withdrawnLabels || "All collateral",
      usdValue: totalCollateralUsd,
      currencyCode: pledgedList[0]?.symbol || "USD",
      dueDateLabel: "Returned to wallet",
      status: "Unlocked",
    });
    toast.success("Collateral withdrawn back to your wallet.");
  };

  // Theme-reactive surface classes (pure crisp white in Light Mode, serene dark charcoal in Dark Mode)
  const cardSurface = isDark
    ? "bg-[#161619] border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
    : "bg-white border-neutral-200/90 shadow-[0_8px_36px_rgba(0,0,0,0.05)]";

  const wellSurface = isDark
    ? "bg-[#1e1e23] border-white/[0.07]"
    : "bg-neutral-50/90 border-neutral-200/75";

  const pillSurface = isDark
    ? "bg-[#27272e] hover:bg-[#31313a] border-white/10 text-white"
    : "bg-white hover:bg-neutral-50 border-neutral-200 text-neutral-900 shadow-xs";

  const dropdownSurface = isDark
    ? "bg-[#1c1c21] border-white/12 shadow-2xl"
    : "bg-white border-neutral-200 shadow-xl";

  const isDepositOverBalance = parsedDeposit > availableCollateralQty;
  const canBorrow =
    (parsedDeposit > 0 || parsedReceive > 0) &&
    (isDepositOverBalance
      ? Boolean(onBeforeDeposit)
      : (parsedReceive > 0 ? receiveValueUsd : depositBorrowPowerUsd) <=
        totalAvailableToBorrowUsd + 0.01);

  const canRepay =
    borrowedUsd > 0
      ? parsedRepay > 0 && repayValueUsd <= payoutWalletUsd + 0.01
      : pledgedList.length > 0;

  return (
    <div className="w-full max-w-[500px] mx-auto space-y-3">
      {/* Main Umia-Style Centered Banking Card */}
      <div className={`rounded-[28px] border p-4 sm:p-5 transition-colors ${cardSurface}`}>
        {/* Top Row: Simple Borrow / Repay Toggle + Due Timer */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div
            className={`inline-flex p-1 rounded-xl border ${
              isDark
                ? "bg-[#111114] border-white/[0.08]"
                : "bg-neutral-100/90 border-neutral-200/70"
            }`}
          >
            <button
              type="button"
              onClick={() => setAction("borrow")}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                action === "borrow"
                  ? isDark
                    ? "bg-[#25252b] text-white shadow-sm"
                    : "bg-white text-neutral-900 shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Borrow
            </button>
            <button
              type="button"
              onClick={() => setAction("repay")}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                action === "repay"
                  ? isDark
                    ? "bg-[#25252b] text-white shadow-sm"
                    : "bg-white text-neutral-900 shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>Repay</span>
              {borrowedUsd > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              )}
            </button>
          </div>

          {borrowedUsd > 0 ? (
            <button
              type="button"
              onClick={() => setAction("repay")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                isDark
                  ? "bg-white/[0.04] border-white/10 text-neutral-300 hover:bg-white/[0.08]"
                  : "bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-neutral-100"
              }`}
            >
              <Clock className="w-3 h-3 text-primary" />
              <span>Due in {daysUntilDue}d</span>
            </button>
          ) : (
            <span className="text-[11px] font-medium text-muted-foreground">
              Up to {ltvPercent}% LTV
            </span>
          )}
        </div>

        {/* BORROW FLOW */}
        {action === "borrow" ? (
          <div className="space-y-3">
            {/* Stacked Two-Well Umia Container */}
            <div className="relative space-y-2">
              {/* 1. Upper Well: Deposit Collateral */}
              <div className={`rounded-2xl border p-4 transition-colors ${wellSurface}`}>
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-2.5">
                  <span className="font-medium">
                    Deposit {mode === "crypto" ? "crypto" : "stocks"}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDepositChange(String(availableCollateralQty))}
                    className="hover:text-foreground transition-colors cursor-pointer"
                  >
                    Max:{" "}
                    <span className="font-semibold text-foreground">
                      {formatAmount(availableCollateralQty)} {selectedAsset.symbol}
                    </span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={depositInput}
                    onChange={(e) => handleDepositChange(e.target.value)}
                    placeholder="0"
                    className="w-full min-w-0 bg-transparent text-3xl font-semibold tracking-tight text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
                  />

                  {/* Asset Selector Pill */}
                  <div className="relative shrink-0" ref={assetMenuRef}>
                    <button
                      type="button"
                      onClick={() => {
                        setAssetMenuOpen((o) => !o);
                        setCurrencyMenuOpen(false);
                      }}
                      className={`inline-flex items-center gap-2 pl-2.5 pr-3 py-1.5 rounded-full border text-sm font-semibold transition-all cursor-pointer ${pillSurface}`}
                    >
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                        style={{ backgroundColor: selectedAsset.badgeColor }}
                      >
                        {selectedAsset.symbol.slice(0, 1)}
                      </span>
                      <span>{selectedAsset.symbol}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>

                    <AnimatePresence>
                      {assetMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.98 }}
                          transition={{ duration: 0.14 }}
                          className={`absolute right-0 mt-2 w-60 rounded-2xl border p-1.5 z-40 max-h-72 overflow-y-auto ${dropdownSurface}`}
                        >
                          {assets.map((asset) => {
                            const bal = walletBalances[asset.symbol] || 0;
                            const isSelected = asset.symbol === selectedAsset.symbol;
                            return (
                              <button
                                key={asset.symbol}
                                type="button"
                                onClick={() => handleSelectAsset(asset.symbol)}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                                  isSelected
                                    ? isDark
                                      ? "bg-white/10"
                                      : "bg-neutral-100"
                                    : isDark
                                    ? "hover:bg-white/[0.06]"
                                    : "hover:bg-neutral-50"
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                                    style={{ backgroundColor: asset.badgeColor }}
                                  >
                                    {asset.symbol.slice(0, 2)}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                      <span>{asset.symbol}</span>
                                      <span className="text-[10px] text-muted-foreground font-normal">
                                        {Math.round(asset.ltvBps / 100)}% LTV
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-muted-foreground truncate">
                                      {asset.name}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="text-xs font-semibold text-foreground">
                                    {formatAmount(bal)}
                                  </div>
                                  <div className="text-[10px] text-muted-foreground">
                                    {formatFiat(asset.price)}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-2.5">
                  <span>
                    {depositValueUsd > 0
                      ? formatFiat(depositValueUsd)
                      : `1 ${selectedAsset.symbol} ≈ ${formatFiat(selectedAsset.price)}`}
                  </span>
                  <span>
                    1 {selectedAsset.symbol} → {formatAmount(unitConversionInCurrency, selectedCurrency.decimals)}{" "}
                    {selectedCurrency.code}
                  </span>
                </div>
              </div>

              {/* Center Connector Badge (Umia signature divider) */}
              <div className="flex justify-center -my-4 relative z-10 pointer-events-none">
                <div
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center shadow-xs ${
                    isDark
                      ? "bg-[#161619] border-white/12 text-primary"
                      : "bg-white border-neutral-200 text-primary"
                  }`}
                >
                  <ArrowDown className="w-4 h-4" />
                </div>
              </div>

              {/* 2. Lower Well: Receive Preferred Currency */}
              <div className={`rounded-2xl border p-4 transition-colors ${wellSurface}`}>
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-2.5">
                  <span className="font-medium">You receive</span>
                  {existingBorrowPowerUsd > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setReceiveInput(
                          (totalAvailableToBorrowUsd * selectedCurrency.ratePerUsd).toFixed(
                            selectedCurrency.decimals
                          )
                        )
                      }
                      className="hover:text-foreground transition-colors cursor-pointer"
                    >
                      Limit:{" "}
                      <span className="font-semibold text-foreground">
                        {formatAmount(
                          totalAvailableToBorrowUsd * selectedCurrency.ratePerUsd,
                          selectedCurrency.decimals
                        )}{" "}
                        {selectedCurrency.code}
                      </span>
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={receiveInput}
                    onChange={(e) => handleReceiveChange(e.target.value)}
                    placeholder="0"
                    className="w-full min-w-0 bg-transparent text-3xl font-semibold tracking-tight text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
                  />

                  {/* Preferred Currency Selector Pill */}
                  <div className="relative shrink-0" ref={currencyMenuRef}>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrencyMenuOpen((o) => !o);
                        setAssetMenuOpen(false);
                      }}
                      className={`inline-flex items-center gap-2 pl-2.5 pr-3 py-1.5 rounded-full border text-sm font-semibold transition-all cursor-pointer ${pillSurface}`}
                    >
                      {selectedCurrency.isUsdss ? (
                        <UsdssIcon className="w-5 h-5 shrink-0" />
                      ) : (
                        <span className="w-5 h-5 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[11px] font-bold shrink-0">
                          {selectedCurrency.symbol}
                        </span>
                      )}
                      <span>{selectedCurrency.code}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>

                    <AnimatePresence>
                      {currencyMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.98 }}
                          transition={{ duration: 0.14 }}
                          className={`absolute right-0 mt-2 w-56 rounded-2xl border p-1.5 z-40 ${dropdownSurface}`}
                        >
                          {payoutCurrencies.map((cur) => {
                            const isSelected = cur.code === selectedCurrency.code;
                            return (
                              <button
                                key={cur.code}
                                type="button"
                                onClick={() => handleSelectCurrency(cur.code)}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                                  isSelected
                                    ? isDark
                                      ? "bg-white/10"
                                      : "bg-neutral-100"
                                    : isDark
                                    ? "hover:bg-white/[0.06]"
                                    : "hover:bg-neutral-50"
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {cur.isUsdss ? (
                                    <UsdssIcon className="w-6 h-6 shrink-0" />
                                  ) : (
                                    <span className="w-6 h-6 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                                      {cur.symbol}
                                    </span>
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-foreground">
                                      {cur.code}
                                    </div>
                                    <div className="text-[10px] text-muted-foreground truncate">
                                      {cur.name}
                                    </div>
                                  </div>
                                </div>
                                {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-2.5">
                  <span>
                    {receiveValueUsd > 0
                      ? `≈ ${formatFiat(receiveValueUsd)}`
                      : `Preferred payout (${userLocaleCurrency})`}
                  </span>
                  <span>{effectiveApr.toFixed(1)}% APR</span>
                </div>
              </div>
            </div>

            {/* 3. Simple Repayment Timer Selector */}
            <div className="pt-1 space-y-2">
              <div className="flex items-center justify-between text-xs px-0.5">
                <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Repayment timer</span>
                </span>
                <span className="text-foreground font-medium">
                  {selectedTerm.days > 0
                    ? `Due ${formatDueDate(selectedTerm.days)}`
                    : "Repay anytime"}
                  <span className="text-muted-foreground"> · {effectiveApr.toFixed(1)}% APR</span>
                </span>
              </div>

              <div className="grid grid-cols-6 gap-1.5">
                {BANKING_TERM_OPTIONS.map((term, idx) => {
                  const active = idx === selectedTermIdx;
                  return (
                    <button
                      key={term.shortLabel}
                      type="button"
                      onClick={() => setSelectedTermIdx(idx)}
                      className={`py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                        active
                          ? "bg-primary text-primary-foreground border-primary shadow-xs"
                          : isDark
                          ? "bg-[#1e1e23] text-neutral-300 border-white/[0.08] hover:border-white/20"
                          : "bg-neutral-50 text-neutral-700 border-neutral-200/80 hover:bg-neutral-100"
                      }`}
                    >
                      {term.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Primary Borrow CTA Button */}
            <button
              type="button"
              onClick={handleBorrowSubmit}
              disabled={isSubmitting || !canBorrow}
              className="w-full py-3.5 px-5 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm transition-all active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 shadow-sm mt-1"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : parsedDeposit > availableCollateralQty ? (
                `Insufficient ${selectedAsset.symbol} balance`
              ) : parsedReceive > 0 ? (
                `Borrow ${formatAmount(parsedReceive, selectedCurrency.decimals)} ${selectedCurrency.code}`
              ) : parsedDeposit > 0 ? (
                `Deposit ${formatAmount(parsedDeposit)} ${selectedAsset.symbol} & Borrow`
              ) : (
                "Enter an amount to borrow"
              )}
            </button>
          </div>
        ) : (
          /* REPAY FLOW */
          <div className="space-y-3">
            <div className="relative space-y-2">
              {/* 1. Upper Well: Repay Loan */}
              <div className={`rounded-2xl border p-4 transition-colors ${wellSurface}`}>
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-2.5">
                  <span className="font-medium">Repay loan</span>
                  <div className="flex items-center gap-2">
                    <span>
                      Bal: {formatAmount(payoutBalanceInCurrency, selectedCurrency.decimals)}{" "}
                      {selectedCurrency.code}
                    </span>
                    {borrowedUsd > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setRepayInput(totalDueInCurrency.toFixed(selectedCurrency.decimals))
                        }
                        className="px-2 py-0.5 rounded-md bg-primary/12 text-primary font-semibold hover:bg-primary/20 transition-colors cursor-pointer"
                      >
                        Pay full
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={repayInput}
                    onChange={(e) => setRepayInput(e.target.value)}
                    placeholder="0"
                    disabled={borrowedUsd <= 0}
                    className="w-full min-w-0 bg-transparent text-3xl font-semibold tracking-tight text-foreground placeholder:text-muted-foreground/40 focus:outline-none disabled:opacity-40"
                  />

                  {/* Currency Selector Pill */}
                  <div className="relative shrink-0" ref={currencyMenuRef}>
                    <button
                      type="button"
                      onClick={() => setCurrencyMenuOpen((o) => !o)}
                      className={`inline-flex items-center gap-2 pl-2.5 pr-3 py-1.5 rounded-full border text-sm font-semibold transition-all cursor-pointer ${pillSurface}`}
                    >
                      {selectedCurrency.isUsdss ? (
                        <UsdssIcon className="w-5 h-5 shrink-0" />
                      ) : (
                        <span className="w-5 h-5 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[11px] font-bold shrink-0">
                          {selectedCurrency.symbol}
                        </span>
                      )}
                      <span>{selectedCurrency.code}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>

                    <AnimatePresence>
                      {currencyMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.98 }}
                          transition={{ duration: 0.14 }}
                          className={`absolute right-0 mt-2 w-56 rounded-2xl border p-1.5 z-40 ${dropdownSurface}`}
                        >
                          {payoutCurrencies.map((cur) => {
                            const isSelected = cur.code === selectedCurrency.code;
                            return (
                              <button
                                key={cur.code}
                                type="button"
                                onClick={() => handleSelectCurrency(cur.code)}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                                  isSelected
                                    ? isDark
                                      ? "bg-white/10"
                                      : "bg-neutral-100"
                                    : isDark
                                    ? "hover:bg-white/[0.06]"
                                    : "hover:bg-neutral-50"
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {cur.isUsdss ? (
                                    <UsdssIcon className="w-6 h-6 shrink-0" />
                                  ) : (
                                    <span className="w-6 h-6 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                                      {cur.symbol}
                                    </span>
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-foreground">
                                      {cur.code}
                                    </div>
                                    <div className="text-[10px] text-muted-foreground truncate">
                                      {cur.name}
                                    </div>
                                  </div>
                                </div>
                                {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-2.5">
                  <span>
                    {borrowedUsd > 0
                      ? `Total due: ${formatAmount(totalDueInCurrency, selectedCurrency.decimals)} ${selectedCurrency.code} (incl. ${formatAmount(accruedInterestUsd * selectedCurrency.ratePerUsd, selectedCurrency.decimals)} interest)`
                      : "All settled — no balance due"}
                  </span>
                </div>
              </div>

              {/* Center Lock/Unlock Connector */}
              <div className="flex justify-center -my-4 relative z-10 pointer-events-none">
                <div
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center shadow-xs ${
                    isDark
                      ? "bg-[#161619] border-white/12"
                      : "bg-white border-neutral-200"
                  } ${borrowedUsd <= 0 ? "text-emerald-500" : "text-primary"}`}
                >
                  {borrowedUsd <= 0 ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                </div>
              </div>

              {/* 2. Lower Well: Collateral Release Preview */}
              <div className={`rounded-2xl border p-4 transition-colors ${wellSurface}`}>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-muted-foreground font-medium">
                    Deposited {mode === "crypto" ? "crypto" : "stocks"}
                  </span>
                  <span
                    className={`text-[11px] font-semibold ${
                      borrowedUsd <= 0 ? "text-emerald-600" : "text-muted-foreground"
                    }`}
                  >
                    {borrowedUsd <= 0
                      ? pledgedList.length > 0
                        ? "Unlocked · Ready to withdraw"
                        : "Empty"
                      : `Locked · Due in ${daysUntilDue}d`}
                  </span>
                </div>

                {pledgedList.length > 0 ? (
                  <div className="space-y-1.5">
                    <div className="text-lg font-semibold text-foreground">
                      {formatFiat(totalCollateralUsd)}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {pledgedList.map((a) => (
                        <span
                          key={a.symbol}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                            isDark
                              ? "bg-[#27272e] border-white/10 text-neutral-200"
                              : "bg-white border-neutral-200 text-neutral-800"
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: a.badgeColor }}
                          />
                          <span>
                            {formatAmount(pledgedBalances[a.symbol] || 0)} {a.symbol}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No collateral deposited yet.</p>
                )}
              </div>
            </div>

            {/* Primary Repay / Withdraw CTA */}
            <button
              type="button"
              onClick={handleRepaySubmit}
              disabled={isSubmitting || !canRepay}
              className="w-full py-3.5 px-5 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm transition-all active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : borrowedUsd > 0 ? (
                parsedRepay > 0 ? (
                  repayValueUsd >= totalDueUsd - 0.02 ? (
                    `Repay & Unlock Collateral`
                  ) : (
                    `Repay ${formatAmount(parsedRepay, selectedCurrency.decimals)} ${selectedCurrency.code}`
                  )
                ) : (
                  "Enter amount to repay"
                )
              ) : pledgedList.length > 0 ? (
                "Withdraw Unlocked Collateral"
              ) : (
                "No active loan"
              )}
            </button>
          </div>
        )}
      </div>

      {/* Minimal Footer Actions Strip (No bulky bottom drawer) */}
      {(onOpenHistory || onAddTestAssets) && (
        <div className="flex items-center justify-between px-2 pt-1 text-xs">
          {onOpenHistory ? (
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground font-medium transition-colors cursor-pointer"
            >
              <span>View transaction history</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span />
          )}

          {onAddTestAssets && (
            <button
              type="button"
              onClick={() => onAddTestAssets(setWalletBalances, setPayoutWalletUsd)}
              className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary font-medium transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span>Test funds</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
