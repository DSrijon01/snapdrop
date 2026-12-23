"use client";

import React from "react";
import { useTheme } from "@/components/global/theme-logo/ThemeProvider";
import { NAV_TAB_THEMES, NavTabMotifId } from "./navTabThemes";
import { NavTabMotif } from "./NavTabMotif";

export interface AnimatedNavTabSurfaceProps {
  /** Signature vector motif rendered on the masked right edge of the tab */
  motif: NavTabMotifId;
  /** Whether this tab corresponds to the active route */
  isActive?: boolean;
  /** Layout context so desktop sidebar, mobile drawer cards, and bottom dock each feel tailored */
  variant?: "sidebar" | "mobile-card" | "mobile-dock";
  /** Optional stagger delay (ms) for one-shot mobile drawer entrance sheen */
  entranceDelayMs?: number;
}

/**
 * Discord-inspired animated hover & active backdrop surface for Street Sync navigation tabs.
 *
 * Requires its parent container (<Link> or <button>) to have:
 *   `relative overflow-hidden group/item`
 * and its foreground content to sit on `relative z-10`.
 *
 * Uses strictly GPU-composited transforms/opacity + CSS masking (zero React hover re-renders).
 */
export const AnimatedNavTabSurface: React.FC<AnimatedNavTabSurfaceProps> = ({
  motif,
  isActive = false,
  variant = "sidebar",
  entranceDelayMs = 0,
}) => {
  const { theme } = useTheme();
  const tokens = NAV_TAB_THEMES[theme === "dark" ? "dark" : "light"];

  if (variant === "mobile-dock") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
      >
        {/* Top glowing theme beam */}
        <span
          className="absolute top-0 inset-x-1 h-[2px] rounded-full"
          style={{ background: tokens.dockTopLine }}
        />
        {/* Subtle vertical radial wash */}
        <span
          className="absolute inset-0 opacity-85"
          style={{
            background:
              theme === "dark"
                ? "radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.28), transparent 72%)"
                : "radial-gradient(circle at 50% 0%, rgba(218, 41, 28, 0.22), transparent 72%)",
          }}
        />
        {/* One-shot activation sheen */}
        <span
          className="ss-tab-sheen-entrance absolute inset-y-0 -left-1/2 w-[140%]"
          style={{ background: tokens.sheenGradient }}
        />
      </div>
    );
  }

  const isSidebar = variant === "sidebar";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      {/* 1. Directional gradient fill (subtle at rest when active; rich on hover/press) */}
      <div
        className={`absolute inset-0 transition-opacity duration-300 ease-out ${
          isActive
            ? "opacity-100"
            : isSidebar
            ? "opacity-0 group-hover/item:opacity-100 group-focus-visible/item:opacity-100"
            : "opacity-0 group-active/item:opacity-100 group-hover/item:opacity-100"
        }`}
        style={{
          background: isActive ? tokens.activeGradient : tokens.hoverGradient,
        }}
      />

      {/* 2. Right-side ambient radial aura (intensifies and gently breathes on hover/active) */}
      <div
        className={`absolute inset-0 transition-all duration-300 ease-out ${
          isActive
            ? "opacity-90 scale-100"
            : isSidebar
            ? "opacity-0 scale-95 group-hover/item:opacity-100 group-hover/item:scale-100"
            : "opacity-25 group-active/item:opacity-100 group-hover/item:opacity-90"
        }`}
        style={{ background: tokens.radialGlow }}
      />

      {/* 3. Right-anchored, CSS-masked vector motif (outer handles hover reveal/scale; inner handles gentle GPU float) */}
      <div
        className={`absolute inset-y-0 right-0 w-[68%] transition-all duration-300 ease-out ${
          isSidebar
            ? isActive
              ? "opacity-0 md:group-hover:opacity-85 group-hover/item:opacity-100 group-hover/item:scale-[1.06] group-hover/item:-translate-x-1"
              : "opacity-0 translate-x-3 group-hover/item:opacity-95 group-hover/item:translate-x-0 group-hover/item:scale-[1.06]"
            : isActive
            ? "opacity-90"
            : "opacity-30 group-active/item:opacity-95 group-active/item:-translate-x-1 group-hover/item:opacity-90 group-hover/item:-translate-x-0.5"
        }`}
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, rgba(0, 0, 0, 0.45) 34%, black 76%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, rgba(0, 0, 0, 0.45) 34%, black 76%)",
        }}
      >
        <div className="w-full h-full ss-tab-motif-float">
          <NavTabMotif
            motif={motif}
            primary={tokens.motifPrimary}
            secondary={tokens.motifSecondary}
          />
        </div>
      </div>

      {/* 4. Diagonal light-sheen sweep (fires on desktop hover, or once on mobile drawer open + tap) */}
      <div
        className={`absolute inset-y-0 -left-full w-[85%] ${
          isSidebar
            ? "ss-tab-sheen-hover"
            : "ss-tab-sheen-entrance group-active/item:opacity-100"
        }`}
        style={{
          background: tokens.sheenGradient,
          animationDelay: !isSidebar && entranceDelayMs ? `${entranceDelayMs}ms` : undefined,
        }}
      />

      {/* 5. Crisp inner rim border highlight */}
      <div
        className={`absolute inset-0 rounded-[inherit] border transition-opacity duration-200 ${
          isActive
            ? "opacity-100"
            : isSidebar
            ? "opacity-0 group-hover/item:opacity-100 group-focus-visible/item:opacity-100"
            : "opacity-0 group-active/item:opacity-100 group-hover/item:opacity-100"
        }`}
        style={{
          borderColor: isActive ? tokens.activeBorder : tokens.hoverBorder,
        }}
      />

      {/* 6. Discord-style left vertical accent indicator pill */}
      <span
        className={`absolute left-0 top-1/2 -translate-y-1/2 w-[3.5px] rounded-r-full transition-all duration-300 ease-out ${
          isActive
            ? "h-6 opacity-100"
            : isSidebar
            ? "h-0 opacity-0 group-hover/item:h-4 group-hover/item:opacity-95"
            : "h-0 opacity-0 group-active/item:h-5 group-active/item:opacity-100 group-hover/item:h-4 group-hover/item:opacity-90"
        }`}
        style={{
          backgroundColor: tokens.indicatorColor,
          boxShadow: tokens.indicatorGlow,
        }}
      />
    </div>
  );
};
