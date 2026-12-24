export type NavTabMotifId =
  | "chart"
  | "news"
  | "radar"
  | "bolt"
  | "terminal"
  | "vault"
  | "pulse"
  | "shield"
  | "rocket";

export type NavThemeMode = "light" | "dark";

export interface NavTabThemeTokens {
  /** Base horizontal wash visible on hover (fades left-to-right so text stays crisp) */
  hoverGradient: string;
  /** Stronger horizontal wash for the currently active tab */
  activeGradient: string;
  /** Ambient right-side radial energy glow (Discord Shop / Nameplate style) */
  radialGlow: string;
  /** Diagonal light sheen sweep gradient */
  sheenGradient: string;
  /** Inner border highlight when hovered */
  hoverBorder: string;
  /** Inner border highlight when active */
  activeBorder: string;
  /** Left vertical indicator pill color + soft glow */
  indicatorColor: string;
  indicatorGlow: string;
  /** Primary & secondary vector strokes for the masked right-side motif */
  motifPrimary: string;
  motifSecondary: string;
  /** Soft drop shadow tint on the active/hovered icon */
  iconGlow: string;
  /** Top-edge highlight gradient for mobile bottom dock active pill */
  dockTopLine: string;
  /** Atmospheric resting gradient used when a Pro tab is unlocked */
  restingGradient?: string;
  /** Atmospheric resting border used when a Pro tab is unlocked */
  restingBorder?: string;
  /** Subtle ambient outer glow shadow for unlocked Pro tabs */
  ambientShadow?: string;
  /** Secondary atmospheric ray/grid stroke color for Pro graphic backdrop */
  atmosphereStroke?: string;
}

/**
 * Declarative theme tokens for Discord-inspired animated nav tabs.
 * Strictly follows Street Sync's Light (Supreme Red & White) and Dark (OpenSea Blue & Dark) themes.
 */
export const NAV_TAB_THEMES: Record<NavThemeMode, NavTabThemeTokens> = {
  light: {
    hoverGradient:
      "linear-gradient(90deg, rgba(218, 41, 28, 0.06) 0%, rgba(218, 41, 28, 0.14) 55%, rgba(255, 77, 61, 0.24) 100%)",
    activeGradient:
      "linear-gradient(90deg, rgba(218, 41, 28, 0.11) 0%, rgba(218, 41, 28, 0.19) 55%, rgba(255, 77, 61, 0.28) 100%)",
    radialGlow:
      "radial-gradient(circle at 88% 50%, rgba(255, 59, 48, 0.36) 0%, rgba(218, 41, 28, 0.14) 46%, transparent 74%)",
    sheenGradient:
      "linear-gradient(110deg, transparent 22%, rgba(255, 255, 255, 0.68) 48%, rgba(255, 200, 195, 0.32) 55%, transparent 78%)",
    hoverBorder: "rgba(218, 41, 28, 0.34)",
    activeBorder: "rgba(218, 41, 28, 0.50)",
    indicatorColor: "#DA291C",
    indicatorGlow: "0 0 10px rgba(218, 41, 28, 0.65)",
    motifPrimary: "#DA291C",
    motifSecondary: "#ff6b57",
    iconGlow: "drop-shadow(0 0 6px rgba(218, 41, 28, 0.40))",
    dockTopLine:
      "linear-gradient(90deg, transparent 10%, #DA291C 50%, transparent 90%)",
  },
  dark: {
    hoverGradient:
      "linear-gradient(90deg, rgba(32, 129, 226, 0.10) 0%, rgba(32, 129, 226, 0.22) 55%, rgba(56, 189, 248, 0.32) 100%)",
    activeGradient:
      "linear-gradient(90deg, rgba(32, 129, 226, 0.16) 0%, rgba(32, 129, 226, 0.28) 55%, rgba(56, 189, 248, 0.38) 100%)",
    radialGlow:
      "radial-gradient(circle at 88% 50%, rgba(56, 189, 248, 0.44) 0%, rgba(32, 129, 226, 0.18) 46%, transparent 74%)",
    sheenGradient:
      "linear-gradient(110deg, transparent 22%, rgba(186, 230, 253, 0.30) 48%, rgba(255, 255, 255, 0.22) 55%, transparent 78%)",
    hoverBorder: "rgba(56, 189, 248, 0.36)",
    activeBorder: "rgba(56, 189, 248, 0.56)",
    indicatorColor: "#38bdf8",
    indicatorGlow: "0 0 12px rgba(56, 189, 248, 0.80)",
    motifPrimary: "#38bdf8",
    motifSecondary: "#2081e2",
    iconGlow: "drop-shadow(0 0 8px rgba(56, 189, 248, 0.55))",
    dockTopLine:
      "linear-gradient(90deg, transparent 10%, #38bdf8 50%, transparent 90%)",
  },
};

/**
 * Rich Atmospheric Pro Tab Ambiance — 100% cohesive within Red & White (Light)
 * and Blue & Dark (Dark), replacing the PRO pill with a full elevated banner,
 * crisp white typography, luminous layered vector graphics, and subtle energy rays.
 */
export const NAV_TAB_PRO_THEMES: Record<NavThemeMode, NavTabThemeTokens> = {
  light: {
    restingGradient:
      "linear-gradient(100deg, #DA291C 0%, #DA291C 64%, #e52d1f 100%)",
    hoverGradient:
      "linear-gradient(100deg, #cf2417 0%, #DA291C 58%, #eb3223 100%)",
    activeGradient:
      "linear-gradient(100deg, #cc2216 0%, #DA291C 54%, #eb3223 100%)",
    radialGlow:
      "radial-gradient(circle at 86% 50%, rgba(255, 65, 50, 0.34) 0%, rgba(218, 41, 28, 0.14) 48%, transparent 74%)",
    sheenGradient:
      "linear-gradient(110deg, transparent 20%, rgba(255, 255, 255, 0.34) 48%, rgba(255, 255, 255, 0.16) 56%, transparent 78%)",
    restingBorder: "rgba(218, 41, 28, 0.65)",
    hoverBorder: "rgba(255, 255, 255, 0.35)",
    activeBorder: "rgba(255, 255, 255, 0.45)",
    indicatorColor: "#ffffff",
    indicatorGlow: "0 0 10px rgba(255, 255, 255, 0.85)",
    motifPrimary: "#ffffff",
    motifSecondary: "rgba(255, 255, 255, 0.78)",
    atmosphereStroke: "#ffffff",
    iconGlow: "drop-shadow(0 0 8px rgba(255, 255, 255, 0.45))",
    ambientShadow: "0 0 14px rgba(218, 41, 28, 0.45)",
    dockTopLine:
      "linear-gradient(90deg, transparent 6%, #DA291C 50%, transparent 94%)",
  },
  dark: {
    restingGradient:
      "linear-gradient(100deg, #0b2447 0%, #1557a8 56%, #2081e2 100%)",
    hoverGradient:
      "linear-gradient(100deg, #0c2b56 0%, #1964bf 50%, #2b94f8 100%)",
    activeGradient:
      "linear-gradient(100deg, #0d3061 0%, #1b6cd0 48%, #38bdf8 100%)",
    radialGlow:
      "radial-gradient(circle at 86% 50%, rgba(125, 211, 252, 0.46) 0%, rgba(56, 189, 248, 0.20) 46%, transparent 76%)",
    sheenGradient:
      "linear-gradient(110deg, transparent 18%, rgba(224, 242, 254, 0.38) 48%, rgba(255, 255, 255, 0.22) 56%, transparent 80%)",
    restingBorder: "rgba(125, 211, 252, 0.34)",
    hoverBorder: "rgba(125, 211, 252, 0.58)",
    activeBorder: "rgba(186, 230, 253, 0.72)",
    indicatorColor: "#e0f2fe",
    indicatorGlow: "0 0 14px rgba(125, 211, 252, 0.95)",
    motifPrimary: "#e0f2fe",
    motifSecondary: "#7dd3fc",
    atmosphereStroke: "#bae6fd",
    iconGlow: "drop-shadow(0 0 10px rgba(125, 211, 252, 0.75))",
    ambientShadow: "0 4px 20px rgba(32, 129, 226, 0.34)",
    dockTopLine:
      "linear-gradient(90deg, transparent 6%, #38bdf8 50%, transparent 94%)",
  },
};

/** Maps each Street Sync moduleId to its signature right-anchored vector motif. */
export const MODULE_NAV_MOTIFS: Record<string, NavTabMotifId> = {
  "market-data": "chart",
  "market-news": "news",
  "ss-scan": "radar",
  "e-plays": "bolt",
  openclaw: "terminal",
  snbl: "vault",
  sessions: "pulse",
  launch: "shield",
  trade: "rocket",
};
