"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { SupportedLanguage } from "@/lib/i18n/translations";

interface LanguageSwitcherProps {
  /**
   * "primary": Prominent header button replacing the top-right wallet button while logged out (Image 1).
   * "compact": Compact button positioned left of the QR & theme toggles after login (Images 2 & 3).
   */
  variant: "primary" | "compact";
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ variant }) => {
  const {
    language,
    languageConfig,
    languages,
    setLanguage,
    solPriceUsd,
    formatFiat,
    t,
  } = useLanguage();

  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number }>({
    top: 64,
    right: 16,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = () => {
    if (!triggerRef.current || typeof window === "undefined") return;
    const rect = triggerRef.current.getBoundingClientRect();
    const rightGap = Math.max(12, window.innerWidth - rect.right);
    const maxRight = Math.max(12, window.innerWidth - 296);
    setMenuPos({
      top: rect.bottom + 8,
      right: Math.min(rightGap, maxRight),
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    const handleReposition = () => updatePosition();

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [isOpen]);

  const handleSelect = (code: SupportedLanguage) => {
    setLanguage(code);
    setIsOpen(false);
  };

  const liveSolFormatted = solPriceUsd !== null ? formatFiat(solPriceUsd) : null;

  const renderLanguageRow = (item: (typeof languages)[number]) => {
    const active = item.code === language;
    return (
      <button
        key={item.code}
        type="button"
        role="option"
        aria-selected={active}
        onClick={() => handleSelect(item.code)}
        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
          active
            ? "bg-primary/12 text-foreground border border-primary/30"
            : "hover:bg-muted/70 text-foreground border border-transparent"
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-base leading-none shrink-0" aria-hidden="true">
            {item.flag}
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold leading-tight truncate">
              {item.nativeName}
            </div>
            <div className="text-[10px] text-muted-foreground leading-tight truncate">
              {item.englishName}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md border ${
              active
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-muted/80 text-muted-foreground border-border/70"
            }`}
          >
            {item.currency} {item.currencySymbol}
          </span>
          {active && (
            <Check className="w-3.5 h-3.5 text-primary shrink-0" />
          )}
        </div>
      </button>
    );
  };

  return (
    <>
      {variant === "primary" ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={t("lang.buttonAria")}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          title={`${languageConfig.nativeName} (${languageConfig.currency})`}
          className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-primary hover:bg-primary/90 active:scale-[0.98] transition-all rounded-xl font-bold text-primary-foreground px-2.5 sm:px-3.5 md:px-5 text-[11px] sm:text-sm md:text-sm h-8 sm:h-10 md:h-12 whitespace-nowrap shrink-0 shadow-sm cursor-pointer font-display tracking-wide"
        >
          <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate max-w-[78px] sm:max-w-none">
            {languageConfig.nativeName}
          </span>
          <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-black/15 text-[10px] font-mono font-black tracking-wider">
            {languageConfig.currency}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={t("lang.buttonAria")}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          title={`${languageConfig.nativeName} (${languageConfig.currency})`}
          className="inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 md:px-3 h-[28px] sm:h-[32px] md:h-[42px] rounded-lg bg-muted hover:bg-muted/80 active:scale-95 transition-all text-foreground border border-border shrink-0 cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary shrink-0" />
          <span className="text-[10px] sm:text-xs font-mono font-black uppercase tracking-tight leading-none">
            {languageConfig.shortCode}
          </span>
          <span className="hidden md:inline text-[10px] font-mono font-semibold text-muted-foreground leading-none">
            · {languageConfig.currency}
          </span>
          <ChevronDown
            className={`hidden sm:block w-3 h-3 text-muted-foreground shrink-0 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      )}

      {mounted &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                ref={menuRef}
                role="listbox"
                aria-label={t("lang.selectTitle")}
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                style={{ top: menuPos.top, right: menuPos.right }}
                className="fixed z-[9999] w-[276px] sm:w-[292px] rounded-2xl bg-card/95 backdrop-blur-xl border border-border shadow-2xl overflow-hidden text-foreground"
              >
                {/* Header + Live 1 SOL local rate */}
                <div className="px-3.5 py-2.5 border-b border-border/70 bg-muted/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black font-display uppercase tracking-wider text-foreground">
                      {t("lang.selectTitle")}
                    </span>
                    {liveSolFormatted && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 whitespace-nowrap">
                        1 SOL ≈ {liveSolFormatted}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                    {t("lang.selectSubtitle")}
                  </p>
                </div>

                {/* Unified Language + Paired Currency List */}
                <div className="p-1.5 max-h-[320px] overflow-y-auto space-y-0.5">
                  {languages.map(renderLanguageRow)}
                </div>

                {/* Footer note clarifying SOL remains native */}
                <div className="px-3.5 py-2 border-t border-border/60 bg-muted/25 flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                  <span className="truncate">{t("lang.nativeCurrencyNote")}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
