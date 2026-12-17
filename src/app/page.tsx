"use client";

import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { ClientWalletMultiButton as WalletMultiButton } from "@/components/global/wallet/ClientWalletMultiButton";
import { AnimatedBackground } from "@/components/global/theme-logo/AnimatedBackground";
import { StackedNFTGallery } from "@/app/snbl/_components/StackedNFTGallery";
import { NFTGallery } from "@/components/features/nft-marketplace/NFTGallery";

import { Marketplace } from "@/components/features/nft-marketplace/Marketplace";
import { ForSale } from "@/components/features/nft-marketplace/ForSale";
import { TokensGallery } from "@/components/features/nft-marketplace/TokensGallery";
import { SellTokens } from "@/components/features/nft-marketplace/SellTokens";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import Link from "next/link";
import { resumePendingTransactions, isInFlightActionActive } from "@/utils/pendingTransactions";
import { useLanguage } from "@/context/LanguageContext";

function StreetSyncContent() {
  const { connection } = useConnection();
  const { connected, publicKey } = useWallet();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'stream' | 'for-sale' | 'marketplace' | 'sell-tokens'>('stream');
  const [subTab, setSubTab] = useState<'nfts' | 'tokens'>('nfts');
  const [refreshTrigger, setRefreshTrigger] = useState(0); // For gallery
  const [bgRefreshTrigger, setBgRefreshTrigger] = useState(0); // For background

  useEffect(() => {
    const handleSwitchTab = (e: any) => {
      if (e?.detail?.tab) {
        setActiveTab(e.detail.tab);
        if (e.detail.subTab) {
          setSubTab(e.detail.subTab);
        }
      }
    };

    const handleGlobalResumption = async () => {
      if (isInFlightActionActive()) return;
      const resumed = await resumePendingTransactions(connection);
      if (resumed) {
        setRefreshTrigger(prev => prev + 1);
      }
    };

    const handleRedirectRoute = (e: any) => {
      if (e?.detail?.route && typeof window !== "undefined") {
        window.location.href = e.detail.route;
      }
    };

    // Check if user is returning from a mobile wallet deep link (search params or recently decrypted payload in storage)
    const hasDeeplinkCallbackParams = typeof window !== "undefined" && (
      window.location.search.includes("phantom_encryption_public_key") ||
      window.location.search.includes("nonce") ||
      window.location.search.includes("data") ||
      window.location.search.includes("errorCode") ||
      Boolean(localStorage.getItem("street_sync_last_signed_tx")) ||
      Boolean(localStorage.getItem("street_sync_last_tx_signature"))
    );

    if (hasDeeplinkCallbackParams) {
      try {
        const pendingSub = localStorage.getItem("street_sync_pending_subscription");
        if (pendingSub) {
          try {
            const parsedSub = JSON.parse(pendingSub);
            if (parsedSub?.targetProRoute) {
              window.location.href = parsedSub.targetProRoute;
              return;
            }
          } catch {}
        }
        const returnUrl = localStorage.getItem("phantom_mobile_return_url");
        const pendingSiws = localStorage.getItem("street_sync_pending_siws");
        if ((returnUrl && returnUrl.toLowerCase().includes("sessions")) || pendingSiws) {
          localStorage.removeItem("phantom_mobile_return_url");
          window.location.href = "/sessions";
          return;
        }
        if (returnUrl && returnUrl !== "/" && returnUrl !== window.location.href) {
          const target = returnUrl.startsWith("http") ? new URL(returnUrl, window.location.origin).pathname : returnUrl;
          if (target && target !== "/") {
            window.location.href = target;
            return;
          }
        }
      } catch {}
    } else {
      try {
        localStorage.removeItem("phantom_mobile_return_url");
      } catch {}
    }

    handleGlobalResumption();
    window.addEventListener("switch_tab", handleSwitchTab);
    window.addEventListener("redirect_route", handleRedirectRoute);
    window.addEventListener("phantom_mobile_tx_signed", handleGlobalResumption);
    window.addEventListener("phantom_mobile_tx_sent", handleGlobalResumption);
    window.addEventListener("phantom_mobile_signed", handleGlobalResumption);
    return () => {
      window.removeEventListener("switch_tab", handleSwitchTab);
      window.removeEventListener("redirect_route", handleRedirectRoute);
      window.removeEventListener("phantom_mobile_tx_signed", handleGlobalResumption);
      window.removeEventListener("phantom_mobile_tx_sent", handleGlobalResumption);
      window.removeEventListener("phantom_mobile_signed", handleGlobalResumption);
    };
  }, [connection]);

  const handleMintSuccess = () => {
      // Trigger a refresh
      setRefreshTrigger(prev => prev + 1);
  };

  return (
    <main className="min-h-screen relative flex flex-col bg-background text-foreground transition-colors duration-300">
      <AnimatedBackground refreshTrigger={bgRefreshTrigger} />
      
        {/* OpenSea-style Tab Navigation (Only visible when connected) */}
        <div className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-[0px] z-40">
            <div className="container mx-auto px-3 sm:px-6 flex items-center gap-4 sm:gap-8 overflow-x-auto no-scrollbar">
                <button
                    onClick={() => setActiveTab('stream')}
                    className={`py-3 sm:py-4 text-xs sm:text-base font-bold font-display uppercase tracking-wide relative transition-colors whitespace-nowrap ${
                        activeTab === 'stream' ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                    {t("hub.buyListNfts")}
                    {activeTab === 'stream' && (
                        <motion.div 
                            layoutId="activeTab"
                            className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary rounded-full"
                        />
                    )}
                </button>
                <button
                    onClick={() => setActiveTab('for-sale')}
                    className={`py-3 sm:py-4 text-xs sm:text-base font-bold font-display uppercase tracking-wide relative transition-colors whitespace-nowrap ${
                        activeTab === 'for-sale' ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                    {t("hub.nftsForSale")}
                    {activeTab === 'for-sale' && (
                        <motion.div 
                            layoutId="activeTab"
                            className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary rounded-full"
                        />
                    )}
                </button>
                <button
                    onClick={() => setActiveTab('marketplace')}
                    className={`py-3 sm:py-4 text-xs sm:text-base font-bold font-display uppercase tracking-wide relative transition-colors whitespace-nowrap ${
                        activeTab === 'marketplace' ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                    {t("hub.buyTokens")}
                    {activeTab === 'marketplace' && (
                        <motion.div 
                            layoutId="activeTab"
                            className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary rounded-full"
                        />
                    )}
                </button>
                <button
                    onClick={() => setActiveTab('sell-tokens')}
                    className={`py-3 sm:py-4 text-xs sm:text-base font-bold font-display uppercase tracking-wide relative transition-colors whitespace-nowrap ${
                        activeTab === 'sell-tokens' ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                    {t("hub.sellTokens")}
                    {activeTab === 'sell-tokens' && (
                        <motion.div 
                            layoutId="activeTab"
                            className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary rounded-full"
                        />
                    )}
                </button>
            </div>
        </div>

        <div className="flex-1 flex flex-col relative overflow-hidden">
            <div className="animate-in fade-in duration-500">
                {/* Keep Buy and List NFTs mounted across in-page tab switches so Exclusive Drops & Stream never reset */}
                <div className={activeTab === 'stream' ? 'container mx-auto px-4 py-4 space-y-4' : 'hidden'}>
                    <section>
                        <StackedNFTGallery isPaused={activeTab !== 'stream'} />
                    </section>

                    <section>
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 border-b border-border/60 pb-3 gap-4 font-display">
                            <h3 className="text-xl font-bold text-foreground flex items-center gap-2 font-display uppercase tracking-tight">
                                <span className="w-1.5 h-6 bg-primary rounded-full"/>
                                {t("hub.yourStream")}
                            </h3>
                            
                            <div className="flex bg-muted p-1 rounded-xl border border-border">
                                <button
                                    onClick={() => setSubTab('nfts')}
                                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all uppercase tracking-wide font-display ${
                                        subTab === 'nfts'
                                            ? 'bg-background text-foreground shadow-sm'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {t("hub.myNfts")}
                                </button>
                                <button
                                    onClick={() => setSubTab('tokens')}
                                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all uppercase tracking-wide font-display ${
                                        subTab === 'tokens'
                                            ? 'bg-background text-foreground shadow-sm'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {t("hub.myTokens")}
                                </button>
                            </div>
                        </div>
                        
                        {subTab === 'nfts' ? (
                            <NFTGallery refreshTrigger={refreshTrigger} />
                        ) : (
                            <TokensGallery refreshTrigger={refreshTrigger} />
                        )}
                    </section>
                </div>

                {activeTab === 'marketplace' && <Marketplace displayMode="real" />}
                {activeTab === 'sell-tokens' && <SellTokens />}
                {activeTab === 'for-sale' && <ForSale />}
            </div>
        </div>

    </main>
  );
}

export default function Home() {
  return <StreetSyncContent />;
}
