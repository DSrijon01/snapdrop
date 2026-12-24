"use client";

import React from "react";
import { NavTabMotifId } from "./navTabThemes";

interface NavTabMotifProps {
  motif: NavTabMotifId;
  primary: string;
  secondary: string;
  /** Unlocks richer atmospheric graphic layers (energy rays, area glow, extra spark glints) for subscribed Pro tabs */
  isPro?: boolean;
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
  isPro = false,
}) => {
  const gradId = `ss-motif-fill-${motif}-${isPro ? "pro" : "std"}`;

  return (
    <svg
      viewBox="0 0 180 56"
      fill="none"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      className="w-full h-full"
    >
      {isPro && (
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={primary} stopOpacity="0.34" />
            <stop offset="100%" stopColor={secondary} stopOpacity="0.02" />
          </linearGradient>
        </defs>
      )}

      {/* Pro Atmospheric Energy Rays & Starlight Glints (Discord Banner Style) */}
      {isPro && (
        <g aria-hidden="true">
          {/* Subtle diagonal energy beams radiating from the right edge */}
          <path
            d="M180 0 L118 56 H134 L180 14 Z"
            fill={primary}
            opacity="0.11"
          />
          <path
            d="M180 18 L146 56 H158 L180 32 Z"
            fill={secondary}
            opacity="0.14"
          />
          <line x1="78" y1="54" x2="178" y2="54" stroke={primary} strokeWidth="0.8" opacity="0.22" />
          {/* Extra crisp twinkling diamond & spark glints */}
          <path
            d="M112 13 L113.4 16.2 L116.6 17.6 L113.4 19 L112 22.2 L110.6 19 L107.4 17.6 L110.6 16.2 Z"
            fill={primary}
            className="ss-tab-spark"
          />
          <circle cx="96" cy="39" r="1.4" fill={secondary} className="ss-tab-spark-delayed" />
          <circle cx="174" cy="24" r="1.8" fill={primary} className="ss-tab-spark" />
        </g>
      )}

      {/* Shared soft spark accents (Discord Nameplate-style micro-glints) */}
      <circle
        cx="134"
        cy="12"
        r={isPro ? "2" : "1.6"}
        fill={primary}
        className="ss-tab-spark"
      />
      <circle
        cx="166"
        cy="42"
        r={isPro ? "1.7" : "1.3"}
        fill={secondary}
        className="ss-tab-spark-delayed"
      />

      {motif === "chart" && (
        <g>
          {/* Pro luminous area fill under the trendline */}
          {isPro && (
            <path
              d="M84 44 L106 36 L122 39 L142 24 L156 26 L172 11 L172 56 L84 56 Z"
              fill={`url(#${gradId})`}
            />
          )}
          {/* Candlestick bars */}
          <rect x="116" y="34" width="4" height="14" rx="1.5" fill={secondary} opacity={isPro ? "0.45" : "0.35"} />
          <rect x="128" y="28" width="4" height="20" rx="1.5" fill={primary} opacity={isPro ? "0.58" : "0.45"} />
          <rect x="140" y="31" width="4" height="17" rx="1.5" fill={secondary} opacity={isPro ? "0.45" : "0.35"} />
          <rect x="152" y="20" width="4" height="28" rx="1.5" fill={primary} opacity={isPro ? "0.72" : "0.55"} />
          <rect x="164" y="14" width="4" height="34" rx="1.5" fill={primary} opacity={isPro ? "0.85" : "0.68"} />
          {/* Ascending trendline */}
          <path
            d="M84 44 L106 36 L122 39 L142 24 L156 26 L172 11"
            stroke={primary}
            strokeWidth={isPro ? "2.4" : "2"}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={isPro ? "0.96" : "0.85"}
          />
          {isPro && (
            <circle cx="172" cy="11" r="6.5" fill={primary} opacity="0.22" className="ss-tab-pulse-dot" />
          )}
          <circle cx="172" cy="11" r={isPro ? "3.2" : "3"} fill={primary} className="ss-tab-pulse-dot" />
        </g>
      )}

      {motif === "news" && (
        <g>
          {/* Broadcast signal waves */}
          <path
            d="M148 16 C158 21, 158 35, 148 40"
            stroke={primary}
            strokeWidth={isPro ? "2.2" : "1.8"}
            strokeLinecap="round"
            opacity={isPro ? "0.82" : "0.6"}
          />
          <path
            d="M156 10 C170 18, 170 38, 156 46"
            stroke={secondary}
            strokeWidth={isPro ? "2" : "1.6"}
            strokeLinecap="round"
            opacity={isPro ? "0.65" : "0.45"}
          />
          {isPro && (
            <path
              d="M164 4 C180 15, 180 41, 164 52"
              stroke={primary}
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.38"
            />
          )}
          {/* Editorial headline bars */}
          <rect x="102" y="17" width="34" height="4" rx="2" fill={primary} opacity={isPro ? "0.75" : "0.5"} />
          <rect x="110" y="26" width="28" height="3.5" rx="1.75" fill={secondary} opacity={isPro ? "0.58" : "0.4"} />
          <rect x="106" y="35" width="32" height="3.5" rx="1.75" fill={primary} opacity={isPro ? "0.52" : "0.35"} />
          {isPro && <circle cx="144" cy="28" r="6" fill={primary} opacity="0.22" className="ss-tab-pulse-dot" />}
          <circle cx="144" cy="28" r="2.8" fill={primary} className="ss-tab-pulse-dot" />
        </g>
      )}

      {motif === "radar" && (
        <g>
          {/* Concentric scanner rings */}
          <circle cx="152" cy="28" r="22" stroke={secondary} strokeWidth={isPro ? "1.5" : "1.2"} opacity={isPro ? "0.52" : "0.35"} />
          <circle cx="152" cy="28" r="14" stroke={primary} strokeWidth={isPro ? "1.7" : "1.4"} opacity={isPro ? "0.72" : "0.5"} />
          <circle cx="152" cy="28" r="6" stroke={primary} strokeWidth="1.5" opacity={isPro ? "0.9" : "0.7"} />
          {/* Crosshair & sweep wedge */}
          <line x1="126" y1="28" x2="178" y2="28" stroke={secondary} strokeWidth="1" opacity={isPro ? "0.42" : "0.28"} />
          <line x1="152" y1="4" x2="152" y2="52" stroke={secondary} strokeWidth="1" opacity={isPro ? "0.42" : "0.28"} />
          <path
            d="M152 28 L169 14 A22 22 0 0 1 174 28 Z"
            fill={primary}
            opacity={isPro ? "0.48" : "0.32"}
          />
          {isPro && <circle cx="161" cy="20" r="5.5" fill={primary} opacity="0.25" className="ss-tab-pulse-dot" />}
          <circle cx="161" cy="20" r="2.6" fill={primary} className="ss-tab-pulse-dot" />
        </g>
      )}

      {motif === "bolt" && (
        <g>
          {/* Diagonal arena speed lines */}
          <line x1="98" y1="14" x2="134" y2="14" stroke={secondary} strokeWidth="1.8" strokeLinecap="round" opacity={isPro ? "0.55" : "0.35"} />
          <line x1="108" y1="42" x2="146" y2="42" stroke={primary} strokeWidth="1.8" strokeLinecap="round" opacity={isPro ? "0.62" : "0.4"} />
          {isPro && (
            <circle cx="153" cy="28" r="18" fill={primary} opacity="0.14" />
          )}
          {/* Electric lightning silhouette */}
          <path
            d="M156 6 L136 30 H151 L143 50 L169 24 H153 L156 6 Z"
            fill={primary}
            opacity={isPro ? "0.52" : "0.35"}
            stroke={primary}
            strokeWidth={isPro ? "1.9" : "1.5"}
            strokeLinejoin="round"
          />
          <circle cx="168" cy="24" r="2.8" fill={primary} className="ss-tab-pulse-dot" />
        </g>
      )}

      {motif === "terminal" && (
        <g>
          {/* Subtle grid lines */}
          <path
            d="M100 14 H176 M100 28 H176 M100 42 H176"
            stroke={secondary}
            strokeWidth="1"
            opacity={isPro ? "0.35" : "0.22"}
          />
          {isPro && (
            <path
              d="M118 8 V48 M142 8 V48 M166 8 V48"
              stroke={secondary}
              strokeWidth="0.9"
              opacity="0.22"
            />
          )}
          {/* Prompt chevron & command cursor */}
          <path
            d="M126 18 L138 28 L126 38"
            stroke={primary}
            strokeWidth={isPro ? "2.8" : "2.4"}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={isPro ? "0.95" : "0.72"}
          />
          <rect
            x="144"
            y="34"
            width="16"
            height="3.8"
            rx="1.5"
            fill={primary}
            className="ss-tab-pulse-dot"
          />
          <rect x="144" y="19" width="24" height="3.2" rx="1.5" fill={secondary} opacity={isPro ? "0.62" : "0.4"} />
        </g>
      )}

      {motif === "vault" && (
        <g>
          {isPro && <circle cx="152" cy="28" r="20" fill={primary} opacity="0.12" />}
          {/* Orbiting yield rings */}
          <ellipse
            cx="152"
            cy="28"
            rx="24"
            ry="11"
            transform="rotate(-16 152 28)"
            stroke={primary}
            strokeWidth={isPro ? "1.9" : "1.6"}
            opacity={isPro ? "0.75" : "0.52"}
          />
          <ellipse
            cx="152"
            cy="28"
            rx="19"
            ry="8"
            transform="rotate(20 152 28)"
            stroke={secondary}
            strokeWidth={isPro ? "1.6" : "1.3"}
            opacity={isPro ? "0.62" : "0.4"}
          />
          {/* Core diamond prism */}
          <path
            d="M152 16 L162 28 L152 40 L142 28 Z"
            fill={primary}
            opacity={isPro ? "0.5" : "0.35"}
            stroke={primary}
            strokeWidth={isPro ? "1.8" : "1.5"}
          />
          <circle cx="152" cy="28" r="3" fill={primary} className="ss-tab-pulse-dot" />
        </g>
      )}

      {motif === "pulse" && (
        <g>
          {isPro && (
            <path
              d="M84 30 H112 L120 19 L129 41 L138 14 L147 36 L154 27 H176 L176 56 L84 56 Z"
              fill={`url(#${gradId})`}
            />
          )}
          {/* Live ECG / session activity line */}
          <path
            d="M84 30 H112 L120 19 L129 41 L138 14 L147 36 L154 27 H176"
            stroke={primary}
            strokeWidth={isPro ? "2.4" : "2"}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={isPro ? "0.95" : "0.78"}
          />
          <path
            d="M96 34 H114 L120 26 L129 45 L138 22 L147 40 L154 32 H176"
            stroke={secondary}
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={isPro ? "0.45" : "0.28"}
          />
          {isPro && <circle cx="138" cy="14" r="6" fill={primary} opacity="0.24" className="ss-tab-pulse-dot" />}
          <circle cx="138" cy="14" r="2.8" fill={primary} className="ss-tab-pulse-dot" />
        </g>
      )}

      {motif === "shield" && (
        <g>
          {/* Hex launch chevrons */}
          <path
            d="M148 11 L164 17 V29 C164 38 156 44 148 47 C140 44 132 38 132 29 V17 L148 11 Z"
            fill={primary}
            opacity={isPro ? "0.38" : "0.24"}
            stroke={primary}
            strokeWidth={isPro ? "1.9" : "1.6"}
          />
          <path
            d="M142 30 L148 22 L154 30"
            stroke={primary}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={isPro ? "0.95" : "0.8"}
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
