"use client";

import React, { useMemo, useCallback } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, Transaction, SystemProgram } from "@solana/web3.js";
import toast from "react-hot-toast";
import { useCbl } from "@/hooks/useCbl";
import {
  openInsufficientBalanceModal,
  handlePossibleInsufficientBalanceError,
} from "@/utils/balanceCheck";
import {
  CleanBorrowLendCard,
  CollateralAssetOption,
  BANKING_TERM_OPTIONS,
  DepositPrecheckResult,
} from "../CleanBorrowLendCard";
import { NewBankingTransaction, VaultSnapshot } from "../types";

export interface LendingBorrowingDashboardProps {
  onRecordTransaction?: (tx: NewBankingTransaction) => void;
  onVaultSnapshotChange?: (snapshot: VaultSnapshot) => void;
  onOpenHistory?: () => void;
}

// Preserved asset & term exports for compatibility
export interface CryptoAsset {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  ltvBps: number;
  liquidationThresholdBps: number;
  baseRateBps: number;
  category: "Crypto" | "FX";
  decimals: number;
}

export const ESTABLISHED_CRYPTO_ASSETS: Record<string, CryptoAsset> = {
  SOL: {
    symbol: "SOL",
    name: "Solana",
    price: 152.8,
    change24h: 4.35,
    ltvBps: 7500,
    liquidationThresholdBps: 8500,
    baseRateBps: 350,
    category: "Crypto",
    decimals: 9,
  },
  BTC: {
    symbol: "BTC",
    name: "Bitcoin",
    price: 64250.0,
    change24h: 2.14,
    ltvBps: 7500,
    liquidationThresholdBps: 8500,
    baseRateBps: 340,
    category: "Crypto",
    decimals: 8,
  },
  ETH: {
    symbol: "ETH",
    name: "Ethereum",
    price: 2640.0,
    change24h: 1.85,
    ltvBps: 7500,
    liquidationThresholdBps: 8500,
    baseRateBps: 360,
    category: "Crypto",
    decimals: 8,
  },
  BNB: {
    symbol: "BNB",
    name: "BNB",
    price: 582.4,
    change24h: 0.85,
    ltvBps: 7000,
    liquidationThresholdBps: 8000,
    baseRateBps: 390,
    category: "Crypto",
    decimals: 8,
  },
  BCH: {
    symbol: "BCH",
    name: "Bitcoin Cash",
    price: 345.2,
    change24h: -1.2,
    ltvBps: 6000,
    liquidationThresholdBps: 7000,
    baseRateBps: 450,
    category: "Crypto",
    decimals: 8,
  },
  LTC: {
    symbol: "LTC",
    name: "Litecoin",
    price: 68.5,
    change24h: 0.42,
    ltvBps: 6500,
    liquidationThresholdBps: 7500,
    baseRateBps: 420,
    category: "Crypto",
    decimals: 8,
  },
};

export interface LoanTermOption {
  label: string;
  days: number;
  rateRampBps: number;
}

export const LOAN_TERMS: LoanTermOption[] = BANKING_TERM_OPTIONS.map((t) => ({
  label: t.label,
  days: t.days,
  rateRampBps: t.rateRampBps,
}));

const CRYPTO_BADGE_COLORS: Record<string, string> = {
  SOL: "#14F195",
  BTC: "#F7931A",
  ETH: "#627EEA",
  BNB: "#F3BA2F",
  BCH: "#0AC18E",
  LTC: "#345D9D",
};

export function LendingBorrowingDashboard({
  onRecordTransaction,
  onVaultSnapshotChange,
  onOpenHistory,
}: LendingBorrowingDashboardProps = {}) {
  const { connected, publicKey, sendTransaction } = useWallet();
  const { connection } = useConnection();
  const { marketPda } = useCbl();

  const assets = useMemo<CollateralAssetOption[]>(
    () =>
      Object.values(ESTABLISHED_CRYPTO_ASSETS).map((a) => ({
        symbol: a.symbol,
        name: a.name,
        price: a.price,
        change24h: a.change24h,
        ltvBps: a.ltvBps,
        liquidationThresholdBps: a.liquidationThresholdBps,
        baseRateBps: a.baseRateBps,
        badgeColor: CRYPTO_BADGE_COLORS[a.symbol] || "#DA291C",
      })),
    []
  );

  const handleBeforeDeposit = useCallback(
    async (
      assetSymbol: string,
      amount: number,
      available: number
    ): Promise<DepositPrecheckResult> => {
      if (amount > available) {
        if (assetSymbol === "SOL") {
          openInsufficientBalanceModal({
            publicKey,
            walletAddress: publicKey?.toBase58() || null,
            currentBalance: available,
            requiredAmount: amount,
            connection,
            actionLabel: "SOL Collateral Deposit",
          });
        } else {
          toast.error(`Insufficient ${assetSymbol} balance`);
        }
        return false;
      }

      // Optional Devnet micro-transfer verification when connected and pledging SOL
      if (assetSymbol === "SOL" && connected && publicKey && sendTransaction && connection) {
        try {
          const tx = new Transaction().add(
            SystemProgram.transfer({
              fromPubkey: publicKey,
              toPubkey: marketPda,
              lamports: Math.round(Math.min(amount, 0.01) * LAMPORTS_PER_SOL),
            })
          );
          const signature = await sendTransaction(tx, connection);
          return { ok: true, signature };
        } catch (e: unknown) {
          if (
            handlePossibleInsufficientBalanceError(e, {
              publicKey,
              requiredAmount: Math.min(amount, 0.01),
              connection,
              actionLabel: "SOL Collateral Deposit",
            })
          ) {
            return false;
          }
          // Non-blocking fallback when Devnet signing is declined or simulated
          console.debug("Crypto deposit simulated:", e);
        }
      }

      return true;
    },
    [connected, publicKey, sendTransaction, connection, marketPda]
  );

  const handleAddTestAssets = useCallback(
    (
      setWalletBalances: React.Dispatch<React.SetStateAction<Record<string, number>>>,
      setPayoutWalletUsd: React.Dispatch<React.SetStateAction<number>>
    ) => {
      setWalletBalances((prev) => ({
        ...prev,
        SOL: (prev.SOL || 0) + 10,
        BTC: (prev.BTC || 0) + 0.1,
        ETH: (prev.ETH || 0) + 1,
        BNB: (prev.BNB || 0) + 2,
        BCH: (prev.BCH || 0) + 2,
        LTC: (prev.LTC || 0) + 5,
      }));
      setPayoutWalletUsd((prev) => prev + 2500);
      toast.success("Test crypto & stablecoins added");
    },
    []
  );

  return (
    <CleanBorrowLendCard
      mode="crypto"
      assets={assets}
      defaultAssetSymbol="SOL"
      initialWalletBalances={{
        SOL: 28.5,
        BTC: 0.45,
        ETH: 3.2,
        BNB: 5.0,
        BCH: 6.5,
        LTC: 18.0,
      }}
      initialPledgedBalances={{
        SOL: 10.0,
        BTC: 0.15,
        ETH: 1.0,
        BNB: 0,
        BCH: 0,
        LTC: 0,
      }}
      initialBorrowedUsd={4200}
      initialPayoutBalanceUsd={1850}
      initialDueDays={28}
      onBeforeDeposit={handleBeforeDeposit}
      onAddTestAssets={handleAddTestAssets}
      onRecordTransaction={onRecordTransaction}
      onVaultSnapshotChange={onVaultSnapshotChange}
      onOpenHistory={onOpenHistory}
    />
  );
}
