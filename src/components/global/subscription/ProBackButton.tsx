"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export interface ProBackButtonProps {
  /** Layer 1 destination route (e.g. "/snbl", "/market-data") */
  href: string;
  /** Desktop label (e.g. "Back to Staking") */
  label: string;
  /** Short mobile label (defaults to "Back") */
  mobileLabel?: string;
  /** Accessible label override */
  ariaLabel?: string;
  className?: string;
}

/**
 * Unified "Back to Layer 1" navigation button for all Pro subscription modules.
 * Visually mirrors the solid primary "GO TO PRO >" CTA in ModuleSubscriptionWidget
 * so Layer 1 <-> Pro transitions feel cohesive across Light (Red) and Dark (Blue) themes.
 */
export const ProBackButton: React.FC<ProBackButtonProps> = ({
  href,
  label,
  mobileLabel = "Back",
  ariaLabel,
  className = "",
}) => {
  return (
    <Link
      href={href}
      aria-label={ariaLabel || label}
      className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-[11px] sm:text-xs font-bold font-sans uppercase tracking-wider transition-all duration-200 shadow-sm sm:shadow-md shadow-primary/20 group hover:scale-[1.02] active:scale-[0.98] shrink-0 whitespace-nowrap ${className}`}
    >
      <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5] group-hover:-translate-x-0.5 transition-transform shrink-0" />
      <span className="sm:hidden">{mobileLabel}</span>
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
};
