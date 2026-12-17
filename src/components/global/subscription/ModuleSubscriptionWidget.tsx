"use client";

import React from "react";
import { ChevronRight } from "lucide-react";
import { useSubscription } from "@/context/SubscriptionContext";
import { useWallet } from "@solana/wallet-adapter-react";
import Link from "next/link";
import { SubscriptionBadge } from "@/components/global/subscription/SubscriptionCountdown";
import { getStoredPhantomSession } from "@/lib/wallet/phantomDeeplink";
import { useLanguage } from "@/context/LanguageContext";

interface ModuleSubscriptionWidgetProps {
  moduleId: string;
}

export const ModuleSubscriptionWidget: React.FC<ModuleSubscriptionWidgetProps> = ({ moduleId }) => {
  const { subscriptions, hasAccess, openSubscriptionModal } = useSubscription();
  const { connected } = useWallet();
  const { t } = useLanguage();

  const isWalletConnected = connected || (typeof window !== "undefined" && (Boolean(getStoredPhantomSession()) || Boolean(localStorage.getItem("streetsync_solana_auth_user"))));

  if (!isWalletConnected) return null;

  const sub = subscriptions[moduleId];
  const active = hasAccess(moduleId);
  const isCancelled = sub?.isCancelled || false;

  return (
    <div className="flex items-center gap-1.5 sm:gap-2.5 font-sans shrink-0">
      {/* Mobile compact view (< sm) */}
      <div className="flex items-center gap-1.5 sm:hidden">
        <SubscriptionBadge
          expiresAt={sub?.expiresAt || null}
          isCancelled={isCancelled}
          onClick={() => openSubscriptionModal(moduleId)}
          compact
        />

        {active ? (
          <Link
            href={`/${moduleId}/${moduleId.replace(/-/g, "")}-pro`}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-[11px] font-bold uppercase tracking-wider transition-all shadow-sm active:scale-95 shrink-0"
          >
            <span>{t("sub.pro")}</span>
            <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </Link>
        ) : (
          <button
            onClick={() => openSubscriptionModal(moduleId)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-[11px] font-bold uppercase tracking-wider transition-all shadow-sm active:scale-95 shrink-0 cursor-pointer"
          >
            <span>{t("sub.pro")}</span>
            <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        )}
      </div>

      {/* Desktop standard view (>= sm) */}
      <div className="hidden sm:flex items-center gap-2.5">
        <SubscriptionBadge
          expiresAt={sub?.expiresAt || null}
          isCancelled={isCancelled}
          onClick={() => openSubscriptionModal(moduleId)}
        />

        {active ? (
          <Link
            href={`/${moduleId}/${moduleId.replace(/-/g, "")}-pro`}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-md shadow-primary/20 group hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>{t("sub.goToPro")}</span>
            <ChevronRight className="w-4 h-4 stroke-[2.5] group-hover:translate-x-0.5 transition-transform" />
          </Link>
        ) : (
          <button
            onClick={() => openSubscriptionModal(moduleId)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-md shadow-primary/20 group hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <span>{t("sub.unlockPro")}</span>
            <ChevronRight className="w-4 h-4 stroke-[2.5] group-hover:translate-x-0.5 transition-transform" />
          </button>
        )}
      </div>
    </div>
  );
};

