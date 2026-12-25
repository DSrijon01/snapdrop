"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Lock,
  Unlock,
  Clock,
  ExternalLink,
  ReceiptText,
} from "lucide-react";
import { useTheme } from "@/components/global/theme-logo/ThemeProvider";
import { useLanguage } from "@/context/LanguageContext";
import { BankingTransaction, VaultSnapshot } from "./types";

type HistoryFilter = "all" | "crypto" | "stocks" | "borrow" | "repay";

interface TransactionHistoryViewProps {
  transactions: BankingTransaction[];
  cryptoVault: VaultSnapshot;
  stocksVault: VaultSnapshot;
  onStartBorrowing: (tab: "crypto" | "stocks") => void;
}

function formatDateTime(ts: number): { date: string; time: string } {
  const d = new Date(ts);
  return {
    date: d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    time: d.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

function formatCompactQty(val: number): string {
  if (!Number.isFinite(val)) return "0";
  return val.toLocaleString(undefined, { maximumFractionDigits: 4 });
}

export const TransactionHistoryView: React.FC<TransactionHistoryViewProps> = ({
  transactions,
  cryptoVault,
  stocksVault,
  onStartBorrowing,
}) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const { formatFiat } = useLanguage();
  const [filter, setFilter] = useState<HistoryFilter>("all");

  const totalDepositedUsd = cryptoVault.depositedUsd + stocksVault.depositedUsd;
  const totalBorrowedUsd = cryptoVault.borrowedUsd + stocksVault.borrowedUsd;
  const totalAvailableUsd = cryptoVault.availableUsd + stocksVault.availableUsd;

  const allPledgedItems = useMemo(
    () => [...cryptoVault.pledgedItems, ...stocksVault.pledgedItems],
    [cryptoVault.pledgedItems, stocksVault.pledgedItems]
  );

  const nextDueDays = useMemo(() => {
    const activeDue: number[] = [];
    if (cryptoVault.borrowedUsd > 0 && cryptoVault.dueDays > 0) {
      activeDue.push(cryptoVault.dueDays);
    }
    if (stocksVault.borrowedUsd > 0 && stocksVault.dueDays > 0) {
      activeDue.push(stocksVault.dueDays);
    }
    return activeDue.length > 0 ? Math.min(...activeDue) : null;
  }, [cryptoVault.borrowedUsd, cryptoVault.dueDays, stocksVault.borrowedUsd, stocksVault.dueDays]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (filter === "all") return true;
      if (filter === "crypto") return tx.category === "crypto";
      if (filter === "stocks") return tx.category === "stocks";
      if (filter === "borrow") return tx.type === "borrow";
      if (filter === "repay") return tx.type === "repay" || tx.type === "withdraw";
      return true;
    });
  }, [transactions, filter]);

  const cardSurface = isDark
    ? "bg-[#161619] border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
    : "bg-white border-neutral-200/90 shadow-[0_8px_32px_rgba(0,0,0,0.04)]";

  const statCardSurface = isDark
    ? "bg-[#161619] border-white/10"
    : "bg-white border-neutral-200/90 shadow-[0_2px_12px_rgba(0,0,0,0.03)]";

  const subtleDivider = isDark ? "border-white/[0.07]" : "border-neutral-200/80";

  const filterOptions: Array<{ id: HistoryFilter; label: string }> = [
    { id: "all", label: "All" },
    { id: "crypto", label: "Crypto" },
    { id: "stocks", label: "Stocks" },
    { id: "borrow", label: "Borrows" },
    { id: "repay", label: "Repayments" },
  ];

  const renderTypeIcon = (type: BankingTransaction["type"]) => {
    if (type === "borrow") {
      return (
        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <ArrowDownLeft className="w-4 h-4" />
        </div>
      );
    }
    if (type === "repay") {
      return (
        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
            isDark
              ? "bg-emerald-500/15 text-emerald-400"
              : "bg-emerald-50 text-emerald-600"
          }`}
        >
          <ArrowUpRight className="w-4 h-4" />
        </div>
      );
    }
    if (type === "withdraw") {
      return (
        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
            isDark
              ? "bg-emerald-500/15 text-emerald-400"
              : "bg-emerald-50 text-emerald-600"
          }`}
        >
          <Unlock className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
          isDark ? "bg-white/[0.08] text-neutral-300" : "bg-neutral-100 text-neutral-600"
        }`}
      >
        <Lock className="w-4 h-4" />
      </div>
    );
  };

  const renderStatusPill = (status: BankingTransaction["status"]) => {
    if (status === "Active Loan") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary">
          <span className="w-1.5 h-1.5 rounded-full bg-primary" />
          Active
        </span>
      );
    }
    if (status === "Unlocked") {
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
            isDark
              ? "bg-emerald-500/15 text-emerald-400"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Unlocked
        </span>
      );
    }
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
          isDark
            ? "bg-white/[0.08] text-neutral-300"
            : "bg-neutral-100 text-neutral-700"
        }`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Completed
      </span>
    );
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5">
      {/* Top Vault Overview Strip — Full-Width Clean Banking Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`rounded-2xl border p-4 sm:p-5 ${statCardSurface}`}>
          <div className="text-xs text-muted-foreground font-medium">Total deposited</div>
          <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mt-1 tabular-nums">
            {formatFiat(totalDepositedUsd)}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1.5 truncate">
            Crypto {formatFiat(cryptoVault.depositedUsd)} · Stocks {formatFiat(stocksVault.depositedUsd)}
          </div>
        </div>

        <div className={`rounded-2xl border p-4 sm:p-5 ${statCardSurface}`}>
          <div className="text-xs text-muted-foreground font-medium">Total borrowed</div>
          <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mt-1 tabular-nums">
            {formatFiat(totalBorrowedUsd)}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-1">
            {nextDueDays !== null ? (
              <>
                <Clock className="w-3 h-3 text-primary shrink-0" />
                <span>Next due in {nextDueDays} days</span>
              </>
            ) : (
              <span>No active balance due</span>
            )}
          </div>
        </div>

        <div className={`rounded-2xl border p-4 sm:p-5 ${statCardSurface}`}>
          <div className="text-xs text-muted-foreground font-medium">Available to borrow</div>
          <div className="text-xl sm:text-2xl font-bold tracking-tight text-primary mt-1 tabular-nums">
            {formatFiat(totalAvailableUsd)}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1.5">
            Across crypto &amp; stocks
          </div>
        </div>

        <div className={`rounded-2xl border p-4 sm:p-5 ${statCardSurface}`}>
          <div className="text-xs text-muted-foreground font-medium">Deposited collateral</div>
          {allPledgedItems.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {allPledgedItems.slice(0, 4).map((item) => (
                <span
                  key={item.symbol}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                    isDark
                      ? "bg-[#1e1e23] border-white/10 text-neutral-200"
                      : "bg-neutral-50 border-neutral-200 text-neutral-800"
                  }`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.badgeColor }}
                  />
                  <span>
                    {formatCompactQty(item.amount)} {item.symbol}
                  </span>
                </span>
              ))}
              {allPledgedItems.length > 4 && (
                <span className="text-[11px] text-muted-foreground font-medium px-1 py-0.5">
                  +{allPledgedItems.length - 4} more
                </span>
              )}
            </div>
          ) : (
            <div className="text-sm font-medium text-muted-foreground mt-2">None deposited</div>
          )}
        </div>
      </div>

      {/* Full-Width Transaction History Statement Card */}
      <div className={`rounded-[28px] border overflow-hidden ${cardSurface}`}>
        {/* Statement Header & Filters */}
        <div
          className={`px-5 sm:px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${subtleDivider}`}
        >
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm sm:text-base font-semibold text-foreground">
              Transaction history
            </h2>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                isDark
                  ? "bg-white/[0.08] text-neutral-300"
                  : "bg-neutral-100 text-neutral-600"
              }`}
            >
              {filteredTransactions.length}
            </span>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
            {filterOptions.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : isDark
                      ? "text-neutral-400 hover:text-white hover:bg-white/[0.06]"
                      : "text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Transaction Rows */}
        {filteredTransactions.length === 0 ? (
          <div className="px-6 py-16 text-center flex flex-col items-center">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-3 ${
                isDark ? "bg-white/[0.06] text-neutral-400" : "bg-neutral-100 text-neutral-500"
              }`}
            >
              <ReceiptText className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-foreground">No matching transactions yet</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-xs">
              Your crypto and stock borrows, repayments, and collateral withdrawals will appear here.
            </p>
            <div className="flex items-center gap-2 mt-5">
              <button
                type="button"
                onClick={() => onStartBorrowing("crypto")}
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-colors cursor-pointer"
              >
                Borrow with Crypto
              </button>
              <button
                type="button"
                onClick={() => onStartBorrowing("stocks")}
                className={`px-4 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  isDark
                    ? "bg-[#1e1e23] border-white/10 text-neutral-200 hover:bg-white/[0.08]"
                    : "bg-neutral-50 border-neutral-200 text-neutral-800 hover:bg-neutral-100"
                }`}
              >
                Borrow with Stocks
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className={`border-b text-[11px] font-semibold uppercase tracking-wider text-muted-foreground ${subtleDivider}`}
                  >
                    <th className="py-3.5 pl-6 pr-4">Activity</th>
                    <th className="py-3.5 px-4">Asset class</th>
                    <th className="py-3.5 px-4">Amount</th>
                    <th className="py-3.5 px-4">Schedule</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 pl-4 pr-6 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? "divide-white/[0.06]" : "divide-neutral-100"}`}>
                  {filteredTransactions.map((tx) => {
                    const { date, time } = formatDateTime(tx.timestamp);
                    return (
                      <tr
                        key={tx.id}
                        className={`transition-colors ${
                          isDark ? "hover:bg-white/[0.025]" : "hover:bg-neutral-50/80"
                        }`}
                      >
                        <td className="py-4 pl-6 pr-4">
                          <div className="flex items-center gap-3">
                            {renderTypeIcon(tx.type)}
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-foreground truncate">
                                {tx.title}
                              </div>
                              <div className="text-xs text-muted-foreground truncate mt-0.5">
                                {tx.subtitle}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                              isDark
                                ? "bg-[#1e1e23] border-white/10 text-neutral-200"
                                : "bg-neutral-50 border-neutral-200/80 text-neutral-700"
                            }`}
                          >
                            {tx.category === "crypto" ? "Crypto" : "Stocks"}
                          </span>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-foreground tabular-nums">
                            {tx.amountDisplay}
                          </div>
                          <div className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                            ≈ {formatFiat(tx.usdValue)}
                          </div>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="text-xs font-medium text-foreground">
                            {tx.dueDateLabel || "—"}
                          </div>
                          {tx.termLabel && (
                            <div className="text-[11px] text-muted-foreground mt-0.5">
                              {tx.termLabel}
                            </div>
                          )}
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          {renderStatusPill(tx.status)}
                        </td>

                        <td className="py-4 pl-4 pr-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2 justify-end">
                            <div>
                              <div className="text-xs font-medium text-foreground">{date}</div>
                              <div className="text-[11px] text-muted-foreground mt-0.5">{time}</div>
                            </div>
                            {tx.txSignature && (
                              <a
                                href={`https://explorer.solana.com/tx/${tx.txSignature}?cluster=devnet`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="View on Solana Explorer"
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className={`md:hidden divide-y ${isDark ? "divide-white/[0.06]" : "divide-neutral-100"}`}>
              {filteredTransactions.map((tx) => {
                const { date, time } = formatDateTime(tx.timestamp);
                return (
                  <div key={tx.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {renderTypeIcon(tx.type)}
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-foreground leading-snug">
                            {tx.title}
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {tx.subtitle}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-semibold text-foreground tabular-nums">
                          {tx.amountDisplay}
                        </div>
                        <div className="text-[11px] text-muted-foreground tabular-nums">
                          ≈ {formatFiat(tx.usdValue)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pl-12 text-[11px] text-muted-foreground">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold border ${
                            isDark
                              ? "bg-[#1e1e23] border-white/10 text-neutral-300"
                              : "bg-neutral-50 border-neutral-200 text-neutral-700"
                          }`}
                        >
                          {tx.category === "crypto" ? "Crypto" : "Stocks"}
                        </span>
                        {renderStatusPill(tx.status)}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span>
                          {date} · {time}
                        </span>
                        {tx.txSignature && (
                          <a
                            href={`https://explorer.solana.com/tx/${tx.txSignature}?cluster=devnet`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="View on Solana Explorer"
                            className="text-primary"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
