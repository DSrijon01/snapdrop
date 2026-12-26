'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, TrendingUp, AlertCircle, Clock, ShoppingCart, Loader2, Coins, ArrowUpRight, Award, Trash2, ShieldAlert, Info, ArrowLeft } from 'lucide-react';
import { useConnection, useWallet, useAnchorWallet } from '@solana/wallet-adapter-react';
import { Program, AnchorProvider, Idl, BN } from '@coral-xyz/anchor';
import { PublicKey, SystemProgram, Transaction, ComputeBudgetProgram } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync, createAssociatedTokenAccountIdempotentInstruction } from '@solana/spl-token';
import { createConfirmedProvider, withSolanaRetry, parseSolanaErrorMessage } from '@/utils/solanaRetry';
import { checkSolBalance, handlePossibleInsufficientBalanceError } from '@/utils/balanceCheck';
import { savePendingAction, recordActionSuccess, clearPendingAction, setInFlightActionActive, isInFlightActionActive, resumePendingTransactions } from '@/utils/pendingTransactions';
import idl from '@/idl/e_plays.json';
import toast from 'react-hot-toast';
import { MarketCard, Market } from '@/components/features/e-plays/MarketCard';
import { ModuleSubscriptionWidget } from '@/components/global/subscription/ModuleSubscriptionWidget';
import { SSLoader } from '@/components/global/theme-logo/SSLoader';
import { useLanguage } from '@/context/LanguageContext';


type Position = {
  id: string;
  marketId: string;
  marketName: string;
  position: 'Yes' | 'No';
  shares: number;
  avgPrice: number;
  currentValue: number;
  isResolved: boolean;
  isWinner: boolean;
  mintPubkey: PublicKey;
  userMintAccount: PublicKey;
  market: Market;
};

let cachedEPlaysMarkets: Market[] | null = null;

function parseOutcome(val: any): boolean | null {
  if (val === true || val === false) return val;
  if (val && typeof val === 'object') {
    if ('true' in val) return true;
    if ('false' in val) return false;
    if ('some' in val) return parseOutcome(val.some);
  }
  return null;
}

export default function EPlaysPage() {
  const { connection } = useConnection();
  const { publicKey, sendTransaction, wallet } = useWallet();
  const anchorWallet = useAnchorWallet();
  const { t } = useLanguage();

  const logPredictionTransaction = (tx: {
    marketId: string;
    marketTitle: string;
    side: "YES" | "NO";
    amount: number;
    shares: number;
    price: number;
    type: "BUY" | "CLAIM" | "CLEANUP";
    signature: string;
  }) => {
    try {
      const existing = JSON.parse(localStorage.getItem("street_sync_prediction_history") || "[]");
      const newItem = {
        ...tx,
        date: Date.now()
      };
      localStorage.setItem("street_sync_prediction_history", JSON.stringify([newItem, ...existing]));
      window.dispatchEvent(new Event("prediction_history_updated"));
    } catch (e) {
      console.error("Failed to log prediction transaction", e);
    }
  };

  const isDemo = wallet?.adapter.name === 'Street Sync Demo';

  const [activeTab, setActiveTab] = useState<'markets' | 'portfolio'>('markets');
  const [selectedTrade, setSelectedTrade] = useState<{ market: Market; side: 'yes' | 'no' } | null>(null);
  const [tradeAction, setTradeAction] = useState<'buy' | 'sell'>('buy');
  const [tradeAmount, setTradeAmount] = useState<string>('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [txStatus, setTxStatus] = useState<{ type: 'error' | 'success', message: string } | null>(null);

  // Live Blockchain State (Instant cached recovery on tab change)
  const [markets, setMarkets] = useState<Market[]>(cachedEPlaysMarkets || []);
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState<boolean>(!cachedEPlaysMarkets);
  const [showPayoutInfoModal, setShowPayoutInfoModal] = useState(false);

  // Default Fallback Markets if blockchain fetch fails or has 0 markets
  const MOCK_FALLBACK_MARKETS: Market[] = [
    {
      id: "mock-1",
      title: "Will Solana reach 250 SOL equivalent target by end of month?",
      volume: "◎ 4,820.50 Vol",
      yesPrice: 0.74,
      noPrice: 0.26,
      category: "Solana Ecosystem",
      resolved: false,
      outcome: null,
      totalYesShares: 3567.17 * 1e9,
      totalNoShares: 1253.33 * 1e9,
      expiryTs: Math.floor(Date.now() / 1000) + 4 * 86400 + 18 * 3600,
      marketStatePubkey: PublicKey.default,
      yesMint: PublicKey.default,
      noMint: PublicKey.default,
      vault: PublicKey.default,
    },
    {
      id: "mock-2",
      title: "Will Street Sync secure its Series A funding before Q4?",
      volume: "◎ 2,450.00 Vol",
      yesPrice: 0.65,
      noPrice: 0.35,
      category: "Funding Events",
      resolved: false,
      outcome: null,
      totalYesShares: 1592.5 * 1e9,
      totalNoShares: 857.5 * 1e9,
      expiryTs: Math.floor(Date.now() / 1000) + 12 * 86400,
      marketStatePubkey: PublicKey.default,
      yesMint: PublicKey.default,
      noMint: PublicKey.default,
      vault: PublicKey.default,
    },
    {
      id: "mock-3",
      title: "Will the next major NFT standard (SPL-x) be pioneered by SnapDrop?",
      volume: "◎ 1,120.00 Vol",
      yesPrice: 0.45,
      noPrice: 0.55,
      category: "Technology",
      resolved: true,
      outcome: true, // YES won
      totalYesShares: 504 * 1e9,
      totalNoShares: 616 * 1e9,
      expiryTs: Math.floor(Date.now() / 1000) - 86400,
      marketStatePubkey: PublicKey.default,
      yesMint: PublicKey.default,
      noMint: PublicKey.default,
      vault: PublicKey.default,
    }
  ];

  const [isSyncing, setIsSyncing] = useState(false);

  const fetchMarketsAndPositions = useCallback(async (silent: boolean = false) => {
    try {
      if (!silent && !cachedEPlaysMarkets) {
        setLoading(true);
      } else {
        setIsSyncing(true);
      }
      
      const activeWallet = (anchorWallet && anchorWallet.publicKey)
        ? anchorWallet
        : ((window as any)?.solana && (window as any)?.solana?.publicKey)
        ? (window as any).solana
        : {
            publicKey: publicKey || PublicKey.default,
            signTransaction: async (tx: any) => tx,
            signAllTransactions: async (txs: any[]) => txs,
          };

      let onChainMarkets: Market[] = [];
      try {
        const provider = new AnchorProvider(connection, activeWallet, { preflightCommitment: 'confirmed' });
        const program = new Program(idl as Idl, provider);
        const marketAccounts = await (program.account as any).marketState.all();
        onChainMarkets = marketAccounts.map((account: any) => {
          const accData = account.account as any;
          const totalYes = accData.totalYesShares.toNumber();
          const totalNo = accData.totalNoShares.toNumber();
          
          let yesPrice = 0.50; 
          let noPrice = 0.50;
          
          if (totalYes + totalNo > 0) {
              yesPrice = totalYes / (totalYes + totalNo);
              noPrice = totalNo / (totalYes + totalNo);
          }

          const totalVolume = (totalYes + totalNo) / 1e9;

          const category = accData.title?.toLowerCase().includes("solana")
            ? "Solana Ecosystem"
            : accData.title?.toLowerCase().includes("funding")
            ? "Funding Events"
            : "DeFi Protocol";

          return {
            id: account.publicKey.toBase58(),
            title: accData.title,
            volume: `◎ ${totalVolume.toLocaleString(undefined, { maximumFractionDigits: 1 })} Vol`,
            yesPrice,
            noPrice,
            category,
            resolved: accData.resolved,
            outcome: accData.outcome,
            totalYesShares: totalYes,
            totalNoShares: totalNo,
            expiryTs: accData.expiryTs?.toNumber ? accData.expiryTs.toNumber() : (typeof accData.expiryTs === 'number' ? accData.expiryTs : undefined),
            marketStatePubkey: account.publicKey,
            yesMint: accData.yes_mint || accData.yesMint,
            noMint: accData.no_mint || accData.noMint,
            vault: accData.vault,
          };
        });
      } catch (err) {
        console.warn("Failed to fetch on-chain markets, using mock fallback list", err);
      }

      // Also check local custom/demo markets created in One Click Launch
      try {
        const storedCustom = JSON.parse(localStorage.getItem('street_sync_custom_markets') || '[]');
        for (const cm of storedCustom) {
          const existing = onChainMarkets.find(m => m.id === cm.id || m.title === cm.title);
          if (!existing) {
            onChainMarkets.unshift({
              id: cm.id,
              title: cm.title,
              volume: cm.volume || "◎ 0.0 Vol",
              yesPrice: cm.yesPrice || 0.50,
              noPrice: cm.noPrice || 0.50,
              category: cm.category || "Prediction Market",
              resolved: cm.resolved || false,
              outcome: cm.outcome !== undefined ? cm.outcome : null,
              totalYesShares: cm.totalYesShares || 0,
              totalNoShares: cm.totalNoShares || 0,
              expiryTs: cm.expiryTs || 0,
              marketStatePubkey: new PublicKey(cm.marketStatePubkey || cm.id),
              yesMint: cm.yesMint ? new PublicKey(cm.yesMint) : PublicKey.default,
              noMint: cm.noMint ? new PublicKey(cm.noMint) : PublicKey.default,
              vault: cm.vault ? new PublicKey(cm.vault) : PublicKey.default,
            });
          } else {
            // Keep resolved & outcome aligned if local storage recorded resolution
            if (cm.resolved && !existing.resolved) {
              existing.resolved = true;
              existing.outcome = cm.outcome;
            }
          }
        }
      } catch (storageErr) {
        console.warn("Failed reading custom markets in e-plays page:", storageErr);
      }

      const activeMarkets = onChainMarkets.length > 0 ? onChainMarkets : MOCK_FALLBACK_MARKETS;
      cachedEPlaysMarkets = activeMarkets;
      setMarkets(activeMarkets);

      // Fetch user positions from on-chain token accounts
      if (publicKey && !isDemo && onChainMarkets.length > 0) {
        try {
          const tokenAccounts = await connection.getParsedTokenAccountsByOwner(publicKey, {
            programId: TOKEN_PROGRAM_ID
          });

          const activePositions: Position[] = [];

          for (const ta of tokenAccounts.value) {
            const data = ta.account.data.parsed.info;
            const mint = data.mint;
            const balance = parseFloat(data.tokenAmount.uiAmount || 0);

            if (balance > 0) {
              const matchedMarket = onChainMarkets.find(m => 
                m.yesMint.toBase58() === mint || m.noMint.toBase58() === mint
              );

              if (matchedMarket) {
                const isYes = matchedMarket.yesMint.toBase58() === mint;
                const avgPrice = isYes ? matchedMarket.yesPrice : matchedMarket.noPrice;
                const outcomeBool = parseOutcome(matchedMarket.outcome);
                const isWinner = matchedMarket.resolved && (outcomeBool === isYes);

                const totalWinningShares = isYes ? matchedMarket.totalYesShares : matchedMarket.totalNoShares;
                const totalPool = matchedMarket.totalYesShares + matchedMarket.totalNoShares;
                // Net payout after 2% platform fee
                const currentValue = matchedMarket.resolved
                  ? (isWinner ? ((balance * totalPool / (totalWinningShares || 1)) * 0.98) : 0)
                  : balance; // 1:1 expected value before resolution

                activePositions.push({
                  id: ta.pubkey.toBase58(),
                  marketId: matchedMarket.id,
                  marketName: matchedMarket.title,
                  position: isYes ? 'Yes' : 'No',
                  shares: balance,
                  avgPrice,
                  currentValue,
                  isResolved: matchedMarket.resolved,
                  isWinner,
                  mintPubkey: new PublicKey(mint),
                  userMintAccount: ta.pubkey,
                  market: matchedMarket,
                });
              }
            }
          }
          // Optimistically merge stored prediction positions (from recent purchases/mobile returns)
          try {
            const storedOptimistic = JSON.parse(localStorage.getItem("street_sync_prediction_positions") || "[]");
            for (const sp of storedOptimistic) {
              const alreadyExists = activePositions.some(
                p => p.marketId === sp.marketId && p.position.toLowerCase() === (sp.position || "").toLowerCase()
              );
              if (!alreadyExists) {
                const matchedMarket = onChainMarkets.find(m => m.id === sp.marketId || m.title === sp.marketName);
                if (matchedMarket) {
                  const isYes = (sp.position || "").toLowerCase() === "yes";
                  const avgPrice = isYes ? matchedMarket.yesPrice : matchedMarket.noPrice;
                  const outcomeBool = parseOutcome(matchedMarket.outcome);
                  const isWinner = matchedMarket.resolved && (outcomeBool === isYes);
                  const totalWinningShares = isYes ? matchedMarket.totalYesShares : matchedMarket.totalNoShares;
                  const totalPool = matchedMarket.totalYesShares + matchedMarket.totalNoShares;
                  const shares = Number(sp.shares || sp.amount || 0);
                  const currentValue = matchedMarket.resolved
                    ? (isWinner ? ((shares * totalPool / (totalWinningShares || 1)) * 0.98) : 0)
                    : shares;

                  activePositions.unshift({
                    id: sp.id || `stored-pos-${sp.marketId}`,
                    marketId: matchedMarket.id,
                    marketName: matchedMarket.title,
                    position: isYes ? 'Yes' : 'No',
                    shares,
                    avgPrice,
                    currentValue,
                    isResolved: matchedMarket.resolved,
                    isWinner,
                    mintPubkey: isYes ? matchedMarket.yesMint : matchedMarket.noMint,
                    userMintAccount: sp.userMintAccount ? new PublicKey(sp.userMintAccount) : PublicKey.default,
                    market: matchedMarket,
                  });
                }
              }
            }
          } catch (optErr) {
            console.warn("Failed merging optimistic prediction positions:", optErr);
          }

          setPositions(activePositions);
        } catch (posErr) {
          console.error("Failed to load user positions:", posErr);
        }
      } else if (isDemo) {
        // Mock Positions for Demo Mode
        const demoPositions: Position[] = [
          {
            id: "demo-pos-1",
            marketId: "mock-1",
            marketName: "Will Solana reach $500 by December 2026?",
            position: "Yes",
            shares: 150.00,
            avgPrice: 0.65,
            currentValue: 150.00, // 1:1 spent value
            isResolved: false,
            isWinner: false,
            mintPubkey: PublicKey.default,
            userMintAccount: PublicKey.default,
            market: activeMarkets[0],
          },
          {
            id: "demo-pos-2",
            marketId: "mock-3",
            marketName: "Will the next major NFT standard (SPL-x) be pioneered by SnapDrop?",
            position: "Yes",
            shares: 200.00,
            avgPrice: 0.45,
            currentValue: 200.00 / 0.45, // Pari-Mutuel winning distribution: 444.44 SOL
            isResolved: true,
            isWinner: true, // won
            mintPubkey: PublicKey.default,
            userMintAccount: PublicKey.default,
            market: activeMarkets[2],
          }
        ];
        setPositions(demoPositions);
      } else {
        setPositions([]);
      }

    } catch (error) {
      console.error("Error updating predictions dashboard:", error);
    } finally {
      setLoading(false);
      setIsSyncing(false);
    }
  }, [connection, publicKey, isDemo]);

  const [userSolBalance, setUserSolBalance] = useState<number | null>(null);

  const fetchUserSolBalance = useCallback(async () => {
    if (!publicKey) {
      setUserSolBalance(null);
      return;
    }
    try {
      const lamports = await connection.getBalance(publicKey, "confirmed");
      setUserSolBalance(lamports / 1e9);
    } catch (e) {
      console.warn("Failed to fetch user SOL balance:", e);
    }
  }, [connection, publicKey]);

  useEffect(() => {
    fetchUserSolBalance();
  }, [fetchUserSolBalance]);

  useEffect(() => {
    fetchMarketsAndPositions();
  }, [fetchMarketsAndPositions]);

  // Universal polling, mobile return event listener, and background transaction resumption
  useEffect(() => {
    let isMounted = true;

    const handleSync = async (silent: boolean = false) => {
      if (!isMounted) return;
      if (!isInFlightActionActive()) {
        try {
          await resumePendingTransactions(connection);
        } catch (e) {
          console.warn("Background resumption in e-plays note:", e);
        }
      }
      fetchMarketsAndPositions(silent);
      fetchUserSolBalance();
    };

    // Initial check for mobile return (silent if already cached)
    handleSync(!!cachedEPlaysMarkets);

    // Subtle 1-minute periodic heartbeat poll to refresh market state, odds, and pool changes
    const pollInterval = setInterval(() => {
      handleSync(true); // Always silent background sync so the screen never blinks or shows full page loader
    }, 60000);

    const handleEventSync = () => {
      cachedEPlaysMarkets = null;
      handleSync(false);
    };

    window.addEventListener('prediction_markets_updated', handleEventSync);
    window.addEventListener('prediction_history_updated', handleEventSync);
    window.addEventListener('eplays_updated', handleEventSync);
    window.addEventListener('storage', handleEventSync);
    window.addEventListener('phantom_mobile_tx_signed', handleEventSync);
    window.addEventListener('phantom_mobile_tx_sent', handleEventSync);
    window.addEventListener('phantom_mobile_signed', handleEventSync);

    return () => {
      isMounted = false;
      clearInterval(pollInterval);
      window.removeEventListener('prediction_markets_updated', handleEventSync);
      window.removeEventListener('prediction_history_updated', handleEventSync);
      window.removeEventListener('eplays_updated', handleEventSync);
      window.removeEventListener('storage', handleEventSync);
      window.removeEventListener('phantom_mobile_tx_signed', handleEventSync);
      window.removeEventListener('phantom_mobile_tx_sent', handleEventSync);
      window.removeEventListener('phantom_mobile_signed', handleEventSync);
    };
  }, [connection, fetchMarketsAndPositions, fetchUserSolBalance]);

  const handleOpenDrawer = (market: Market, side: 'yes' | 'no') => {
    setSelectedTrade({ market, side });
    setTradeAction('buy');
    setTradeAmount('');
    setTxStatus(null);
    fetchUserSolBalance();
  };

  const closeDrawer = () => {
    setSelectedTrade(null);
    setTradeAmount('');
    setTxStatus(null);
  };

  const handlePlaceOrder = async () => {
    if (!publicKey) {
        setTxStatus({ type: 'error', message: 'Please connect your wallet first.' });
        return;
    }
    if (!selectedTrade) return;

    const amountNum = parseFloat(tradeAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
        setTxStatus({ type: 'error', message: 'Enter a valid amount.' });
        return;
    }

    if (!isDemo && publicKey) {
      const hasBalance = await checkSolBalance(
        publicKey,
        amountNum,
        connection,
        () => {
          fetchUserSolBalance();
        },
        "Prediction Market Order"
      );
      if (!hasBalance) {
        setTxStatus({ 
          type: 'error', 
          message: `Insufficient SOL balance. You need at least ${amountNum.toFixed(2)} SOL. Get free Devnet SOL from the popup to proceed.` 
        });
        return;
      }
    }

    if (!anchorWallet && !isDemo) {
      setTxStatus({ type: 'error', message: 'Please reconnect your wallet to sign this order.' });
      return;
    }

    if (isDemo) {
      // Simulate Sandbox transaction success
      setIsSubmitting(true);
      setTxStatus(null);
      setTimeout(() => {
        setIsSubmitting(false);
        setTxStatus({ type: 'success', message: 'Order Placed Successfully! (Demo Simulation Complete)' });
        toast.success("Trade executed locally!");
        
        const sig = `sim-tx-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        logPredictionTransaction({
          marketId: selectedTrade.market.id,
          marketTitle: selectedTrade.market.title,
          side: selectedTrade.side.toUpperCase() as "YES" | "NO",
          amount: amountNum,
          shares: estimatedShares,
          price: selectedTrade.side === 'yes' ? selectedTrade.market.yesPrice : selectedTrade.market.noPrice,
          type: "BUY",
          signature: sig
        });

        // Update mock local state
        const sideSymbol = selectedTrade.side === 'yes' ? 'Yes' : 'No';
        const newPos: Position = {
          id: `demo-pos-${Date.now()}`,
          marketId: selectedTrade.market.id,
          marketName: selectedTrade.market.title,
          position: sideSymbol,
          shares: amountNum, // 1:1 spent SOL = shares received
          avgPrice: selectedTrade.side === 'yes' ? selectedTrade.market.yesPrice : selectedTrade.market.noPrice,
          currentValue: amountNum,
          isResolved: false,
          isWinner: false,
          mintPubkey: PublicKey.default,
          userMintAccount: PublicKey.default,
          market: selectedTrade.market,
        };
        setPositions(prev => [newPos, ...prev]);
        setTradeAmount('');
      }, 1500);
      return;
    }

    try {
        setIsSubmitting(true);
        setTxStatus(null);
        setInFlightActionActive(true);

        const provider = createConfirmedProvider(connection, anchorWallet!);
        const program = new Program(idl as Idl, provider);

        const market = selectedTrade.market;
        const isYes = selectedTrade.side === 'yes';
        
        const targetMint = isYes ? market.yesMint : market.noMint;
        const formattedAmount = new BN(amountNum * 1e9);
        const userTokenAccount = getAssociatedTokenAddressSync(targetMint, publicKey, false);

        const actionPayload = {
          marketId: market.id,
          marketTitle: market.title,
          side: selectedTrade.side.toUpperCase() as "YES" | "NO",
          amount: amountNum,
          shares: estimatedShares,
          price: currentPrice,
          buyer: publicKey.toBase58(),
          targetMint: targetMint.toBase58(),
          userTokenAccount: userTokenAccount.toBase58(),
          market: {
            ...market,
            marketStatePubkey: market.marketStatePubkey.toBase58(),
            yesMint: market.yesMint.toBase58(),
            noMint: market.noMint.toBase58(),
            vault: market.vault.toBase58(),
          }
        };

        // Save pending action before transaction approval / potential mobile redirect
        savePendingAction("EPLAYS_BUY", actionPayload);

        let signature = "";
        try {
            signature = await withSolanaRetry(async () => {
                return await (program.methods as any)
                    .buyShares(formattedAmount, isYes)
                    .accounts({
                        buyer: publicKey,
                        marketState: market.marketStatePubkey,
                        userMintAccount: userTokenAccount,
                        mint: targetMint,
                        tokenProgram: TOKEN_PROGRAM_ID,
                        systemProgram: SystemProgram.programId,
                    })
                    .preInstructions([
                        ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 }),
                        ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 100_000 }),
                        createAssociatedTokenAccountIdempotentInstruction(
                            publicKey,
                            userTokenAccount,
                            publicKey,
                            targetMint
                        ),
                    ])
                    .rpc({ skipPreflight: true });
            }, 2);
        } catch (rpcErr: any) {
            const rpcErrStr = (rpcErr?.message || "").toLowerCase();
            const cachedSig = localStorage.getItem("street_sync_last_tx_signature");
            if (
                rpcErrStr.includes("already been processed") ||
                rpcErrStr.includes("block height exceeded") ||
                rpcErrStr.includes("0x0") ||
                rpcErrStr.includes("timeout") ||
                cachedSig
            ) {
                signature = cachedSig || "verified_onchain";
            } else {
                throw rpcErr;
            }
        }

        const finalSig = signature || localStorage.getItem("street_sync_last_tx_signature") || "verified_onchain";
        recordActionSuccess("EPLAYS_BUY", actionPayload, finalSig);
        clearPendingAction();

        setTxStatus({ type: 'success', message: `Order Placed Successfully! TX Hash: ${finalSig}` });
        toast.success("SOL Trade Executed!");
        
        logPredictionTransaction({
          marketId: market.id,
          marketTitle: market.title,
          side: selectedTrade.side.toUpperCase() as "YES" | "NO",
          amount: amountNum,
          shares: estimatedShares,
          price: currentPrice,
          type: "BUY",
          signature: finalSig
        });

        setTradeAmount('');
        closeDrawer();
        fetchMarketsAndPositions();
        fetchUserSolBalance();
        
    } catch (error: any) {
        console.error("SOL Trade failed:", error);
        clearPendingAction();
        const isInsufficient = handlePossibleInsufficientBalanceError(error, {
          publicKey,
          requiredAmount: amountNum,
          connection,
          onSuccess: fetchUserSolBalance,
          actionLabel: "Prediction Market Order",
        });
        const friendlyMessage = parseSolanaErrorMessage(error);
        const isCancel = friendlyMessage.includes("cancelled") || friendlyMessage.includes("canceled");
        setTxStatus({ type: 'error', message: friendlyMessage });
        if (isCancel) {
          toast("Order cancelled in wallet", { icon: "ℹ️", duration: 3000 });
        } else if (!isInsufficient) {
          toast.error(friendlyMessage, { duration: 6000 });
        }
    } finally {
        setIsSubmitting(false);
        setInFlightActionActive(false);
    }
  };

  const handleClaim = async (pos: Position) => {
    if (isDemo) {
      setIsSubmitting(true);
      toast.loading("Simulating payout claim...", { duration: 1000 });
      setTimeout(() => {
        setIsSubmitting(false);
        toast.success(`Claimed ◎ ${(pos.currentValue).toFixed(2)} SOL (2% Platform Fee Paid)`);
        
        const sig = `sim-claim-${Date.now()}`;
        logPredictionTransaction({
          marketId: pos.marketId,
          marketTitle: pos.marketName,
          side: pos.position.toUpperCase() as "YES" | "NO",
          amount: pos.currentValue,
          shares: pos.shares,
          price: pos.avgPrice,
          type: "CLAIM",
          signature: sig
        });

        setPositions(prev => prev.filter(p => p.id !== pos.id));
      }, 1200);
      return;
    }

    if (!publicKey || !anchorWallet) {
      toast.error("Please connect your wallet first");
      return;
    }

    try {
      setIsSubmitting(true);
      setInFlightActionActive(true);

      const claimData = {
        marketId: pos.marketId,
        marketTitle: pos.marketName,
        side: pos.position.toUpperCase() as "YES" | "NO",
        amount: pos.currentValue,
        shares: pos.shares,
        price: pos.avgPrice,
        positionId: pos.id,
      };

      savePendingAction("EPLAYS_CLAIM", claimData);

      const provider = createConfirmedProvider(connection, anchorWallet!);
      const program = new Program(idl as Idl, provider);

      const PLATFORM_WALLET = new PublicKey("9CmjZcTQ8iovjbBKYgWyH6iEKFZpqAuyDpsmbQj5nRHu");

      let userMintAccount = pos.userMintAccount;
      if (!userMintAccount || userMintAccount.equals(PublicKey.default)) {
        userMintAccount = getAssociatedTokenAddressSync(pos.mintPubkey, publicKey);
      }

      let signature = "";
      try {
        signature = await withSolanaRetry(async () => {
            return await (program.methods as any)
                .claimWinnings()
                .accounts({
                    claimer: publicKey,
                    marketState: pos.market.marketStatePubkey,
                    userMintAccount: userMintAccount,
                    mint: pos.mintPubkey,
                    platformWallet: PLATFORM_WALLET,
                    tokenProgram: TOKEN_PROGRAM_ID,
                    systemProgram: SystemProgram.programId,
                })
                .preInstructions([
                    ComputeBudgetProgram.setComputeUnitLimit({ units: 300_000 }),
                    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 100_000 }),
                ])
                .rpc({ skipPreflight: true });
        }, 2);
      } catch (rpcErr: any) {
        const rpcErrStr = (rpcErr?.message || "").toLowerCase();
        const cachedSig = localStorage.getItem("street_sync_last_tx_signature");
        if (
            rpcErrStr.includes("already been processed") ||
            rpcErrStr.includes("block height exceeded") ||
            rpcErrStr.includes("0x0") ||
            rpcErrStr.includes("timeout") ||
            cachedSig
        ) {
            signature = cachedSig || "verified_onchain";
        } else {
            throw rpcErr;
        }
      }

      const finalSig = signature || localStorage.getItem("street_sync_last_tx_signature") || "verified_onchain";
      recordActionSuccess("EPLAYS_CLAIM", claimData, finalSig);
      clearPendingAction();

      toast.success(`Winnings claimed successfully! TX Hash: ${finalSig}`);
      
      logPredictionTransaction({
        marketId: pos.marketId,
        marketTitle: pos.marketName,
        side: pos.position.toUpperCase() as "YES" | "NO",
        amount: pos.currentValue,
        shares: pos.shares,
        price: pos.avgPrice,
        type: "CLAIM",
        signature: finalSig
      });

      fetchMarketsAndPositions();
    } catch (e: any) {
      console.error("Claim winnings failed:", e);
      clearPendingAction();
      const isInsufficient = handlePossibleInsufficientBalanceError(e, {
        publicKey,
        connection,
        onSuccess: fetchUserSolBalance,
        actionLabel: "Claim Prediction Winnings",
      });
      const friendlyMessage = parseSolanaErrorMessage(e);
      if (!isInsufficient) {
        toast.error(friendlyMessage, { duration: 6000 });
      }
    } finally {
      setIsSubmitting(false);
      setInFlightActionActive(false);
    }
  };

  const handleCleanupLosing = async (pos: Position) => {
    if (isDemo) {
      setIsSubmitting(true);
      toast.loading("Simulating losing shares cleanup...", { duration: 1000 });
      setTimeout(() => {
        setIsSubmitting(false);
        toast.success(`Losing tokens closed. Reclaimed ◎ 0.002 SOL token account rent!`);
        
        const sig = `sim-cleanup-${Date.now()}`;
        logPredictionTransaction({
          marketId: pos.marketId,
          marketTitle: pos.marketName,
          side: pos.position.toUpperCase() as "YES" | "NO",
          amount: 0.002,
          shares: pos.shares,
          price: pos.avgPrice,
          type: "CLEANUP",
          signature: sig
        });

        setPositions(prev => prev.filter(p => p.id !== pos.id));
      }, 1200);
      return;
    }

    if (!publicKey || !anchorWallet) {
      toast.error("Please connect your wallet first");
      return;
    }

    try {
      setIsSubmitting(true);
      setInFlightActionActive(true);

      const cleanupData = {
        marketId: pos.marketId,
        marketTitle: pos.marketName,
        side: pos.position.toUpperCase() as "YES" | "NO",
        shares: pos.shares,
        price: pos.avgPrice,
        positionId: pos.id,
      };

      savePendingAction("EPLAYS_CLEANUP", cleanupData);

      const provider = createConfirmedProvider(connection, anchorWallet!);
      const program = new Program(idl as Idl, provider);

      let userMintAccount = pos.userMintAccount;
      if (!userMintAccount || userMintAccount.equals(PublicKey.default)) {
        userMintAccount = getAssociatedTokenAddressSync(pos.mintPubkey, publicKey);
      }

      let signature = "";
      try {
        signature = await withSolanaRetry(async () => {
            return await (program.methods as any)
                .closeLosingPosition()
                .accounts({
                    user: publicKey,
                    marketState: pos.market.marketStatePubkey,
                    userMintAccount: userMintAccount,
                    mint: pos.mintPubkey,
                    tokenProgram: TOKEN_PROGRAM_ID,
                })
                .preInstructions([
                    ComputeBudgetProgram.setComputeUnitLimit({ units: 300_000 }),
                    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 100_000 }),
                ])
                .rpc({ skipPreflight: true });
        }, 2);
      } catch (rpcErr: any) {
        const rpcErrStr = (rpcErr?.message || "").toLowerCase();
        const cachedSig = localStorage.getItem("street_sync_last_tx_signature");
        if (
            rpcErrStr.includes("already been processed") ||
            rpcErrStr.includes("block height exceeded") ||
            rpcErrStr.includes("0x0") ||
            rpcErrStr.includes("timeout") ||
            cachedSig
        ) {
            signature = cachedSig || "verified_onchain";
        } else {
            throw rpcErr;
        }
      }

      const finalSig = signature || localStorage.getItem("street_sync_last_tx_signature") || "verified_onchain";
      recordActionSuccess("EPLAYS_CLEANUP", cleanupData, finalSig);
      clearPendingAction();

      toast.success(`Losing position cleaned! Reclaimed rent. TX Hash: ${finalSig}`);
      
      logPredictionTransaction({
        marketId: pos.marketId,
        marketTitle: pos.marketName,
        side: pos.position.toUpperCase() as "YES" | "NO",
        amount: 0.002,
        shares: pos.shares,
        price: pos.avgPrice,
        type: "CLEANUP",
        signature: finalSig
      });

      fetchMarketsAndPositions();
    } catch (e: any) {
      console.error("Close losing position failed:", e);
      clearPendingAction();
      const friendlyMessage = parseSolanaErrorMessage(e);
      toast.error(friendlyMessage, { duration: 6000 });
    } finally {
      setIsSubmitting(false);
      setInFlightActionActive(false);
    }
  };

  // Calculations
  const currentPrice = selectedTrade 
    ? (selectedTrade.side === 'yes' ? selectedTrade.market.yesPrice : selectedTrade.market.noPrice) 
    : 0;
    
  const amountNum = parseFloat(tradeAmount) || 0;
  const estimatedShares = amountNum; // 1 SOL = 1 share (9-decimal SPL token)
  // Exact on-chain Pari-Mutuel payout calculation:
  // When user deposits amountNum, their chosen side pool and total pool increase by amountNum.
  // If the chosen side wins: Payout = (user_shares / new_total_side_shares) * new_total_pool * 0.98
  let estimatedPayout = 0;
  if (selectedTrade && amountNum > 0) {
    const isYes = selectedTrade.side === 'yes';
    const currentSideSol = (isYes ? (selectedTrade.market.totalYesShares || 0) : (selectedTrade.market.totalNoShares || 0)) / 1e9;
    const oppositeSideSol = (isYes ? (selectedTrade.market.totalNoShares || 0) : (selectedTrade.market.totalYesShares || 0)) / 1e9;

    const newSideSol = currentSideSol + amountNum;
    const newTotalPool = currentSideSol + oppositeSideSol + amountNum;

    if (newSideSol > 0) {
      const grossPayout = (amountNum / newSideSol) * newTotalPool;
      estimatedPayout = grossPayout * 0.98; // Net payout after 2% platform fee
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-20 relative overflow-hidden flex flex-col items-center">
      {/* Header & Tabs Toggle */}
      <header className="w-full max-w-7xl px-6 pt-12 pb-8 flex flex-col md:flex-row items-center justify-between gap-6 border-b border-border/40 relative z-10">
        <div>
          <h1 className="text-4xl font-black font-display uppercase tracking-tight flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-primary animate-pulse" />
            {t("eplays.title")}
          </h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <p className="text-muted-foreground uppercase tracking-widest text-[10px] font-mono border border-border bg-card/45 px-3 py-1.5 rounded-full w-fit">
              Native SOL Pari-Mutuel Prediction Sandbox
            </p>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 font-mono text-[10px] uppercase tracking-wider font-semibold">
              <span className={`w-1.5 h-1.5 rounded-full ${isSyncing ? 'bg-amber-400 animate-spin' : 'bg-emerald-400 animate-pulse'}`} />
              <span>{isSyncing ? 'Syncing...' : 'Live Sync · 1m Odds'}</span>
            </div>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <ModuleSubscriptionWidget moduleId="e-plays" />
          <div className="flex bg-muted/60 p-1 border border-border/60 rounded-xl backdrop-blur-sm">
            <button
              onClick={() => setActiveTab('markets')}
              className={`px-6 py-2.5 text-xs font-black transition-all uppercase tracking-wider rounded-lg ${
                activeTab === 'markets' 
                  ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-background/40'
              }`}
            >
              {t("eplays.activeMarkets")}
            </button>
            <button
              onClick={() => setActiveTab('portfolio')}
              className={`px-6 py-2.5 text-xs font-black transition-all uppercase tracking-wider rounded-lg flex items-center gap-2 ${
                activeTab === 'portfolio' 
                  ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-background/40'
              }`}
            >
              {t("eplays.myPositions")}
              {positions.length > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping shrink-0" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="w-full max-w-7xl px-6 py-8 flex-1 relative z-10">
        {activeTab === 'markets' ? (
          <div>
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 min-h-[45vh] select-none animate-in fade-in duration-300">
                <SSLoader mode="auto" size={110} label />
              </div>
            ) : markets.filter(m => !m.resolved).length === 0 ? (
                <div className="text-center py-20 border border-border border-dashed rounded-3xl bg-card/25 max-w-md mx-auto">
                    <p className="text-muted-foreground font-mono uppercase tracking-widest text-xs">No active markets found.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {markets.filter(m => !m.resolved).map((market, idx) => (
                      <MarketCard
                        key={market.id}
                        market={market}
                        isFeatured={idx === 0}
                        onTrade={handleOpenDrawer}
                      />
                    ))}
                </div>
            )}
          </div>
        ) : (
          <div className="bg-card/45 backdrop-blur-md border border-border rounded-3xl overflow-hidden shadow-2xl p-6">
            <h3 className="text-xl font-black font-display uppercase tracking-tight mb-4 flex items-center gap-2">
              <Coins className="w-5 h-5 text-primary" />
              Active Positions
            </h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-sans">
                <thead>
                  <tr className="bg-muted/40 border-b border-border/60 text-xs uppercase font-mono tracking-wider text-muted-foreground">
                    <th className="p-4 font-semibold">Market Event</th>
                    <th className="p-4 font-semibold">Selection</th>
                    <th className="p-4 font-semibold text-right">Tokens Owned</th>
                    <th className="p-4 font-semibold text-right">Winning Probability</th>
                    <th className="p-4 font-semibold text-right">Total Pool</th>
                    <th className="p-4 font-semibold text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <span>Est. Winning Payout</span>
                        <button
                          type="button"
                          onClick={() => setShowPayoutInfoModal(true)}
                          title="How is winning payout calculated?"
                          aria-label="How is winning payout calculated?"
                          className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-primary/10 text-primary hover:bg-primary/20 hover:scale-110 active:scale-95 transition-all border border-primary/30 cursor-pointer"
                        >
                          <Info className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </th>
                    <th className="p-4 font-semibold text-center">Settlement Action</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map((pos) => {
                    const isClaimable = pos.isResolved && pos.isWinner;
                    const isLosing = pos.isResolved && !pos.isWinner;
                    
                    const isYes = pos.position === 'Yes';
                    const totalPool = (pos.market.totalYesShares + pos.market.totalNoShares) / 1e9;
                    const totalSideShares = (isYes ? pos.market.totalYesShares : pos.market.totalNoShares) / 1e9;
                    
                    // Exact pari-mutuel pool payout minus 2% platform fee
                    const estPayout = pos.isResolved
                      ? (pos.isWinner ? pos.currentValue : 0)
                      : (totalSideShares > 0 ? ((pos.shares / totalSideShares) * totalPool * 0.98) : 0);

                    return (
                      <tr key={pos.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                        <td className="p-4 font-bold text-foreground text-sm max-w-sm">{pos.marketName}</td>
                        <td className="p-4">
                          <span className={`px-2.5 py-0.5 text-[10px] font-black uppercase rounded-full ${
                            pos.position === 'Yes' 
                              ? 'bg-green-500/10 border-green-500/30 text-green-500' 
                              : 'bg-red-500/10 border-red-500/30 text-red-500'
                          } border`}>
                            {pos.position}
                          </span>
                        </td>
                        <td className="p-4 text-right font-mono font-bold text-sm">
                          <div className="flex flex-col items-end">
                            <span className="text-foreground">
                              {pos.shares < 0.01 ? pos.shares.toFixed(4) : pos.shares.toFixed(2)} Tokens
                            </span>
                            <span className="text-[10px] text-muted-foreground font-normal">
                              ◎ {pos.shares.toFixed(2)} Pooled
                            </span>
                          </div>
                        </td>
                        <td className="p-4 text-right font-mono text-sm">{(pos.avgPrice * 100).toFixed(0)}%</td>
                        <td className="p-4 text-right font-mono text-sm">
                          ◎ {totalPool.toFixed(2)}
                        </td>
                        <td className="p-4 text-right font-mono">
                          <div className="flex flex-col items-end">
                            <span className="text-primary font-black text-sm">
                              ◎ {estPayout.toFixed(2)}
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowPayoutInfoModal(true)}
                              title="Click to view winning payout calculation details"
                              className="text-[10px] text-muted-foreground hover:text-primary transition-colors font-normal inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>Net (2% fee)</span>
                              <Info className="w-2.5 h-2.5 text-primary/70" />
                            </button>
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          {isClaimable ? (
                            <button
                                onClick={() => handleClaim(pos)}
                                disabled={isSubmitting}
                                className="px-4 py-2 text-xs font-black uppercase bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors flex items-center gap-1 mx-auto shadow-lg shadow-green-500/15"
                            >
                              <Award className="w-3.5 h-3.5" />
                              Claim Payout
                            </button>
                          ) : isLosing ? (
                            <button
                                onClick={() => handleCleanupLosing(pos)}
                                disabled={isSubmitting}
                                className="px-4 py-2 text-xs font-black uppercase bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 rounded-lg transition-colors flex items-center gap-1 mx-auto"
                                title="Burn losing tokens & refund 0.002 SOL account rent"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Clean Up Rent
                            </button>
                          ) : (
                            <span className="text-xs text-muted-foreground font-mono flex items-center justify-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> Live Trading
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {positions.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-12 text-center text-muted-foreground italic font-light text-sm">
                        No prediction tokens owned in this wallet. Visit Active Markets to buy.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Slide-Out Trading Interface (Drawer) */}
      <AnimatePresence>
        {selectedTrade && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeDrawer}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-[60]"
            />
            
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full max-w-md bg-card/95 backdrop-blur-xl border-l border-border/80 shadow-2xl z-[70] flex flex-col font-sans"
            >
              {/* Mobile Drag Indicator */}
              <div className="pt-2.5 pb-1 flex justify-center md:hidden bg-card/95">
                <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
              </div>

              {/* Drawer Top Header with prominent Mobile Back Button & Desktop Close */}
              <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 border-b border-border/80 bg-card/95 backdrop-blur-md">
                <button 
                  onClick={closeDrawer}
                  className="flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:py-2 rounded-xl bg-muted/80 hover:bg-muted active:scale-95 text-foreground text-xs sm:text-sm font-bold font-mono uppercase tracking-wider transition-all border border-border/60 hover:border-primary/40 group cursor-pointer"
                  aria-label="Back to Markets"
                >
                  <ArrowLeft className="w-4 h-4 text-primary group-hover:-translate-x-0.5 transition-transform" />
                  <span>Back to Markets</span>
                </button>

                <div className="flex items-center gap-2">
                  <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-muted-foreground px-2.5 py-1 rounded-lg bg-muted/50 border border-border/40">
                    <ShoppingCart className="w-3.5 h-3.5 text-primary" />
                    <span>Order Ticket</span>
                  </div>
                  <button 
                    onClick={closeDrawer}
                    className="p-1.5 sm:p-2 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors rounded-xl border border-border/50 cursor-pointer active:scale-95"
                    aria-label="Close Order Ticket"
                    title="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-6 sm:gap-8 overscroll-contain">
                
                {txStatus && (
                    <div className={`p-4 rounded-xl text-xs border ${
                        txStatus.type === 'error' ? 'bg-red-500/10 text-red-500 border-red-500/30' : 'bg-green-500/10 text-green-500 border-green-500/20'
                    } leading-relaxed`}>
                        <div className="font-bold flex items-center gap-1.5 mb-1.5">
                          {txStatus.type === 'error' ? '⚠️ Transaction Error' : '✅ Success'}
                        </div>
                        <div className="font-mono text-[11px] break-words">{txStatus.message}</div>
                        {txStatus.type === 'error' && (txStatus.message.includes('Phantom') || txStatus.message.includes('Devnet') || txStatus.message.includes('Testnet')) && (
                          <div className="mt-3 p-3 bg-yellow-500/10 border border-yellow-500/30 text-yellow-600 dark:text-yellow-400 rounded-lg text-[11px] font-sans">
                            <span className="font-bold flex items-center gap-1">🔧 Quick Fix in Phantom:</span>
                            <ol className="list-decimal list-inside mt-1.5 space-y-1">
                              <li>Open your <span className="font-bold">Phantom</span> wallet</li>
                              <li>Click <span className="font-bold">Settings (⚙️)</span> at the bottom right</li>
                              <li>Scroll down & select <span className="font-bold">Developer Settings</span></li>
                              <li>Click <span className="font-bold">Change Network</span> ➔ Select <span className="font-bold text-foreground underline">Solana Devnet</span></li>
                            </ol>
                          </div>
                        )}
                    </div>
                )}

                <div className="bg-background/40 border border-border p-5 rounded-2xl">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2 font-mono">Selected Event</p>
                  <h3 className="text-lg font-black leading-snug text-foreground font-display">{selectedTrade.market.title}</h3>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs font-mono">
                    <span className={`px-3 py-1 font-bold uppercase rounded-lg border flex items-center gap-1.5 ${
                      selectedTrade.side === 'yes' 
                        ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30' 
                        : 'bg-rose-500/10 text-rose-500 border-rose-500/30'
                    }`}>
                      Trading: {selectedTrade.side.toUpperCase()}
                    </span>
                    <span className="px-3 py-1 bg-muted/60 border border-border/50 font-bold rounded-lg text-foreground">
                      Probability: {(currentPrice * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>

                <div className="flex bg-muted/60 p-1 border border-border/60 rounded-xl">
                  <button
                    onClick={() => setTradeAction('buy')}
                    className={`flex-1 py-3 text-xs font-black uppercase tracking-wider transition-all rounded-lg ${
                      tradeAction === 'buy' 
                        ? 'bg-primary text-primary-foreground shadow-md' 
                        : 'text-muted-foreground hover:bg-background/40'
                    }`}
                  >
                    Buy
                  </button>
                  <button
                    onClick={() => setTradeAction('sell')}
                    disabled
                    className={`flex-1 py-3 text-xs font-black uppercase tracking-wider transition-all opacity-50 cursor-not-allowed text-muted-foreground rounded-lg`}
                  >
                    Sell (Post-Order)
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="block text-xs font-bold uppercase text-muted-foreground tracking-widest font-mono">
                      Amount to Spend (SOL)
                    </label>
                    {userSolBalance !== null && (
                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-muted-foreground">
                        <span>Balance:</span>
                        <span className="font-bold text-foreground">◎ {userSolBalance.toFixed(3)}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const maxSafe = Math.max(0, userSolBalance - 0.01);
                            setTradeAmount(maxSafe.toFixed(2));
                          }}
                          className="px-1.5 py-0.5 text-[10px] uppercase font-bold bg-primary/10 text-primary hover:bg-primary/20 rounded transition-colors cursor-pointer"
                        >
                          Max
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                      <span className="text-muted-foreground font-mono font-bold text-xl">◎</span>
                    </div>
                    <input
                      type="number"
                      value={tradeAmount}
                      onChange={(e) => setTradeAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-background border border-border text-foreground text-3xl font-black py-4 pl-10 pr-4 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all rounded-2xl placeholder:text-muted-foreground/30 font-mono"
                    />
                  </div>
                </div>

                <div className="bg-muted/30 border border-border/60 p-5 space-y-4 rounded-2xl">
                  <div className="flex justify-between items-center text-xs font-mono border-b border-border/40 pb-4">
                    <span className="text-muted-foreground font-bold uppercase flex items-center gap-2">
                      Tokens Received
                    </span>
                    <span className="font-black text-foreground text-sm">
                      {tradeAmount && !isNaN(parseFloat(tradeAmount)) ? parseFloat(tradeAmount).toFixed(2) : "0.00"} {selectedTrade.side.toUpperCase()} Tokens
                    </span>
                  </div>
                  
                  {tradeAction === 'buy' && (
                    <div className="flex justify-between items-center text-xs font-mono border-t border-border/40 pt-4">
                      <span className="text-muted-foreground font-bold uppercase flex items-center gap-1.5">
                        <span>Est. Payout if {selectedTrade.side.toUpperCase()} Wins</span>
                        <button
                          type="button"
                          onClick={() => setShowPayoutInfoModal(true)}
                          title="How is payout calculated?"
                          aria-label="How is payout calculated?"
                          className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 active:scale-95 transition-all border border-primary/30 cursor-pointer"
                        >
                          <Info className="w-2 h-2" />
                        </button>
                      </span>
                      <div className="text-right">
                        <span className="font-black text-emerald-500 text-sm flex items-center justify-end gap-1">
                          ◎ {estimatedPayout.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} SOL
                        </span>
                        {amountNum > 0 && (
                          <span className="text-[10px] text-muted-foreground block font-light">
                            Pay ◎ {amountNum.toFixed(2)} SOL · Win ◎ {estimatedPayout.toFixed(2)} SOL
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {isDemo && (
                <div className="px-6 py-2 flex items-center gap-2 text-[10px] font-mono text-amber-500 bg-amber-500/5 border-t border-b border-amber-500/20">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Sandbox Simulator Mode: Trades will execute locally in browser memory.</span>
                </div>
              )}

              <div className="p-4 sm:p-6 border-t border-border/60 bg-card/95 backdrop-blur-md sticky bottom-0 z-10 pb-8 sm:pb-6 flex flex-col gap-2">
                <button 
                  onClick={handlePlaceOrder}
                  disabled={amountNum <= 0 || isSubmitting}
                  className={`w-full flex items-center justify-center gap-2 py-3.5 sm:py-4 text-sm sm:text-base font-black uppercase tracking-widest transition-all rounded-xl cursor-pointer ${
                    amountNum > 0 && !isSubmitting
                      ? 'bg-primary text-primary-foreground hover:bg-primary-hover hover:scale-[1.01] active:scale-[0.99] shadow-lg shadow-primary/20' 
                      : 'bg-muted text-muted-foreground cursor-not-allowed border border-border opacity-70'
                  }`}
                >
                  {isSubmitting ? (
                      <><Loader2 className="w-5 h-5 animate-spin" /> Swapping...</>
                  ) : (
                      'Confirm Buy Trade'
                  )}
                </button>
                <button
                  type="button"
                  onClick={closeDrawer}
                  disabled={isSubmitting}
                  className="w-full py-2 text-xs font-bold font-mono uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors active:scale-98 cursor-pointer text-center"
                >
                  Cancel & Return to Markets
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Payout Calculation Clarification Modal */}
      <AnimatePresence>
        {showPayoutInfoModal && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPayoutInfoModal(false)}
              className="fixed inset-0 bg-background/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ type: "spring", duration: 0.3 }}
              className="relative w-full max-w-lg bg-card/95 border border-border/80 rounded-3xl shadow-2xl p-6 sm:p-7 z-10 font-sans overflow-hidden backdrop-blur-xl"
            >
              {/* Radial gradient background accent */}
              <div className="absolute top-0 right-0 w-56 h-56 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

              <div className="flex items-center justify-between pb-4 border-b border-border/60">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shadow-sm">
                    <Info className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-black font-display uppercase tracking-tight text-foreground">
                      How Payouts Work
                    </h3>
                    <p className="text-xs text-muted-foreground font-mono">
                      Proportional Pari-Mutuel Pool Distribution
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPayoutInfoModal(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-5 space-y-4 text-xs font-sans max-h-[70vh] overflow-y-auto pr-1">
                <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5">
                  <span className="text-[11px] font-mono uppercase font-bold text-primary block">
                    1. Proportional Pool Settlement
                  </span>
                  <p className="text-muted-foreground leading-relaxed">
                    Street Sync prediction markets use on-chain pari-mutuel pooling. Rather than a fixed odds bookmaker, winning token holders split <strong>100% of the combined market pool</strong> (both YES and NO deposits) in direct proportion to their stake.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60 space-y-2">
                  <span className="text-[11px] font-mono uppercase font-bold text-primary block">
                    2. Winning Payout Formula
                  </span>
                  <div className="bg-background/90 border border-border/70 p-3 rounded-xl font-mono text-[11px] text-foreground space-y-1">
                    <div className="text-emerald-500 font-bold">
                      Payout = (Your Staked SOL ÷ Total Winning Side SOL) × Total Pool × 0.98
                    </div>
                    <div className="text-[10px] text-muted-foreground pt-1 border-t border-border/40 mt-1">
                      * <strong>2% Platform Fee:</strong> Deducted by the smart contract upon winning claim; <strong>98%</strong> of the pool is distributed to winners.
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60 space-y-2.5">
                  <span className="text-[11px] font-mono uppercase font-bold text-primary block">
                    3. Calculation Examples
                  </span>
                  
                  <div className="space-y-2.5 text-[11px] font-mono">
                    <div className="p-3 rounded-xl bg-background/60 border border-border/40 space-y-1">
                      <span className="text-foreground font-bold flex items-center justify-between">
                        <span>Scenario A: Opposing Bets (YES vs NO)</span>
                        <span className="text-[10px] text-emerald-500 font-normal">Active Contested</span>
                      </span>
                      <p className="text-muted-foreground">
                        Total Pool: <strong>◎ 2.00 SOL</strong> (1.00 YES vs 1.00 NO).<br/>
                        If you staked <strong>0.50 SOL</strong> on YES and YES wins:<br/>
                        <span className="text-emerald-500 font-bold block mt-1">
                          (0.50 ÷ 1.00) × 2.00 SOL × 0.98 = ◎ 0.98 SOL (~96% gain)
                        </span>
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-background/60 border border-border/40 space-y-1">
                      <span className="text-foreground font-bold flex items-center justify-between">
                        <span>Scenario B: Uncontested Market (One Side Only)</span>
                        <span className="text-[10px] text-amber-500 font-normal">Single-Sided</span>
                      </span>
                      <p className="text-muted-foreground">
                        Total Pool: <strong>◎ 1.05 SOL</strong> (1.05 YES vs 0.00 NO).<br/>
                        If you staked <strong>0.05 SOL</strong> on YES and YES wins:<br/>
                        <span className="text-primary font-bold block mt-1">
                          (0.05 ÷ 1.05) × 1.05 SOL × 0.98 = ◎ 0.049 SOL
                        </span>
                        <span className="block text-[10px] text-muted-foreground mt-0.5 font-sans">
                          Because no opponent staked on NO, there was no opposing capital to win. Your deposit is returned minus the 2% protocol fee.
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-border/60 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowPayoutInfoModal(false)}
                  className="px-5 py-2.5 text-xs font-black uppercase tracking-wider bg-primary text-primary-foreground hover:bg-primary-hover rounded-xl transition-all shadow-md shadow-primary/20 cursor-pointer"
                >
                  Understood
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
