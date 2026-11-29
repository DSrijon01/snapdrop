"use client";

import React, { useState, useEffect } from "react";
import { useSubscription } from "@/context/SubscriptionContext";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ShieldAlert, Sparkles, Zap, CheckCircle2, PiggyBank, Award, Calculator, Vault, BarChart3, Coins, Building2 } from "lucide-react";
import Link from "next/link";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { ProStatusBar } from "@/components/global/subscription/SubscriptionCountdown";
import { SSLoader } from "@/components/global/theme-logo/SSLoader";
import { StakingDashboard } from "../StakingDashboard";
import { LendingBorrowingDashboard } from "./bnl";
import { StockLendingDashboard } from "./sbl";

// Mock yield curves
const MOCK_PRO_STAKING_DATA = [
  { lockupPeriod: "Flex", apr: 4.8 },
  { lockupPeriod: "15d", apr: 7.2 },
  { lockupPeriod: "30d", apr: 10.5 },
  { lockupPeriod: "60d", apr: 12.8 },
  { lockupPeriod: "90d", apr: 15.4 },
  { lockupPeriod: "180d", apr: 18.2 },
  { lockupPeriod: "365d", apr: 24.5 },
];

export function SnblPro() {
  const { hasAccess, openSubscriptionModal, loading } = useSubscription();
  const [isMounted, setIsMounted] = useState(false);
  const [devAccessOverride, setDevAccessOverride] = useState(false);
  const [activeTab, setActiveTab] = useState<"credit-line" | "stocks" | "savings" | "analytics">("credit-line");

  // Visibility toggles to keep UI clean and lean without deleting code
  const SHOW_TOP_CARD = false;
  const SHOW_LIQUID_STAKING_AND_ANALYTICS = false;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted || loading) {
    return (
      <div className="flex min-h-[65dvh] h-full w-full bg-background items-center justify-center">
        <SSLoader mode="auto" size={110} label />
      </div>
    );
  }

  const access = devAccessOverride || hasAccess("snbl");

  return (
    <div className="min-h-screen bg-background text-foreground pb-20 relative overflow-hidden flex flex-col items-center">
      {/* Background Neon glows */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/4 w-[30rem] h-[30rem] bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="w-full max-w-7xl px-4 sm:px-6 pt-6 sm:pt-12 pb-4 sm:pb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/40 relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
          <Link
            href="/snbl"
            className="flex items-center gap-2 text-xs sm:text-sm font-mono tracking-widest font-bold uppercase text-muted-foreground hover:text-primary transition-colors group px-2 sm:px-3 py-1.5 -ml-2 rounded-lg hover:bg-muted/50 w-fit"
          >
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 group-hover:-translate-x-1 transition-transform" />
            <span>Go Back to Staking</span>
          </Link>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black font-display uppercase tracking-tight flex items-center gap-2">
              <Zap className="w-6 h-6 sm:w-7 sm:h-7 text-primary animate-pulse" />
              SS Staking Pro
            </h1>
            <p className="text-muted-foreground text-[11px] sm:text-xs uppercase tracking-wider font-mono mt-0.5">
              Decentralized Money Markets • Crypto-Backed (CBL) & Securities-Backed (SBL) Lending
            </p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-7xl px-4 sm:px-6 py-4 sm:py-6 flex-1 relative z-10">
        <ProStatusBar moduleId="snbl" />
        <AnimatePresence mode="wait">
          {!access ? (
            /* LOCKED SCREEN */
            <motion.div
              key="locked"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-md mx-auto mt-12 bg-card/45 backdrop-blur-md border border-border/80 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-xl pointer-events-none" />
              
              <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-center text-red-500 mx-auto mb-6">
                <ShieldAlert size={32} />
              </div>

              <h2 className="text-2xl font-black font-display uppercase tracking-tight text-foreground mb-2">
                Pro Access Locked
              </h2>
              <p className="text-muted-foreground text-sm font-mono uppercase tracking-wide mb-6">
                Subscription Required
              </p>

              <div className="bg-muted/40 border border-border/60 rounded-2xl p-4 mb-6 text-left space-y-3">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Subscribe to the SS Staking Pro tier starting from <strong>0.01 SOL</strong> to unlock:
                </p>
                <ul className="space-y-2 text-xs font-mono uppercase text-foreground/80">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Crypto-Backed Lending (CBL) with Term Loans</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span>Securities-Backed Lending (SBL) Tokenized Equity Vaults</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>Token-2022 Synthetic USDSS Borrow Facilities</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>100% Retained Dividend Rights & Solvency Protections</span>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => openSubscriptionModal("snbl")}
                  className="w-full py-4 bg-primary text-primary-foreground hover:scale-[1.02] active:scale-[0.98] transition-all rounded-xl font-bold uppercase tracking-wider text-sm shadow-lg shadow-primary/20"
                >
                  Choose Plan & Unlock Pro
                </button>
                <button
                  type="button"
                  onClick={() => setDevAccessOverride(true)}
                  className="w-full py-3.5 bg-primary/10 hover:bg-primary/20 border border-primary/30 text-primary rounded-xl font-bold uppercase tracking-wider text-xs transition-all font-mono flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Preview Pro Dashboard (Dev Pass)</span>
                </button>
                <Link
                  href="/snbl"
                  className="w-full py-3.5 bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground border border-border transition-all rounded-xl font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2"
                >
                  Back to Native Staking
                </Link>
              </div>
            </motion.div>
          ) : (
            /* PRO CONTENT */
            <motion.div
              key="authorized"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Top Banner (Hidden to keep UI clean and lean) */}
              {SHOW_TOP_CARD && (
                <div className="bg-primary/5 border border-primary/20 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
                  <div className="flex items-center gap-4 relative z-10">
                    <div className="w-14 h-14 bg-primary/15 rounded-2xl flex items-center justify-center text-primary shrink-0">
                      <Sparkles size={28} />
                    </div>
                    <div>
                      <h2 className="text-xl md:text-2xl font-black font-display uppercase tracking-tight text-foreground">
                        SS Staking Pro Dashboard
                      </h2>
                      <p className="text-muted-foreground text-xs md:text-sm mt-1 max-w-xl">
                        Access the High-Yield Liquidity Vault, simulate dynamic lockup curves, and prepare collateral for borrowing and lending.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3 relative z-10">
                    <div className="bg-card/65 border border-border px-4 py-2.5 rounded-xl text-center">
                      <span className="text-[10px] font-mono text-muted-foreground uppercase block">Boost Factor</span>
                      <span className="text-lg font-black text-emerald-500 font-display">1.50x Weight</span>
                    </div>
                    <div className="bg-card/65 border border-border px-4 py-2.5 rounded-xl text-center">
                      <span className="text-[10px] font-mono text-muted-foreground uppercase block">Max Reward Yield</span>
                      <span className="text-lg font-black text-primary font-display">24.5% APR</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Tabs - Clean, Lean & Focused on Borrow & Lend */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 border-b border-border/40 pb-3">
                {/* 1. Crypto Lending Tab (Primary Yellow) */}
                <button
                  onClick={() => setActiveTab("credit-line")}
                  className={`flex items-center justify-center sm:justify-start gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider font-mono transition-all w-full sm:w-auto ${
                    activeTab === "credit-line"
                      ? "bg-amber-400 text-black shadow-lg shadow-amber-400/25 font-black ring-2 ring-amber-300 border border-amber-300"
                      : "bg-card/40 border border-border/60 hover:bg-amber-500/10 text-muted-foreground hover:text-amber-400"
                  }`}
                >
                  <Coins className={`w-4 h-4 ${activeTab === "credit-line" ? "text-black" : "text-amber-400"}`} />
                  <span>Borrow Against Crypto (CBL)</span>
                </button>

                {/* 2. Securities Lending Tab (Primary Blue) */}
                <button
                  onClick={() => setActiveTab("stocks")}
                  className={`flex items-center justify-center sm:justify-start gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider font-mono transition-all w-full sm:w-auto ${
                    activeTab === "stocks"
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-500/25 font-black ring-2 ring-blue-400 border border-blue-400"
                      : "bg-card/40 border border-border/60 hover:bg-blue-500/10 text-muted-foreground hover:text-blue-400"
                  }`}
                >
                  <Building2 className={`w-4 h-4 ${activeTab === "stocks" ? "text-white" : "text-blue-400"}`} />
                  <span>Borrow Against Stocks (SBL)</span>
                </button>

                {/* Liquid Staking & Analytics Tabs (Hidden to keep UI lean; fully preserved) */}
                {SHOW_LIQUID_STAKING_AND_ANALYTICS && (
                  <>
                    <button
                      onClick={() => setActiveTab("savings")}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider font-mono transition-all ${
                        activeTab === "savings"
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                          : "bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Vault className="w-4 h-4 text-purple-400" />
                      <span>Liquid Staking Vault</span>
                    </button>
                    <button
                      onClick={() => setActiveTab("analytics")}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider font-mono transition-all ${
                        activeTab === "analytics"
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                          : "bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <BarChart3 className="w-4 h-4" />
                      <span>Pro Analytics & Curves</span>
                    </button>
                  </>
                )}
              </div>

              {/* Tab 1: Borrow Against Crypto (CBL) */}
              {activeTab === "credit-line" && <LendingBorrowingDashboard />}

              {/* Tab 2: Borrow Against Tokenized Stocks (SBL) */}
              {activeTab === "stocks" && <StockLendingDashboard />}

              {/* Preserved Liquid Staking Pool */}
              {SHOW_LIQUID_STAKING_AND_ANALYTICS && activeTab === "savings" && (
                <div className="space-y-6">
                  <div className="bg-purple-950/20 border border-purple-500/20 rounded-2xl p-4 flex items-center justify-between text-xs text-muted-foreground font-mono">
                    <div className="flex items-center gap-2 text-purple-300">
                      <Zap className="w-4 h-4 text-primary shrink-0" />
                      <span>
                        <strong>Subscribers-Only Liquidity Vault:</strong> Stake SOL into this pool to receive yield-bearing <strong>ssSOL</strong>. In the next phase, your ssSOL will serve as collateral to borrow USDC without forfeiting staking rewards!
                      </span>
                    </div>
                  </div>
                  <StakingDashboard />
                </div>
              )}

              {/* Tab 2: Yield Curve & Simulators */}
              {activeTab === "analytics" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Yield Curve Chart */}
                  <div className="lg:col-span-2 bg-card/35 backdrop-blur-md border border-border rounded-3xl p-6 space-y-6">
                    <div>
                      <h3 className="font-black font-display uppercase tracking-tight text-lg">
                        Yield Lockup Curve
                      </h3>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">APR percentage based on lockup duration (days)</p>
                    </div>

                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={MOCK_PRO_STAKING_DATA}>
                          <defs>
                            <linearGradient id="colorApr" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                          <XAxis dataKey="lockupPeriod" stroke="#6b7280" fontSize={10} tickLine={false} />
                          <YAxis stroke="#6b7280" fontSize={10} tickLine={false} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "rgba(18, 18, 18, 0.9)",
                              borderColor: "rgba(255,255,255,0.1)",
                              borderRadius: "12px",
                              fontFamily: "monospace",
                              fontSize: "12px",
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="apr"
                            stroke="var(--primary)"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorApr)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Staking Pro Actions */}
                  <div className="bg-card/35 backdrop-blur-md border border-border rounded-3xl p-6 space-y-6">
                    <div>
                      <h3 className="font-black font-display uppercase tracking-tight text-lg">
                        Staking Reward Simulator
                      </h3>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">Yield calculator models</p>
                    </div>

                    <div className="space-y-4">
                      <div className="border border-border/80 rounded-2xl p-4 bg-muted/20 flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <PiggyBank className="w-5 h-5 text-primary" />
                          <div>
                            <p className="text-sm font-semibold text-foreground">Estimated Staked Capital</p>
                            <p className="text-xs text-muted-foreground">Standard pro simulation weight</p>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-foreground">5,000 SNBL</span>
                      </div>

                      <div className="border border-border/80 rounded-2xl p-4 bg-muted/20 flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <Calculator className="w-5 h-5 text-primary" />
                          <div>
                            <p className="text-sm font-semibold text-foreground">Yield Projection (365d)</p>
                            <p className="text-xs text-muted-foreground">Compounded + boost weight</p>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-emerald-500 font-mono">+1,225 SNBL</span>
                      </div>

                      <div className="pt-2">
                        <button className="w-full py-3.5 bg-primary/10 hover:bg-primary/20 border border-primary/20 hover:border-primary text-primary rounded-xl flex items-center justify-center gap-2 font-bold uppercase tracking-wider text-xs transition-all">
                          <Award className="w-4 h-4" />
                          <span>Claim Premium Yield Rewards</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
