"use client";

import { useState, useEffect, useCallback } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { MarketSidebar } from '@/components/features/market-data/MarketSidebar';
import { MarketDetails } from '@/components/features/market-data/MarketDetails';
import { ModuleSubscriptionWidget } from '@/components/global/subscription/ModuleSubscriptionWidget';
import { useLanguage, LANGUAGE_CHANGED_EVENT } from '@/context/LanguageContext';
import { LineChart as ChartIcon, ListFilter, Activity } from 'lucide-react';

const DEFAULT_FAVORITES = ['BTC', 'SOL', 'ETH', 'TSLA', 'NVDA'];

export default function MarketDataPage() {
    const { t, currency } = useLanguage();
    // Persistent user preferences
    const [favorites, setFavorites] = useLocalStorage<string[]>('market_favorites', DEFAULT_FAVORITES);
    const [fiat, setFiat] = useLocalStorage<string>('market_fiat', currency || 'USD');

    // Automatically sync Market Data currency whenever user switches language in the header
    useEffect(() => {
        const handleLanguageChanged = (e: Event) => {
            const detail = (e as CustomEvent<{ currency?: string }>).detail;
            if (detail?.currency) {
                setFiat(detail.currency);
            }
        };
        window.addEventListener(LANGUAGE_CHANGED_EVENT, handleLanguageChanged);
        return () => window.removeEventListener(LANGUAGE_CHANGED_EVENT, handleLanguageChanged);
    }, [setFiat]);
    
    // Session state
    const [selectedCoin, setSelectedCoin] = useState<string>('TSLA');
    const [mobileTab, setMobileTab] = useState<'chart' | 'quote' | 'watchlist'>('chart');
    const handleSelectCoin = useCallback((coin: string) => {
        setSelectedCoin(coin);
        setMobileTab('chart');
    }, []);

    return (
        <div className="flex flex-col h-full overflow-y-auto md:overflow-hidden bg-background text-foreground font-sans">
            
            {/* Local Page Header */}
            <div className="flex items-center justify-between px-3 sm:px-6 py-2 sm:py-3.5 border-b border-border/40 shrink-0 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                    <h2 className="text-base sm:text-2xl font-black font-display uppercase tracking-tight truncate">
                        {t("market.title")}
                    </h2>
                </div>
                <div className="shrink-0">
                    <ModuleSubscriptionWidget moduleId="market-data" />
                </div>
            </div>

            {/* Mobile Tab Switcher (Visible only on mobile) */}
            <div className="md:hidden px-3 pt-2 pb-1 border-b border-border/30 bg-muted/20 shrink-0">
                <div className="grid grid-cols-3 gap-1 p-1 bg-muted/60 rounded-xl">
                    <button
                        id="mobile-tab-chart"
                        onClick={() => setMobileTab('chart')}
                        className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
                            mobileTab === 'chart'
                                ? 'bg-card text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <ChartIcon className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="truncate">{selectedCoin} {t("market.chart")}</span>
                    </button>
                    <button
                        id="mobile-tab-quote"
                        onClick={() => setMobileTab('quote')}
                        className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
                            mobileTab === 'quote'
                                ? 'bg-card text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <Activity className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="truncate">{t("market.keyQuote")}</span>
                    </button>
                    <button
                        id="mobile-tab-watchlist"
                        onClick={() => setMobileTab('watchlist')}
                        className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
                            mobileTab === 'watchlist'
                                ? 'bg-card text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <ListFilter className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="truncate">{t("market.watchlist")} ({favorites?.length || 0})</span>
                    </button>
                </div>
            </div>

            <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
                {/* Sidebar (Watchlist & Market search) */}
                <div className={`w-full md:w-[320px] lg:w-[350px] border-b md:border-b-0 md:border-r border-border bg-card/10 flex-col shrink-0 overflow-hidden ${
                    mobileTab === 'watchlist' ? 'flex flex-1 h-full' : 'hidden md:flex md:h-auto'
                }`}>
                    <MarketSidebar 
                       favorites={favorites} 
                       setFavorites={setFavorites}
                       selectedCoin={selectedCoin}
                       setSelectedCoin={handleSelectCoin}
                       onSelectCoin={handleSelectCoin}
                       fiat={fiat}
                       setFiat={setFiat}
                    />
                </div>
            
                {/* Mobile View: Chart Tab (Responsive scrollable container) */}
                <div className={`flex-1 overflow-y-auto md:overflow-hidden bg-background min-h-0 md:hidden ${
                    mobileTab === 'chart' ? 'flex flex-col flex-1 h-full' : 'hidden'
                }`}>
                    <MarketDetails 
                       selectedCoin={selectedCoin}
                       fiat={fiat}
                       favorites={favorites}
                       setFavorites={setFavorites}
                       onSelectCoin={handleSelectCoin}
                       onOpenWatchlist={() => setMobileTab('watchlist')}
                       onOpenChart={() => setMobileTab('chart')}
                       viewMode="chart"
                    />
                </div>

                {/* Mobile View: Key Quote Tab (Rich Dashboard) */}
                <div className={`flex-1 overflow-y-auto bg-background min-h-0 md:hidden ${
                    mobileTab === 'quote' ? 'flex flex-col flex-1 h-full' : 'hidden'
                }`}>
                    <MarketDetails 
                       selectedCoin={selectedCoin}
                       fiat={fiat}
                       favorites={favorites}
                       setFavorites={setFavorites}
                       onSelectCoin={handleSelectCoin}
                       onOpenWatchlist={() => setMobileTab('watchlist')}
                       onOpenChart={() => setMobileTab('chart')}
                       viewMode="quote"
                    />
                </div>

                {/* Desktop View: Both Chart and Key Quote Section */}
                <div className="hidden md:flex md:flex-col flex-1 overflow-y-auto bg-background min-h-0">
                    <MarketDetails 
                       selectedCoin={selectedCoin}
                       fiat={fiat}
                       favorites={favorites}
                       setFavorites={setFavorites}
                       onSelectCoin={handleSelectCoin}
                       onOpenWatchlist={() => setMobileTab('watchlist')}
                       onOpenChart={() => setMobileTab('chart')}
                       viewMode="both"
                    />
                </div>
            </div>
        </div>
    );
}
