"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_FX_RATES,
  getLanguageConfig,
  LanguageConfig,
  SUPPORTED_LANGUAGES,
  SupportedCurrency,
  SupportedLanguage,
  TranslationKey,
  TRANSLATIONS,
} from "@/lib/i18n/translations";

export const LANGUAGE_STORAGE_KEY = "streetsync_language";
export const LANGUAGE_CHANGED_EVENT = "streetsync_language_changed";

const FX_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const SOL_PRICE_REFRESH_MS = 60 * 1000; // 1 minute

let cachedRates: Record<SupportedCurrency, number> = { ...DEFAULT_FX_RATES };
let lastFxFetchAt = 0;
let inflightFxPromise: Promise<Record<SupportedCurrency, number>> | null = null;

let cachedSolUsd: number | null = null;
let lastSolFetchAt = 0;
let inflightSolPromise: Promise<number | null> | null = null;

async function fetchLiveFxRates(): Promise<Record<SupportedCurrency, number>> {
  const now = Date.now();
  if (lastFxFetchAt > 0 && now - lastFxFetchAt < FX_CACHE_TTL_MS) {
    return cachedRates;
  }
  if (!inflightFxPromise) {
    inflightFxPromise = (async () => {
      try {
        const res = await fetch("https://open.er-api.com/v6/latest/USD");
        if (res.ok) {
          const data = await res.json();
          if (data?.rates) {
            const next = { ...DEFAULT_FX_RATES };
            for (const key of Object.keys(DEFAULT_FX_RATES) as SupportedCurrency[]) {
              if (key === "USD") {
                next.USD = 1;
              } else {
                const liveVal = Number(data.rates[key]);
                if (Number.isFinite(liveVal) && liveVal > 0) {
                  next[key] = liveVal;
                }
              }
            }
            cachedRates = next;
            lastFxFetchAt = Date.now();
          }
        }
      } catch (err) {
        console.debug("[LanguageContext] FX fetch fallback:", err);
      } finally {
        inflightFxPromise = null;
      }
      return cachedRates;
    })();
  }
  return inflightFxPromise;
}

async function fetchLiveSolUsd(): Promise<number | null> {
  const now = Date.now();
  if (cachedSolUsd !== null && now - lastSolFetchAt < 15_000) {
    return cachedSolUsd;
  }
  if (!inflightSolPromise) {
    inflightSolPromise = (async () => {
      try {
        const res = await fetch("https://api.binance.com/api/v3/ticker/price?symbol=SOLUSDT");
        if (res.ok) {
          const data = await res.json();
          const parsed = parseFloat(data?.price);
          if (Number.isFinite(parsed) && parsed > 0) {
            cachedSolUsd = parsed;
            lastSolFetchAt = Date.now();
            return parsed;
          }
        }
      } catch {
        // Fallback below
      }
      try {
        const res = await fetch(
          "https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd"
        );
        if (res.ok) {
          const data = await res.json();
          const parsed = Number(data?.solana?.usd);
          if (Number.isFinite(parsed) && parsed > 0) {
            cachedSolUsd = parsed;
            lastSolFetchAt = Date.now();
            return parsed;
          }
        }
      } catch {
        // Keep previous cached value
      } finally {
        inflightSolPromise = null;
      }
      return cachedSolUsd;
    })().finally(() => {
      inflightSolPromise = null;
    });
  }
  return inflightSolPromise;
}

export interface FormatFiatOptions {
  currencyOverride?: SupportedCurrency;
  compact?: boolean;
  maximumFractionDigits?: number;
}

interface LanguageContextValue {
  language: SupportedLanguage;
  languageConfig: LanguageConfig;
  languages: LanguageConfig[];
  setLanguage: (code: SupportedLanguage) => void;
  currency: SupportedCurrency;
  currencySymbol: string;
  rates: Record<SupportedCurrency, number>;
  solPriceUsd: number | null;
  solPriceInLocal: number | null;
  formatFiat: (usdAmount: number, options?: FormatFiatOptions) => string;
  formatSolFiat: (solAmount: number, options?: FormatFiatOptions) => string | null;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function isSupportedLanguage(val: string | null): val is SupportedLanguage {
  return Boolean(val && SUPPORTED_LANGUAGES.some((l) => l.code === val));
}

export function formatCurrencyAmount(
  usdAmount: number,
  currency: SupportedCurrency,
  rates: Record<SupportedCurrency, number>,
  locale?: string,
  options?: FormatFiatOptions
): string {
  const rate = rates[currency] || DEFAULT_FX_RATES[currency] || 1;
  const converted = usdAmount * rate;
  const zeroDecimalCurrency =
    currency === "JPY" ||
    currency === "KRW" ||
    currency === "IDR" ||
    currency === "IRR";
  const baseLocale =
    locale ||
    SUPPORTED_LANGUAGES.find((l) => l.currency === currency)?.locale ||
    "en-US";
  // Keep tabular Western digits (0-9) for crisp financial tickers & charts while preserving native currency symbols
  const resolvedLocale = baseLocale.includes("-u-")
    ? baseLocale
    : `${baseLocale}-u-nu-latn`;

  let maxFrac =
    options?.maximumFractionDigits ??
    (zeroDecimalCurrency ? (Math.abs(converted) < 10 ? 2 : 0) : 2);
  if (!zeroDecimalCurrency && Math.abs(converted) > 0 && Math.abs(converted) < 0.01) {
    maxFrac = 4;
  }

  try {
    return new Intl.NumberFormat(resolvedLocale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      notation: options?.compact && Math.abs(converted) >= 100_000 ? "compact" : "standard",
      maximumFractionDigits: maxFrac,
      minimumFractionDigits: zeroDecimalCurrency || options?.compact ? 0 : Math.min(2, maxFrac),
    }).format(converted);
  } catch {
    const cfg = SUPPORTED_LANGUAGES.find((l) => l.currency === currency);
    const sym = cfg?.currencySymbol || "$";
    return `${sym}${converted.toFixed(maxFrac)}`;
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>("en");
  const [rates, setRates] = useState<Record<SupportedCurrency, number>>(cachedRates);
  const [solPriceUsd, setSolPriceUsd] = useState<number | null>(cachedSolUsd);

  // Restore persisted language on client mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (isSupportedLanguage(saved)) {
        setLanguageState(saved);
        document.documentElement.lang = saved;
      }
    } catch {}
  }, []);

  // Keep live FX rates updated hourly
  useEffect(() => {
    let active = true;
    const syncFx = () => {
      fetchLiveFxRates().then((next) => {
        if (active) setRates({ ...next });
      });
    };
    syncFx();
    const timer = setInterval(syncFx, FX_CACHE_TTL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  // Keep live SOL/USD price updated every minute (shared across Footer, MobileDock, Avatar, NFTs & Subscriptions)
  useEffect(() => {
    let active = true;
    const syncSol = () => {
      fetchLiveSolUsd().then((price) => {
        if (active && price !== null) setSolPriceUsd(price);
      });
    };
    syncSol();
    const timer = setInterval(syncSol, SOL_PRICE_REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  // Sync across tabs via storage event
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === LANGUAGE_STORAGE_KEY && isSupportedLanguage(e.newValue)) {
        setLanguageState(e.newValue);
        document.documentElement.lang = e.newValue;
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const languageConfig = useMemo(() => getLanguageConfig(language), [language]);

  const setLanguage = useCallback((code: SupportedLanguage) => {
    const nextCfg = getLanguageConfig(code);
    setLanguageState(code);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
        // Keep Market Data fiat selector aligned with the selected language's local currency
        localStorage.setItem("market_fiat", JSON.stringify(nextCfg.currency));
      } catch {}
      document.documentElement.lang = code;
      window.dispatchEvent(
        new CustomEvent(LANGUAGE_CHANGED_EVENT, {
          detail: { language: code, currency: nextCfg.currency },
        })
      );
    }
  }, []);

  const formatFiat = useCallback(
    (usdAmount: number, options?: FormatFiatOptions): string => {
      const targetCurrency = options?.currencyOverride || languageConfig.currency;
      return formatCurrencyAmount(
        usdAmount,
        targetCurrency,
        rates,
        options?.currencyOverride ? undefined : languageConfig.locale,
        options
      );
    },
    [languageConfig, rates]
  );

  const formatSolFiat = useCallback(
    (solAmount: number, options?: FormatFiatOptions): string | null => {
      if (solPriceUsd === null || !Number.isFinite(solAmount)) return null;
      return formatFiat(solAmount * solPriceUsd, options);
    },
    [solPriceUsd, formatFiat]
  );

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>): string => {
      const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
      let text = dict[key] ?? TRANSLATIONS.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
        }
      }
      return text;
    },
    [language]
  );

  const solPriceInLocal = useMemo(() => {
    if (solPriceUsd === null) return null;
    return solPriceUsd * (rates[languageConfig.currency] || 1);
  }, [solPriceUsd, rates, languageConfig.currency]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      languageConfig,
      languages: SUPPORTED_LANGUAGES,
      setLanguage,
      currency: languageConfig.currency,
      currencySymbol: languageConfig.currencySymbol,
      rates,
      solPriceUsd,
      solPriceInLocal,
      formatFiat,
      formatSolFiat,
      t,
    }),
    [
      language,
      languageConfig,
      setLanguage,
      rates,
      solPriceUsd,
      solPriceInLocal,
      formatFiat,
      formatSolFiat,
      t,
    ]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    // Safe fallback if rendered outside provider
    const fallbackCfg = SUPPORTED_LANGUAGES[0];
    return {
      language: "en",
      languageConfig: fallbackCfg,
      languages: SUPPORTED_LANGUAGES,
      setLanguage: () => {},
      currency: "USD",
      currencySymbol: "$",
      rates: DEFAULT_FX_RATES,
      solPriceUsd: cachedSolUsd,
      solPriceInLocal: cachedSolUsd,
      formatFiat: (usd, opts) =>
        formatCurrencyAmount(usd, opts?.currencyOverride || "USD", DEFAULT_FX_RATES, "en-US", opts),
      formatSolFiat: (sol, opts) =>
        cachedSolUsd === null
          ? null
          : formatCurrencyAmount(
              sol * cachedSolUsd,
              opts?.currencyOverride || "USD",
              DEFAULT_FX_RATES,
              "en-US",
              opts
            ),
      t: (key, vars) => {
        let text: string = TRANSLATIONS.en[key] ?? key;
        if (vars) {
          for (const [k, v] of Object.entries(vars)) {
            text = text.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
          }
        }
        return text;
      },
    };
  }
  return ctx;
}
