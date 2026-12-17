"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import {
  LEADERBOARD_UNLOCK_LEVEL,
  useDailyStreak,
} from "@/lib/streak/useDailyStreak";
import { useLanguage } from "@/context/LanguageContext";

export function UserAvatar() {
  const router = useRouter();
  const { publicKey, wallet } = useWallet();
  const { connection } = useConnection();
  const { formatSolFiat, t } = useLanguage();
  const [balance, setBalance] = useState<number | null>(null);

  const walletAddress = publicKey ? publicKey.toBase58() : null;

  const {
    streak,
    levelInfo,
    levelEvent,
    progressPercent,
    daysToNextLevel,
    leaderboardUnlocked,
  } = useDailyStreak(walletAddress, {
    connection,
    publicKey,
    walletProvider: wallet?.adapter?.name,
    autoSyncOnLogin: false,
  });

  useEffect(() => {
    if (!publicKey) return;

    connection
      .getBalance(publicKey)
      .then((lamports) => {
        setBalance(lamports / LAMPORTS_PER_SOL);
      })
      .catch(console.error);

    const id = connection.onAccountChange(publicKey, (acc) => {
      setBalance(acc.lamports / LAMPORTS_PER_SOL);
    });

    return () => {
      connection.removeAccountChangeListener(id);
    };
  }, [publicKey, connection]);

  const seed = publicKey ? publicKey.toString() : "guest";
  const displayId = publicKey ? publicKey.toString().substring(0, 4).toUpperCase() : "GUEST";

  const openLeaderboard = () => {
    if (!leaderboardUnlocked) return;
    router.push("/leaderboard");
  };

  return (
    <div
      role={leaderboardUnlocked ? "button" : undefined}
      tabIndex={leaderboardUnlocked ? 0 : undefined}
      onClick={leaderboardUnlocked ? openLeaderboard : undefined}
      onKeyDown={
        leaderboardUnlocked
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openLeaderboard();
              }
            }
          : undefined
      }
      title={
        leaderboardUnlocked
          ? t("streak.openLeaderboard")
          : t("streak.unlockHint", { level: LEADERBOARD_UNLOCK_LEVEL })
      }
      className={`flex items-center justify-center md:group-hover:justify-between gap-2.5 w-full min-w-0 group/avatar rounded-2xl transition-all duration-200 md:group-hover:px-2.5 md:group-hover:py-2 md:group-hover:border md:group-hover:border-border/80 md:group-hover:bg-background/60 ${
        leaderboardUnlocked
          ? "cursor-pointer md:group-hover:hover:border-foreground/20 md:group-hover:hover:bg-background/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          : "cursor-default"
      }`}
    >
      {/* Avatar Image Wrapper with static clean white hue regardless of level */}
      <div
        className="relative shrink-0 w-10 h-10 rounded-xl border border-border/80 bg-white shadow-[0_0_10px_rgba(255,255,255,0.18)] flex items-center justify-center p-1 transition-all duration-200 group-hover/avatar:scale-105"
      >
        <img
          src={`https://api.dicebear.com/7.x/bottts/svg?seed=${seed}&backgroundColor=transparent`}
          alt="User Avatar"
          className="w-full h-full object-contain animate-bounce pointer-events-auto"
        />
      </div>

      {/* Expanded Text & Level Progression Area */}
      <div className="md:hidden md:group-hover:flex flex-col justify-center whitespace-nowrap transition-opacity overflow-hidden flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1.5 w-full">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[13px] font-black text-foreground font-display tracking-tight truncate">
              User_{displayId}
            </span>
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse drop-shadow-[0_0_5px_rgba(16,185,129,0.8)] shrink-0" />
          </div>

          {/* Boxy Level Badge */}
          <span
            className={`inline-flex items-center justify-center px-2 py-0.5 rounded-sm text-[9px] font-mono font-black uppercase tracking-wider shrink-0 ${levelInfo.solidBadgeClass}`}
            title={levelInfo.title}
          >
            {t("streak.level")} {levelInfo.level}
          </span>
        </div>

        <div className="flex items-center justify-between gap-1.5 mt-0.5">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono truncate">
            {balance !== null ? (
              <>
                {balance.toFixed(2)} SOL
                {formatSolFiat(balance, { compact: true }) ? (
                  <span className="text-foreground/70"> · {formatSolFiat(balance, { compact: true })}</span>
                ) : null}
              </>
            ) : (
              t("streak.loading")
            )}
          </span>
          <span className="text-[9px] font-mono font-bold text-foreground/80 uppercase shrink-0">
            {t("streak.day")} {streak}
          </span>
        </div>

        {/* Compact Level Progression Bar */}
        <div className="mt-1.5 space-y-1 w-full">
          <div className="h-1.5 w-full rounded-full bg-muted/80 border border-border/50 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ type: "spring", stiffness: 220, damping: 24 }}
              style={{
                backgroundColor: levelInfo.glowColor,
                boxShadow: `0 0 8px ${levelInfo.glowColor}`,
              }}
              className="h-full rounded-full"
            />
          </div>

          <div className="flex items-center justify-between gap-1.5 text-[8.5px] font-mono text-muted-foreground uppercase tracking-wide">
            <span className="font-bold text-foreground/85 truncate">
              {levelInfo.title}
              {levelEvent === "up" && (
                <span className="ml-1 text-emerald-500 font-black">• UP</span>
              )}
              {levelEvent === "down" && (
                <span className="ml-1 text-red-500 font-black">• DOWN</span>
              )}
            </span>
            <span className="shrink-0 font-bold">
              {levelInfo.nextLevelDays
                ? t("streak.toLevel", { days: daysToNextLevel, level: levelInfo.level + 1 })
                : t("streak.max")}
            </span>
          </div>
        </div>
      </div>

      {/* Level 2+ Hover-Expand Circular Arrow Pill (Desktop only, hidden at Level 1; fixed outer slot prevents text jitter) */}
      {leaderboardUnlocked && (
        <div
          aria-hidden="true"
          className="hidden md:group-hover:flex w-8 shrink-0 items-center justify-end"
        >
          <div
            style={{
              backgroundColor: `${levelInfo.glowColor}1A`,
              borderColor: `${levelInfo.glowColor}66`,
              boxShadow: `0 0 10px ${levelInfo.glowColor}22`,
            }}
            className="flex shrink-0 items-center justify-center rounded-full border h-7 w-7 group-hover/avatar:w-8 transition-all duration-200 ease-out"
          >
            <ChevronRight
              size={14}
              strokeWidth={2.75}
              style={{ color: levelInfo.glowColor }}
              className="transition-transform duration-200 group-hover/avatar:translate-x-0.5"
            />
          </div>
        </div>
      )}
    </div>
  );
}
