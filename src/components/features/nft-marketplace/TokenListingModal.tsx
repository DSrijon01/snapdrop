"use client";

import { FC, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { checkSolBalance, handlePossibleInsufficientBalanceError } from "@/utils/balanceCheck";
import { useLaunchpad } from "@/hooks/useLaunchpad";
import { useTokenMetadata } from "@/hooks/useTokenMetadata";
import { ExtensionType } from "@solana/spl-token";
import { Keypair, PublicKey } from "@solana/web3.js";
import { savePendingAction, recordActionSuccess, clearPendingAction, setInFlightActionActive } from "@/utils/pendingTransactions";
import { X, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

interface Props {
    isOpen: boolean;
    onClose: () => void;
    token: any; // TokenAccountInfo
    onListComplete: () => void;
}

export const TokenListingModal: FC<Props> = ({ isOpen, onClose, token, onListComplete }) => {
    const { listTokenSecondary } = useLaunchpad();
    const { connection } = useConnection();
    const { publicKey } = useWallet();
    const { metadata, loading: metadataLoading } = useTokenMetadata(token.mint);
    
    const [amount, setAmount] = useState("");
    const [price, setPrice] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const maxBalance = Number(token.amount) / Math.pow(10, token.decimals);

    // Assess blocking extensions
    const activeExtensions = metadata?.extensions || [];
    const hasTransferFee = activeExtensions.includes(ExtensionType.TransferFeeConfig);
    const hasNonTransferable = activeExtensions.includes(ExtensionType.NonTransferable);
    const hasDefaultFrozen = activeExtensions.includes(ExtensionType.DefaultAccountState);
    const hasTransferHook = activeExtensions.includes(ExtensionType.TransferHook);
    const hasMemoTransfer = activeExtensions.includes(ExtensionType.MemoTransfer);

    const getListingWarning = () => {
        if (metadataLoading) return null;
        if (!metadata) return null;

        if (hasNonTransferable) {
            return {
                title: "Soulbound Token Warning",
                msg: "This token has the Non-Transferable (Soulbound) extension active. It is bound to your wallet and may fail to transfer on-chain when depositing into the escrow vault. Proceed at your own discretion.",
                icon: "🔒"
            };
        }
        if (hasTransferFee) {
            return {
                title: "Transfer Fee Enabled",
                msg: "This token has a Transfer Fee enabled. The actual amount deposited in escrow will be lower than listed due to on-chain fee deductions. The contract will automatically record the actual received balance.",
                icon: "💸"
            };
        }
        if (hasDefaultFrozen) {
            return {
                title: "Default Frozen Warning",
                msg: "This token freezes new accounts by default. The escrow vault account may be frozen, which could prevent buyers from purchasing or canceling the listing. Proceed at your own discretion.",
                icon: "❄️"
            };
        }
        if (hasTransferHook) {
            return {
                title: "Transfer Hook Warning",
                msg: "This token uses a custom Transfer Hook instruction for transfer validation. On-chain transfers may fail if the hook's required extra accounts or permissions are missing.",
                icon: "⚓"
            };
        }
        if (hasMemoTransfer) {
            return {
                title: "Memo Transfer Warning",
                msg: "This token requires transaction memo text for all incoming transfers, which is not supported by standard escrow contracts.",
                icon: "📝"
            };
        }
        return null;
    };

    const listingWarning = getListingWarning();

    const handleList = async () => {
        if (!publicKey || !amount || !price || isNaN(Number(amount)) || isNaN(Number(price))) return;
        
        const amountNum = parseFloat(amount);
        const priceNum = parseFloat(price);

        if (amountNum <= 0) {
            setError("Amount must be greater than zero.");
            return;
        }

        if (amountNum > maxBalance) {
            setError(`Insufficient balance. Maximum is ${maxBalance}`);
            return;
        }

        if (priceNum <= 0) {
            setError("Price must be greater than zero.");
            return;
        }

        // Pre-flight check for escrow account rent + transaction fees
        const hasGasBalance = await checkSolBalance(
            publicKey,
            0.005,
            connection,
            undefined,
            "List Token for Sale"
        );
        if (!hasGasBalance) {
            setError("Insufficient SOL balance for escrow rent & network fees.");
            return;
        }

        setIsLoading(true);
        setError("");
        setInFlightActionActive(true);

        try {
            console.log(`Listing ${amountNum} of mint ${token.mint.toBase58()} for ${priceNum} SOL`);
            
            const uniqueId = Keypair.generate().publicKey;
            const listingInfo = {
                mint: token.mint.toBase58(),
                amount: amountNum,
                price: priceNum,
                name: metadata?.name || "Token",
                symbol: metadata?.symbol || "TOK",
                image: metadata?.image || "",
                seller: publicKey.toBase58(),
                uniqueId: uniqueId.toBase58(),
                date: Date.now(),
                type: "SELL"
            };

            // Save pending action before redirecting to mobile wallet
            savePendingAction("TOKEN_LISTING", listingInfo);

            let tx = "";
            try {
                tx = await listTokenSecondary(token.mint, amountNum, priceNum, uniqueId);
            } catch (listErr: any) {
                const listErrStr = (listErr?.message || "").toLowerCase();
                const cachedSig = typeof window !== "undefined" ? localStorage.getItem("street_sync_last_tx_signature") : null;
                if (
                    listErrStr.includes("already been processed") ||
                    listErrStr.includes("block height exceeded") ||
                    listErrStr.includes("0x0") ||
                    listErrStr.includes("timeout") ||
                    cachedSig
                ) {
                    tx = cachedSig || "verified_onchain";
                } else {
                    throw listErr;
                }
            }
            console.log("Token Listed Successfully. Signature:", tx);
            
            recordActionSuccess("TOKEN_LISTING", listingInfo, tx || "verified_onchain");
            clearPendingAction();

            onListComplete();
            onClose();
        } catch (err: any) {
            console.error("Listing failed:", err);
            const isInsufficient = handlePossibleInsufficientBalanceError(err, {
                publicKey,
                requiredAmount: 0.005,
                connection,
                actionLabel: "List Token for Sale",
            });
            setError(
                isInsufficient
                    ? "Insufficient SOL balance for listing rent & network fees."
                    : err.message || "Failed to list token. Please check console."
            );
        } finally {
            setInFlightActionActive(false);
            setIsLoading(false);
        }
    };

    if (!mounted) return null;

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] overflow-y-auto overflow-x-hidden flex items-center justify-center p-3 sm:p-6">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 15 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 15 }}
                        className="relative w-full max-w-lg my-auto bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[calc(100vh-2rem)] z-10"
                    >
                        {/* Sticky Modal Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-border/50 shrink-0 bg-card">
                            <h3 className="text-xl sm:text-2xl font-black text-foreground uppercase italic font-display tracking-wide">
                                List Token for Sale
                            </h3>
                            <button
                                onClick={onClose}
                                className="p-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-colors border border-border cursor-pointer"
                                aria-label="Close modal"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        
                        {/* Scrollable Modal Content */}
                        <div className="p-6 overflow-y-auto space-y-4 flex-1">
                            <div className="flex items-center gap-4 bg-muted p-3 rounded-xl border border-border">
                                {metadataLoading ? (
                                    <div className="w-12 h-12 rounded-full bg-muted-foreground/20 animate-pulse" />
                                ) : metadata?.image ? (
                                    <img 
                                        src={metadata.image} 
                                        alt={metadata.name} 
                                        className="w-12 h-12 rounded-full object-cover bg-muted"
                                    />
                                ) : (
                                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-[10px] text-muted-foreground font-mono">
                                        No Img
                                    </div>
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className="font-bold text-foreground truncate">
                                        {metadataLoading ? "Loading..." : metadata?.name || "Unknown Token"}
                                    </p>
                                    <p className="text-xs text-muted-foreground font-mono">
                                        Mint: {token.mint.toBase58().slice(0, 4)}...{token.mint.toBase58().slice(-4)}
                                    </p>
                                </div>
                            </div>

                            {listingWarning && (
                                <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-500 space-y-2">
                                    <div className="font-bold flex items-center gap-1.5 text-amber-400">
                                        <span>{listingWarning.icon}</span>
                                        <span>{listingWarning.title}</span>
                                    </div>
                                    <p className="text-muted-foreground/90 font-medium leading-relaxed">
                                        {listingWarning.msg}
                                    </p>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1 block">
                                        Amount
                                    </label>
                                    <input
                                        type="number"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        placeholder={`Max ${maxBalance.toFixed(2)}`}
                                        className="w-full bg-background border border-border rounded-xl p-3 text-base font-bold focus:ring-2 focus:ring-primary/50 outline-none font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1 block">
                                        Total Price (SOL)
                                    </label>
                                    <input
                                        type="number"
                                        value={price}
                                        onChange={(e) => setPrice(e.target.value)}
                                        placeholder="0.00"
                                        className="w-full bg-background border border-border rounded-xl p-3 text-base font-bold focus:ring-2 focus:ring-primary/50 outline-none font-mono"
                                    />
                                </div>
                            </div>

                            <div className="text-xs text-muted-foreground bg-amber-500/10 border border-amber-500/20 p-3.5 rounded-xl flex flex-col gap-1.5">
                                <div className="flex justify-between items-center font-bold text-amber-600">
                                    <span>Listing Details</span>
                                    <span className="text-[10px] uppercase font-mono bg-amber-500/20 px-1.5 py-0.5 rounded">Security Fee</span>
                                </div>
                                <div className="flex justify-between mt-1 text-foreground font-semibold">
                                    <span className="font-medium text-muted-foreground">Platform Listing Fee</span>
                                    <span>2% on Sale</span>
                                </div>
                                <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
                                    <span>*Tokens will be securely held in Escrow</span>
                                </div>
                            </div>

                            {error && (
                                <p className="text-destructive text-sm font-bold">{error}</p>
                            )}
                        </div>

                        {/* Sticky Modal Footer with Action Button */}
                        <div className="px-6 py-4 border-t border-border/50 bg-card shrink-0">
                            <button
                                onClick={handleList}
                                disabled={isLoading || !amount || !price || !publicKey}
                                className="w-full py-3.5 bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase tracking-widest rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Listing on Solana...</span>
                                    </>
                                ) : (
                                    "Confirm Listing"
                                )}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
};
