"use client";

import { motion } from "framer-motion";
import { useTheme } from "./ThemeProvider";

interface LogoProps {
  className?: string;
  size?: number;
}

export const Logo = ({ className = "", size = 40 }: LogoProps) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <motion.div
      className={`relative flex items-center justify-center shrink-0 overflow-hidden rounded-xl transition-all ${
        isDark
          ? "border border-transparent drop-shadow-[0_0_8px_rgba(250,204,21,0.22)]"
          : "shadow-md border border-red-500/20 group-hover:border-red-500/50"
      } ${className}`}
      style={{ width: size, height: size }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      <img
        src={isDark ? "/logo-dark.png" : "/logo.png"}
        alt="Street Sync"
        className={`w-full h-full select-none ${isDark ? "object-contain" : "object-cover"}`}
        width={size}
        height={size}
      />
    </motion.div>
  );
};
