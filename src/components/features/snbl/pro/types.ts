export type BankingTransactionCategory = "crypto" | "stocks";

export type BankingTransactionType = "borrow" | "repay" | "deposit" | "withdraw";

export type BankingTransactionStatus = "Completed" | "Active Loan" | "Unlocked";

export interface BankingTransaction {
  id: string;
  category: BankingTransactionCategory;
  type: BankingTransactionType;
  title: string;
  subtitle: string;
  amountDisplay: string;
  usdValue: number;
  currencyCode: string;
  termLabel?: string;
  dueDateLabel?: string;
  status: BankingTransactionStatus;
  timestamp: number;
  txSignature?: string;
}

export type NewBankingTransaction = Omit<BankingTransaction, "id" | "timestamp">;

export interface VaultPledgedItem {
  symbol: string;
  amount: number;
  badgeColor: string;
}

export interface VaultSnapshot {
  mode: BankingTransactionCategory;
  depositedUsd: number;
  borrowedUsd: number;
  availableUsd: number;
  dueDays: number;
  pledgedItems: VaultPledgedItem[];
}

export function createInitialBankingTransactions(): BankingTransaction[] {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  return [
    {
      id: "init-crypto-borrow-1",
      category: "crypto",
      type: "borrow",
      title: "Borrowed 4,200.00 USDSS",
      subtitle: "Backed by 10 SOL, 0.15 BTC, 1 ETH",
      amountDisplay: "+4,200.00 USDSS",
      usdValue: 4200,
      currencyCode: "USDSS",
      termLabel: "30d · 3.5% APR",
      dueDateLabel: "Due in 28d",
      status: "Active Loan",
      timestamp: now - 2 * dayMs,
    },
    {
      id: "init-stocks-borrow-1",
      category: "stocks",
      type: "borrow",
      title: "Borrowed 1,450.00 USDSS",
      subtitle: "Backed by 10 NVDA, 5 AAPL",
      amountDisplay: "+1,450.00 USDSS",
      usdValue: 1450,
      currencyCode: "USDSS",
      termLabel: "30d · 4.9% APR",
      dueDateLabel: "Due in 30d",
      status: "Active Loan",
      timestamp: now - 3 * dayMs,
    },
    {
      id: "init-crypto-deposit-1",
      category: "crypto",
      type: "deposit",
      title: "Deposited 10 SOL",
      subtitle: "Added crypto collateral to vault",
      amountDisplay: "10 SOL",
      usdValue: 1528,
      currencyCode: "SOL",
      status: "Completed",
      timestamp: now - 5 * dayMs,
    },
    {
      id: "init-stocks-deposit-1",
      category: "stocks",
      type: "deposit",
      title: "Deposited 10 NVDA",
      subtitle: "Added stock collateral to vault",
      amountDisplay: "10 NVDA",
      usdValue: 1284,
      currencyCode: "NVDA",
      status: "Completed",
      timestamp: now - 6 * dayMs,
    },
  ];
}
