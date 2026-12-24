"use client";

import React from "react";
import { useTheme } from "@/components/global/theme-logo/ThemeProvider";
import {
  NAV_TAB_PRO_THEMES,
  NAV_TAB_THEMES,
  NavTabMotifId,
} from "./navTabThemes";
import { NavTabMotif } from "./NavTabMotif";

export interface AnimatedNavTabSurfaceProps {
  /** Signature vector motif rendered on the masked right edge of the tab */
  motif: NavTabMotifId;
  /** Whether this tab corresponds to the active route */
  isActive?: boolean;
  /** When true, elevates the tab within the active Red/White or Blue/Dark theme with ambient motion */
  isPro?: boolean;
  /** Layout context so desktop sidebar, mobile drawer cards, and bottom dock each feel tailored */
  variant?: "sidebar" | "mobile-card" | "mobile-dock";
  /** Optional stagger delay (ms) for one-shot mobile drawer entrance sheen */
  entranceDelayMs?: number;
}

/**
 * Discord-inspired animated hover & active backdrop surface for Street Sync navigation tabs.
 * Subscribed Pro tabs stay strictly within the active Light (Red/White) or Dark (Blue/Dark)
 * theme while elevating with a richer resting wash, crisp border rim, and subtle periodic sheen.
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
  isPro = false,
  variant = "sidebar",
  entranceDelayMs = 0,
}) => {
  const { theme } = useTheme();
  const mode = theme === "dark" ? "dark" : "light";
  const tokens = isPro ? NAV_TAB_PRO_THEMES[mode] : NAV_TAB_THEMES[mode];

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
              mode === "dark"
                ? isPro
                  ? "radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.36), transparent 76%)"
                  : "radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.28), transparent 72%)"
                : isPro
                ? "radial-gradient(circle at 50% 0%, rgba(218, 41, 28, 0.30), transparent 76%)"
                : "radial-gradient(circle at 50% 0%, rgba(218, 41, 28, 0.22), transparent 72%)",
          }}
        />
        {/* One-shot activation sheen (or gentle periodic sheen when Pro) */}
        <span
          className={`${isPro ? "ss-tab-pro-sheen" : "ss-tab-sheen-entrance"} absolute inset-y-0 -left-1/2 w-[140%]`}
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
      {/* 0. Ambient resting wash for unlocked Pro tabs even when another route is active */}
      {isPro && !isActive && tokens.restingGradient && (
        <div
          className="absolute inset-0 opacity-100 group-hover/item:opacity-0 transition-opacity duration-300"
          style={{ background: tokens.restingGradient }}
        />
      )}

      {/* 1. Directional gradient fill (rich on active / hover / mobile tap) */}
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

      {/* 2. Right-side ambient radial aura (Pro tabs carry a soft resting shimmer too) */}
      <div
        className={`absolute inset-0 transition-all duration-300 ease-out ${
          isActive
            ? "opacity-95 scale-100"
            : isPro
            ? isSidebar
              ? "opacity-55 scale-100 group-hover/item:opacity-100"
              : "opacity-65 group-active/item:opacity-100 group-hover/item:opacity-95"
            : isSidebar
            ? "opacity-0 scale-95 group-hover/item:opacity-100 group-hover/item:scale-100"
            : "opacity-25 group-active/item:opacity-100 group-hover/item:opacity-90"
        }`}
        style={{ background: tokens.radialGlow }}
      />

      {/* 3. Right-anchored, CSS-masked vector motif (full canvas when Pro unlocks richer layered graphics) */}
      <div
        className={`absolute inset-y-0 right-0 ${isPro ? "w-[78%]" : "w-[68%]"} transition-all duration-300 ease-out ${
          isSidebar
            ? isPro
              ? isActive
                ? "opacity-0 md:group-hover:opacity-100 group-hover/item:scale-[1.06] group-hover/item:-translate-x-1"
                : "opacity-0 md:group-hover:opacity-85 group-hover/item:opacity-100 group-hover/item:scale-[1.06] group-hover/item:-translate-x-1"
              : isActive
              ? "opacity-0 md:group-hover:opacity-90 group-hover/item:opacity-100 group-hover/item:scale-[1.06] group-hover/item:-translate-x-1"
              : "opacity-0 translate-x-3 group-hover/item:opacity-95 group-hover/item:translate-x-0 group-hover/item:scale-[1.06]"
            : isPro
            ? "opacity-95 group-active/item:opacity-100 group-active/item:-translate-x-1"
            : isActive
            ? "opacity-95"
            : "opacity-30 group-active/item:opacity-95 group-active/item:-translate-x-1 group-hover/item:opacity-90 group-hover/item:-translate-x-0.5"
        }`}
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, rgba(0, 0, 0, 0.45) 30%, black 70%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, rgba(0, 0, 0, 0.45) 30%, black 70%)",
        }}
      >
        <div className="w-full h-full ss-tab-motif-float">
          <NavTabMotif
            motif={motif}
            primary={tokens.motifPrimary}
            secondary={tokens.motifSecondary}
            isPro={isPro}
          />
        </div>
      </div>

      {/* 4. Diagonal light-sheen sweep (Pro tabs get a subtle periodic ambient sweep + crisp hover burst) */}
      <div
        className={`absolute inset-y-0 -left-full w-[85%] ${
          isPro
            ? "ss-tab-pro-sheen"
            : isSidebar
            ? "ss-tab-sheen-hover"
            : "ss-tab-sheen-entrance group-active/item:opacity-100"
        }`}
        style={{
          background: tokens.sheenGradient,
          animationDelay: !isSidebar && !isPro && entranceDelayMs ? `${entranceDelayMs}ms` : undefined,
        }}
      />

      {/* 5. Crisp inner rim border highlight (Pro tabs retain a subtle resting gold rim) */}
      {isPro && !isActive && tokens.restingBorder && (
        <div
          className="absolute inset-0 rounded-[inherit] border opacity-100 group-hover/item:opacity-0 transition-opacity duration-200"
          style={{ borderColor: tokens.restingBorder }}
        />
      )}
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
            : isPro
            ? "h-3 opacity-85 group-hover/item:h-5 group-hover/item:opacity-100"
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
