"use client";

import React, { useMemo, useCallback } from "react";
import toast from "react-hot-toast";
import {
  CleanBorrowLendCard,
  CollateralAssetOption,
} from "../CleanBorrowLendCard";
import { NewBankingTransaction, VaultSnapshot } from "../types";

export interface StockLendingDashboardProps {
  onRecordTransaction?: (tx: NewBankingTransaction) => void;
  onVaultSnapshotChange?: (snapshot: VaultSnapshot) => void;
  onOpenHistory?: () => void;
}

// Preserved stock exports for compatibility
export interface StockAsset {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  ltvBps: number;
  liquidationThresholdBps: number;
  borrowAprBps: number;
  category: "MegaCap" | "Tech" | "EV" | "Fintech";
}

export const SUPPORTED_STOCKS: Record<string, StockAsset> = {
  NVDA: {
    symbol: "NVDA",
    name: "NVIDIA Corp.",
    price: 128.4,
    change24h: 3.42,
    ltvBps: 6500,
    liquidationThresholdBps: 7500,
    borrowAprBps: 485,
    category: "Tech",
  },
  AAPL: {
    symbol: "AAPL",
    name: "Apple Inc.",
    price: 173.5,
    change24h: 1.15,
    ltvBps: 7000,
    liquidationThresholdBps: 8000,
    borrowAprBps: 420,
    category: "MegaCap",
  },
  TSLA: {
    symbol: "TSLA",
    name: "Tesla Inc.",
    price: 218.2,
    change24h: -2.35,
    ltvBps: 6000,
    liquidationThresholdBps: 7000,
    borrowAprBps: 540,
    category: "EV",
  },
  AMZN: {
    symbol: "AMZN",
    name: "Amazon.com Inc.",
    price: 178.1,
    change24h: 1.84,
    ltvBps: 6500,
    liquidationThresholdBps: 7500,
    borrowAprBps: 460,
    category: "MegaCap",
  },
  COIN: {
    symbol: "COIN",
    name: "Coinbase Global",
    price: 224.5,
    change24h: 5.12,
    ltvBps: 5500,
    liquidationThresholdBps: 6500,
    borrowAprBps: 620,
    category: "Fintech",
  },
};

const STOCK_BADGE_COLORS: Record<string, string> = {
  NVDA: "#76B900",
  AAPL: "#111827",
  TSLA: "#CC0000",
  AMZN: "#FF9900",
  COIN: "#0052FF",
};

export function StockLendingDashboard({
  onRecordTransaction,
  onVaultSnapshotChange,
  onOpenHistory,
}: StockLendingDashboardProps = {}) {
  const assets = useMemo<CollateralAssetOption[]>(
    () =>
      Object.values(SUPPORTED_STOCKS).map((s) => ({
        symbol: s.symbol,
        name: s.name,
        price: s.price,
        change24h: s.change24h,
        ltvBps: s.ltvBps,
        liquidationThresholdBps: s.liquidationThresholdBps,
        baseRateBps: s.borrowAprBps,
        badgeColor: STOCK_BADGE_COLORS[s.symbol] || "#2081e2",
        unitLabel: "shares",
      })),
    []
  );

  const handleAddTestAssets = useCallback(
    (
      setWalletBalances: React.Dispatch<React.SetStateAction<Record<string, number>>>,
      setPayoutWalletUsd: React.Dispatch<React.SetStateAction<number>>
    ) => {
      setWalletBalances((prev) => ({
        ...prev,
        NVDA: (prev.NVDA || 0) + 10,
        AAPL: (prev.AAPL || 0) + 10,
        TSLA: (prev.TSLA || 0) + 5,
        AMZN: (prev.AMZN || 0) + 5,
        COIN: (prev.COIN || 0) + 5,
      }));
      setPayoutWalletUsd((prev) => prev + 2500);
      toast.success("Test stock shares & stablecoins added");
    },
    []
  );

  return (
    <CleanBorrowLendCard
      mode="stocks"
      assets={assets}
      defaultAssetSymbol="NVDA"
      initialWalletBalances={{
        NVDA: 15,
        AAPL: 25,
        TSLA: 10,
        AMZN: 12,
        COIN: 8,
      }}
      initialPledgedBalances={{
        NVDA: 10,
        AAPL: 5,
        TSLA: 0,
        AMZN: 0,
        COIN: 0,
      }}
      initialBorrowedUsd={1450}
      initialPayoutBalanceUsd={2500}
      initialDueDays={30}
      onAddTestAssets={handleAddTestAssets}
      onRecordTransaction={onRecordTransaction}
      onVaultSnapshotChange={onVaultSnapshotChange}
      onOpenHistory={onOpenHistory}
    />
  );
}
