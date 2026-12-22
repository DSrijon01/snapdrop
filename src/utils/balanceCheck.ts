import { Connection, PublicKey } from "@solana/web3.js";

export const INSUFFICIENT_BALANCE_EVENT = "streetsync_insufficient_balance";
export const DEVNET_FAUCET_URL = "https://faucet.solana.com/";
export const BACKUP_FAUCET_URL = "https://solfaucet.com/";
const QUEUED_MODAL_STORAGE_KEY = "streetsync_queued_insufficient_balance_modal";
const QUEUED_MODAL_TTL_MS = 60_000;

export interface InsufficientBalancePayload {
  publicKey?: PublicKey | null;
  walletAddress?: string | null;
  currentBalance?: number;
  requiredAmount?: number;
  asset?: string;
  actionLabel?: string;
  reason?: string;
  connection?: Connection;
  onSuccess?: () => void;
}

// Guard against duplicate back-to-back dispatches when both a pre-flight check,
// a wallet adapter onError callback, and a catch block inspect the same failure.
let lastModalTriggerAt = 0;
const MODAL_DEDUPE_MS = 1200;

/**
 * Opens the global centered/bottom-sheet Insufficient Balance popup modal from anywhere
 * in the app (components, hooks, contexts, wallet adapters, or error utilities).
 */
export function openInsufficientBalanceModal(
  payload: InsufficientBalancePayload
): void {
  if (typeof window === "undefined") return;
  const now = Date.now();
  if (now - lastModalTriggerAt < MODAL_DEDUPE_MS) return;
  lastModalTriggerAt = now;

  window.dispatchEvent(
    new CustomEvent<InsufficientBalancePayload>(INSUFFICIENT_BALANCE_EVENT, {
      detail: {
        asset: "SOL",
        ...payload,
        walletAddress:
          payload.walletAddress || payload.publicKey?.toBase58() || null,
      },
    })
  );
}

/**
 * Persists an Insufficient Balance popup payload across a client-side redirect
 * (e.g., returning from Phantom/Solflare mobile universal link via /callback).
 */
export function queueInsufficientBalanceModalAfterNavigation(
  payload: Omit<InsufficientBalancePayload, "publicKey" | "connection" | "onSuccess"> & {
    publicKey?: PublicKey | null;
  }
): void {
  if (typeof window === "undefined") return;
  try {
    const serializable = {
      walletAddress: payload.walletAddress || payload.publicKey?.toBase58() || null,
      currentBalance: payload.currentBalance,
      requiredAmount: payload.requiredAmount,
      asset: payload.asset || "SOL",
      actionLabel: payload.actionLabel,
      reason: payload.reason,
      queuedAt: Date.now(),
    };
    sessionStorage.setItem(QUEUED_MODAL_STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Fallback to immediate open if storage is blocked
    openInsufficientBalanceModal(payload);
  }
}

/**
 * Consumes a queued Insufficient Balance payload after navigation completes.
 */
export function consumeQueuedInsufficientBalanceModal(): InsufficientBalancePayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(QUEUED_MODAL_STORAGE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(QUEUED_MODAL_STORAGE_KEY);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.queuedAt && Date.now() - Number(parsed.queuedAt) > QUEUED_MODAL_TTL_MS) {
      return null;
    }
    return {
      walletAddress: parsed.walletAddress || null,
      currentBalance: parsed.currentBalance,
      requiredAmount: parsed.requiredAmount,
      asset: parsed.asset || "SOL",
      actionLabel: parsed.actionLabel,
      reason: parsed.reason,
    };
  } catch {
    return null;
  }
}

/**
 * Recursively collects non-enumerable Error fields (.name, .message, .logs, .transactionLogs,
 * .error, .cause, .data) across all wallet adapters (Phantom, Solflare, Coinbase, Trust,
 * MWA, Wallet Standard, Anchor, and Metaplex Umi).
 */
function collectErrorDiagnostics(err: unknown, depth = 0, seen = new Set<unknown>()): string {
  if (!err || depth > 4) return "";
  if (typeof err === "string") return err;
  if (typeof err === "number" || typeof err === "boolean") return String(err);
  if (typeof err !== "object") return "";
  if (seen.has(err)) return "";
  seen.add(err);

  const obj = err as Record<string, unknown>;
  const parts: string[] = [];

  if (typeof obj.name === "string") parts.push(obj.name);
  if (typeof obj.message === "string") parts.push(obj.message);
  if (typeof obj.code === "string" || typeof obj.code === "number") {
    parts.push(`code:${String(obj.code)}`);
  }
  if (Array.isArray(obj.logs)) {
    parts.push(obj.logs.map(String).join(" "));
  }
  if (Array.isArray(obj.transactionLogs)) {
    parts.push(obj.transactionLogs.map(String).join(" "));
  }

  // Recurse into wrapped wallet-adapter / MWA / JSON-RPC errors
  if (obj.error) parts.push(collectErrorDiagnostics(obj.error, depth + 1, seen));
  if (obj.cause) parts.push(collectErrorDiagnostics(obj.cause, depth + 1, seen));
  if (obj.data) parts.push(collectErrorDiagnostics(obj.data, depth + 1, seen));

  try {
    const serialized = JSON.stringify(err);
    if (serialized && serialized !== "{}") {
      parts.push(serialized);
    }
  } catch {
    // ignore circular references
  }

  return parts.filter(Boolean).join(" ");
}

/**
 * Detects whether a Solana RPC, Anchor, Metaplex, MWA, or Wallet Adapter error
 * was caused by insufficient SOL / lamports / rent balance.
 * Never classifies explicit user wallet cancellations as insufficient balance.
 */
export function isInsufficientBalanceError(err: unknown): boolean {
  if (!err) return false;
  const errObj = err as Record<string, unknown>;
  const errorStr = collectErrorDiagnostics(err).toLowerCase();

  // Never misclassify explicit user rejections across any wallet adapter
  const isUserRejection =
    errObj?.code === 4001 ||
    (errObj?.error as Record<string, unknown> | undefined)?.code === 4001 ||
    errObj?.name === "UserRejectedRequestError" ||
    errObj?.name === "WalletWindowClosedError" ||
    errorStr.includes("user rejected") ||
    errorStr.includes("rejected the request") ||
    errorStr.includes("user cancelled") ||
    errorStr.includes("user canceled") ||
    errorStr.includes("transaction cancelled") ||
    errorStr.includes("transaction canceled") ||
    errorStr.includes("user denied") ||
    errorStr.includes("request declined") ||
    errorStr.includes("declined by user") ||
    errorStr.includes("window closed");

  if (isUserRejection) return false;

  return (
    errorStr.includes("insufficient lamports") ||
    errorStr.includes("insufficient funds") ||
    errorStr.includes("insufficientfundsforfee") ||
    errorStr.includes("insufficientfundsforrent") ||
    errorStr.includes("insufficient sol") ||
    errorStr.includes("insufficient balance") ||
    errorStr.includes("not enough sol") ||
    errorStr.includes("not enough lamports") ||
    errorStr.includes("not enough funds") ||
    errorStr.includes("attempt to debit an account but found no record of a prior credit") ||
    errorStr.includes("no record of a prior credit") ||
    errorStr.includes("transfer: insufficient") ||
    errorStr.includes("exceeds balance") ||
    /\b0x1\b/.test(errorStr) ||
    errorStr.includes("custom program error: 0x1") ||
    (errorStr.includes("insufficient") && (errorStr.includes("rent") || errorStr.includes("gas") || errorStr.includes("fee")))
  );
}

/**
 * Inspects a caught error; if it represents insufficient SOL balance,
 * opens the global Insufficient Balance modal and returns true.
 */
export function handlePossibleInsufficientBalanceError(
  err: unknown,
  context: Omit<InsufficientBalancePayload, "reason"> = {}
): boolean {
  if (!isInsufficientBalanceError(err)) return false;
  const errObj = err as Record<string, unknown>;
  const rawMessage =
    typeof err === "string"
      ? err
      : typeof errObj?.message === "string"
      ? errObj.message
      : undefined;

  openInsufficientBalanceModal({
    ...context,
    reason: rawMessage,
  });
  return true;
}

/**
 * Backward-compatible entrypoint that now opens the full Insufficient Balance popup modal
 * with direct redirection to the Devnet SOL Airdrop Faucet + instant 1-tap airdrop.
 */
export const showInsufficientFundsToast = (
  publicKey: PublicKey,
  currentBalance: number,
  requiredAmount: number,
  connection: Connection,
  onSuccess?: () => void,
  actionLabel?: string
) => {
  openInsufficientBalanceModal({
    publicKey,
    walletAddress: publicKey.toBase58(),
    currentBalance,
    requiredAmount,
    asset: "SOL",
    actionLabel,
    connection,
    onSuccess,
  });
};

/**
 * Checks wallet SOL balance and returns true if user has sufficient SOL (including estimated fee),
 * otherwise opens the global Insufficient Balance popup modal with Devnet SOL Airdrop redirection
 * and returns false.
 */
export const checkSolBalance = async (
  publicKey: PublicKey,
  requiredSol: number,
  connection: Connection,
  onSuccess?: () => void,
  actionLabel?: string
): Promise<boolean> => {
  try {
    const balanceLamports = await connection.getBalance(publicKey, "confirmed");
    const balanceSol = balanceLamports / 1e9;
    const estimatedFee = 0.00005; // buffer for base fee

    if (balanceSol < requiredSol + estimatedFee) {
      openInsufficientBalanceModal({
        publicKey,
        walletAddress: publicKey.toBase58(),
        currentBalance: balanceSol,
        requiredAmount: requiredSol + estimatedFee,
        asset: "SOL",
        actionLabel,
        connection,
        onSuccess,
      });
      return false;
    }
    return true;
  } catch (e) {
    console.error("Failed to fetch balance in checkSolBalance:", e);
    // If balance check itself fails due to transient RPC issue, let wallet handler try
    return true;
  }
};
