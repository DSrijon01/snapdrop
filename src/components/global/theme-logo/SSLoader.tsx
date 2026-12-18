"use client";

import { useId } from "react";
import { useTheme } from "./ThemeProvider";

export type SSLoaderMode = "auto" | "red" | "blue" | "yellow";

export interface SSLoaderProps {
  mode?: SSLoaderMode;
  size?: number;
  label?: boolean;
  labelColor?: string;
  className?: string;
}

const SS_PATH =
  "M76.04 140.66 80.06 112.11Q80.52 108.78 79.66 107.87Q78.8 106.96 75.6 107.41L34.52 113.19Q21.22 115.06 23.17 101.22L27.6 69.7Q29.54 55.86 42.84 53.99L118.09 43.42Q131.39 41.55 129.45 55.38L126.35 77.45L83.59 83.46L86.42 63.32Q86.91 59.82 86.12 58.98Q85.33 58.15 81.96 58.62L76.07 59.45Q72.87 59.9 71.73 61.01Q70.58 62.11 70.09 65.61L66.2 93.28Q65.71 96.79 66.58 97.61Q67.46 98.43 70.65 97.98L111.73 92.21Q125.03 90.34 123.09 104.17L118.53 136.57Q116.59 150.41 103.29 152.28L28.04 162.85Q14.74 164.72 16.68 150.89L19.78 128.82L62.54 122.81L59.71 142.95Q59.22 146.45 60.01 147.29Q60.8 148.12 64.17 147.65L70.06 146.82Q73.26 146.37 74.41 145.26Q75.55 144.16 76.04 140.66Z M186.11 125.19 190.12 96.64Q190.59 93.31 189.73 92.4Q188.87 91.49 185.67 91.94L144.59 97.72Q131.29 99.59 133.24 85.75L137.67 54.23Q139.61 40.39 152.91 38.52L228.16 27.95Q241.46 26.08 239.52 39.91L236.42 61.98L193.66 67.99L196.49 47.85Q196.98 44.35 196.19 43.51Q195.4 42.68 192.03 43.15L186.14 43.98Q182.94 44.43 181.79 45.54Q180.65 46.64 180.16 50.14L176.27 77.82Q175.78 81.32 176.65 82.14Q177.52 82.96 180.72 82.51L221.8 76.74Q235.1 74.87 233.15 88.7L228.6 121.1Q226.66 134.94 213.36 136.81L138.11 147.38Q124.81 149.25 126.75 135.42L129.85 113.35L172.61 107.34L169.78 127.48Q169.29 130.98 170.08 131.82Q170.87 132.65 174.24 132.18L180.13 131.35Q183.33 130.9 184.47 129.79Q185.62 128.69 186.11 125.19Z";

const WAVE =
  "M-130 0q16.25 -7 32.5 0q16.25 7 32.5 0q16.25 -7 32.5 0q16.25 7 32.5 0q16.25 -7 32.5 0q16.25 7 32.5 0q16.25 -7 32.5 0q16.25 7 32.5 0q16.25 -7 32.5 0q16.25 7 32.5 0q16.25 -7 32.5 0q16.25 7 32.5 0q16.25 -7 32.5 0q16.25 7 32.5 0q16.25 -7 32.5 0q16.25 7 32.5 0V320H-130Z";

const MODES = {
  red: {
    extr: "#FFD23F",
    base: "#FFF4E6",
    back: "#B00E22",
    front: "#E3182D",
    line: "#111111",
    label: "#111111",
  },
  blue: {
    extr: "#60A5FA",
    base: "#F0F7FF",
    back: "#1558A8",
    front: "#2081E2",
    line: "#0A1628",
    label: "#3B9BFF",
  },
  yellow: {
    extr: "#FFFFFF",
    base: "#262626",
    back: "#D9A915",
    front: "#FFD23F",
    line: "#111111",
    label: "#FFD23F",
  },
} as const;

const CSS = `.ssl-pop{transform-origin:126px 96px;animation:ssl-pop 2.6s infinite}.ssl-lvl{animation:ssl-fill 2.6s infinite}.ssl-wv-front{animation:ssl-wave-l 1s linear infinite}.ssl-wv-back{animation:ssl-wave-r 1.4s linear infinite}@keyframes ssl-fill{0%{transform:translateY(184px);animation-timing-function:cubic-bezier(.45,0,.35,1)}70%{transform:translateY(12px)}86%{transform:translateY(12px);animation-timing-function:cubic-bezier(.6,0,.9,.4)}100%{transform:translateY(184px)}}@keyframes ssl-pop{0%,68%{transform:scale(1)}74%{transform:scale(1.07)}80%,100%{transform:scale(1)}}@keyframes ssl-wave-l{from{transform:translateX(0)}to{transform:translateX(-65px)}}@keyframes ssl-wave-r{from{transform:translateX(0)}to{transform:translateX(65px)}}@media (prefers-reduced-motion:reduce){.ssl-pop,.ssl-wv-front,.ssl-wv-back{animation:none}.ssl-lvl{animation:none;transform:translateY(98px)}}.ssl-dot{animation:ssl-dot 1.2s infinite}.ssl-dot:nth-child(2){animation-delay:.2s}.ssl-dot:nth-child(3){animation-delay:.4s}@keyframes ssl-dot{0%,60%,100%{opacity:.25}30%{opacity:1}}@media (prefers-reduced-motion:reduce){.ssl-dot{animation:none;opacity:1}}`;

/**
 * Street Sync liquid-fill vessel loader.
 * Automatically uses Red in light/white mode and the Blue & White SVG loader in dark mode when mode="auto".
 */
export function SSLoader({
  mode = "auto",
  size = 140,
  label = false,
  labelColor,
  className = "",
}: SSLoaderProps) {
  const { theme } = useTheme();
  const uid = "ssl" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedMode = mode === "auto" ? (theme === "dark" ? "blue" : "red") : mode;
  const c = MODES[resolvedMode] ?? MODES.red;
  const ss = `#${uid}-ss`;
  const svgHeight = Math.round((size * 200) / 260);

  return (
    <div
      role="status"
      className={className}
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        gap: Math.round(size * 0.08),
      }}
    >
      <style>{CSS}</style>
      {resolvedMode === "blue" ? (
        <img
          src="/ss-loader-blue.svg"
          alt=""
          width={size}
          height={svgHeight}
          aria-hidden="true"
          className="select-none pointer-events-none"
          style={{ width: size, height: svgHeight }}
        />
      ) : (
        <svg
          viewBox="0 0 260 200"
          width={size}
          height={svgHeight}
          aria-hidden="true"
          style={{ overflow: "visible" }}
        >
          <defs>
            <path id={`${uid}-ss`} d={SS_PATH} />
            <clipPath id={`${uid}-clip`}>
              <use href={ss} />
            </clipPath>
          </defs>
          <g className="ssl-pop">
            <use
              href={ss}
              transform="translate(7 7)"
              fill={c.extr}
              stroke={c.line}
              strokeWidth="10"
              strokeLinejoin="round"
              paintOrder="stroke"
            />
            <use
              href={ss}
              fill={c.base}
              stroke={c.line}
              strokeWidth="10"
              strokeLinejoin="round"
              paintOrder="stroke"
            />
            <g clipPath={`url(#${uid}-clip)`}>
              <g className="ssl-lvl">
                <g transform="translate(-32 -4)">
                  <path className="ssl-wv-back" d={WAVE} fill={c.back} />
                </g>
                <g transform="translate(0 4)">
                  <path className="ssl-wv-front" d={WAVE} fill={c.front} />
                </g>
              </g>
              <ellipse
                cx="74"
                cy="46"
                rx="34"
                ry="8"
                transform="rotate(-14 74 46)"
                fill="#fff"
                opacity=".35"
              />
            </g>
            <use
              href={ss}
              fill="none"
              stroke={c.line}
              strokeWidth="5"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      )}
      {label ? (
        <span
          className="font-display"
          style={{
            fontWeight: 700,
            fontSize: Math.max(12, Math.round(size * 0.085)),
            letterSpacing: "0.2em",
            color: labelColor ?? c.label,
            transform: "skewX(-12deg)",
          }}
        >
          LOADING<span className="ssl-dot">.</span>
          <span className="ssl-dot">.</span>
          <span className="ssl-dot">.</span>
        </span>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </div>
  );
}

export default SSLoader;
