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
          ? "shadow-md border border-[#2081e2]/45 group-hover:border-[#60a5fa]/75 drop-shadow-[0_0_10px_rgba(32,129,226,0.35)]"
          : "shadow-md border border-red-500/20 group-hover:border-red-500/50"
      } ${className}`}
      style={{ width: size, height: size }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      <img
        src={isDark ? "/logo-dark-blue.png" : "/logo.png"}
        alt="Street Sync"
        className="w-full h-full select-none object-cover"
        width={size}
        height={size}
      />
    </motion.div>
  );
};
