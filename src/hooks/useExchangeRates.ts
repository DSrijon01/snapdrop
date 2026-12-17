// Utility hook to fetch live exchange rates and calculate precise fiat values across all supported currencies
import { useCallback } from "react";
import {
  formatCurrencyAmount,
  useLanguage,
} from "@/context/LanguageContext";
import { SupportedCurrency } from "@/lib/i18n/translations";

export const useExchangeRates = () => {
  const { rates, currency } = useLanguage();

  // Helper to format price based on selected fiat (defaults to active language's local currency)
  const formatPrice = useCallback(
    (priceInUsd: number, fiat?: string) => {
      const target = ((fiat || currency || "USD").toUpperCase()) as SupportedCurrency;
      return formatCurrencyAmount(priceInUsd, target, rates);
    },
    [rates, currency]
  );

  const ratesRecord: Record<string, number> = rates;

  return { rates: ratesRecord, formatPrice, loading: false };
};
