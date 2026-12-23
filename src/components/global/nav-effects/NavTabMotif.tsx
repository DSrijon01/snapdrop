"use client";

import React from "react";
import { NavTabMotifId } from "./navTabThemes";

interface NavTabMotifProps {
  motif: NavTabMotifId;
  primary: string;
  secondary: string;
}

/**
 * Lightweight, retina-crisp inline SVG artwork anchored on the right edge of each
 * nav tab (masked cleanly on the left so foreground icons & labels always remain legible).
 * Uses strictly GPU-composited transforms/opacity via CSS utilities in globals.css.
 */
export const NavTabMotif: React.FC<NavTabMotifProps> = ({
  motif,
  primary,
  secondary,
}) => {
  return (
    <svg
      viewBox="0 0 180 56"
      fill="none"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      className="w-full h-full"
    >
      {/* Shared soft spark accents (Discord Nameplate-style micro-glints) */}
      <circle
        cx="134"
        cy="12"
        r="1.6"
        fill={primary}
        className="ss-tab-spark"
      />
      <circle
        cx="166"
        cy="42"
        r="1.3"
        fill={secondary}
        className="ss-tab-spark-delayed"
      />

      {motif === "chart" && (
        <g>
          {/* Candlestick bars */}
          <rect x="116" y="34" width="4" height="14" rx="1.5" fill={secondary} opacity="0.35" />
          <rect x="128" y="28" width="4" height="20" rx="1.5" fill={primary} opacity="0.45" />
          <rect x="140" y="31" width="4" height="17" rx="1.5" fill={secondary} opacity="0.35" />
          <rect x="152" y="20" width="4" height="28" rx="1.5" fill={primary} opacity="0.55" />
          <rect x="164" y="14" width="4" height="34" rx="1.5" fill={primary} opacity="0.68" />
          {/* Ascending trendline */}
          <path
            d="M84 44 L106 36 L122 39 L142 24 L156 26 L172 11"
            stroke={primary}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.85"
          />
          <circle cx="172" cy="11" r="3" fill={primary} className="ss-tab-pulse-dot" />
        </g>
      )}

      {motif === "news" && (
        <g>
          {/* Broadcast signal waves */}
          <path
            d="M148 16 C158 21, 158 35, 148 40"
            stroke={primary}
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.6"
          />
          <path
            d="M156 10 C170 18, 170 38, 156 46"
            stroke={secondary}
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.45"
          />
          {/* Editorial headline bars */}
          <rect x="102" y="17" width="34" height="4" rx="2" fill={primary} opacity="0.5" />
          <rect x="110" y="26" width="28" height="3.5" rx="1.75" fill={secondary} opacity="0.4" />
          <rect x="106" y="35" width="32" height="3.5" rx="1.75" fill={primary} opacity="0.35" />
          <circle cx="144" cy="28" r="2.8" fill={primary} className="ss-tab-pulse-dot" />
        </g>
      )}

      {motif === "radar" && (
        <g>
          {/* Concentric scanner rings */}
          <circle cx="152" cy="28" r="22" stroke={secondary} strokeWidth="1.2" opacity="0.35" />
          <circle cx="152" cy="28" r="14" stroke={primary} strokeWidth="1.4" opacity="0.5" />
          <circle cx="152" cy="28" r="6" stroke={primary} strokeWidth="1.4" opacity="0.7" />
          {/* Crosshair & sweep wedge */}
          <line x1="126" y1="28" x2="178" y2="28" stroke={secondary} strokeWidth="1" opacity="0.28" />
          <line x1="152" y1="4" x2="152" y2="52" stroke={secondary} strokeWidth="1" opacity="0.28" />
          <path
            d="M152 28 L169 14 A22 22 0 0 1 174 28 Z"
            fill={primary}
            opacity="0.32"
          />
          <circle cx="161" cy="20" r="2.6" fill={primary} className="ss-tab-pulse-dot" />
        </g>
      )}

      {motif === "bolt" && (
        <g>
          {/* Diagonal arena speed lines */}
          <line x1="104" y1="14" x2="134" y2="14" stroke={secondary} strokeWidth="1.6" strokeLinecap="round" opacity="0.35" />
          <line x1="112" y1="42" x2="146" y2="42" stroke={primary} strokeWidth="1.6" strokeLinecap="round" opacity="0.4" />
          {/* Electric lightning silhouette */}
          <path
            d="M156 6 L136 30 H151 L143 50 L169 24 H153 L156 6 Z"
            fill={primary}
            opacity="0.35"
            stroke={primary}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="168" cy="24" r="2.6" fill={primary} className="ss-tab-pulse-dot" />
        </g>
      )}

      {motif === "terminal" && (
        <g>
          {/* Subtle grid lines */}
          <path
            d="M106 16 H174 M106 28 H174 M106 40 H174"
            stroke={secondary}
            strokeWidth="1"
            opacity="0.22"
          />
          {/* Prompt chevron & command cursor */}
          <path
            d="M126 18 L138 28 L126 38"
            stroke={primary}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.72"
          />
          <rect
            x="144"
            y="34"
            width="16"
            height="3.5"
            rx="1.5"
            fill={primary}
            className="ss-tab-pulse-dot"
          />
          <rect x="144" y="19" width="24" height="3" rx="1.5" fill={secondary} opacity="0.4" />
        </g>
      )}

      {motif === "vault" && (
        <g>
          {/* Orbiting yield rings */}
          <ellipse
            cx="152"
            cy="28"
            rx="24"
            ry="11"
            transform="rotate(-16 152 28)"
            stroke={primary}
            strokeWidth="1.6"
            opacity="0.52"
          />
          <ellipse
            cx="152"
            cy="28"
            rx="19"
            ry="8"
            transform="rotate(20 152 28)"
            stroke={secondary}
            strokeWidth="1.3"
            opacity="0.4"
          />
          {/* Core diamond prism */}
          <path
            d="M152 16 L162 28 L152 40 L142 28 Z"
            fill={primary}
            opacity="0.35"
            stroke={primary}
            strokeWidth="1.5"
          />
          <circle cx="152" cy="28" r="2.8" fill={primary} className="ss-tab-pulse-dot" />
        </g>
      )}

      {motif === "pulse" && (
        <g>
          {/* Live ECG / session activity line */}
          <path
            d="M84 30 H112 L120 19 L129 41 L138 14 L147 36 L154 27 H176"
            stroke={primary}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.78"
          />
          <path
            d="M96 34 H114 L120 26 L129 45 L138 22 L147 40 L154 32 H176"
            stroke={secondary}
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.28"
          />
          <circle cx="138" cy="14" r="2.8" fill={primary} className="ss-tab-pulse-dot" />
        </g>
      )}

      {motif === "shield" && (
        <g>
          {/* Hex launch chevrons */}
          <path
            d="M148 11 L164 17 V29 C164 38 156 44 148 47 C140 44 132 38 132 29 V17 L148 11 Z"
            fill={primary}
            opacity="0.24"
            stroke={primary}
            strokeWidth="1.6"
          />
          <path
            d="M142 30 L148 22 L154 30"
            stroke={primary}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.8"
          />
        </g>
      )}

      {motif === "rocket" && (
        <g>
          {/* Diagonal thrust streaks */}
          <path
            d="M112 44 L148 12"
            stroke={primary}
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.55"
          />
          <path
            d="M126 48 L162 16"
            stroke={secondary}
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.45"
          />
          <path
            d="M140 50 L170 23"
            stroke={primary}
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.35"
          />
          <circle cx="162" cy="16" r="2.8" fill={primary} className="ss-tab-pulse-dot" />
        </g>
      )}
    </svg>
  );
};
