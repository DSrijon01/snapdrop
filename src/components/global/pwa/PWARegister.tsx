"use client";

import { useEffect } from "react";

export function PWARegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Proactively purge legacy caches that may contain stale Next.js HTML documents
    if (typeof caches !== "undefined" && typeof caches.keys === "function") {
      caches
        .keys()
        .then((keys) => {
          for (const key of keys) {
            if (key !== "street-sync-cache-v5") {
              caches.delete(key);
            }
          }
        })
        .catch(() => {});
    }

    // 2. Register Service Worker with automatic update checks
    if ("serviceWorker" in navigator) {
      const swUrl = "/sw.js";
      navigator.serviceWorker
        .register(swUrl)
        .then((reg) => {
          reg.update().catch(() => {});
          if (reg.waiting) {
            reg.waiting.postMessage({ type: "SKIP_WAITING" });
          }
        })
        .catch((err) => {
          console.warn("[PWA] Service Worker registration failed:", err);
        });
    }

    // 3. Global error listeners to automatically recover from stale webpack chunks & evicted stylesheets
    const recoverFromChunkError = (rawMsg: string) => {
      if (typeof navigator !== "undefined" && navigator.onLine === false) return;
      const msg = (rawMsg || "").toLowerCase();
      if (
        msg.includes("loading chunk") ||
        msg.includes("chunkloaderror") ||
        msg.includes("failed to fetch dynamically imported module") ||
        msg.includes("stylesheet load failed") ||
        msg.includes("broken site styles") ||
        msg.includes("stale deployment")
      ) {
        const tsKey = "street_sync_recovery_ts";
        const countKey = "street_sync_recovery_count";
        let lastReload = 0;
        let count = 0;
        try {
          lastReload = parseInt(sessionStorage.getItem(tsKey) || "0", 10);
          count = parseInt(sessionStorage.getItem(countKey) || "0", 10);
        } catch {}

        const now = Date.now();
        if (now - lastReload > 60000) {
          count = 0;
        }
        if (count < 2 && now - lastReload > 10000) {
          try {
            sessionStorage.setItem(tsKey, String(now));
            sessionStorage.setItem(countKey, String(count + 1));
          } catch {}

          const hardReload = () => {
            // Bypass iOS Chrome WKWebView HTTP disk cache & Fastly 10-min HTML cache
            try {
              const nextUrl = new URL(window.location.href);
              nextUrl.searchParams.set("_ss_r", String(Date.now()));
              window.location.replace(nextUrl.toString());
            } catch {
              window.location.reload();
            }
          };

          if (typeof caches !== "undefined" && typeof caches.keys === "function") {
            caches
              .keys()
              .then((names) => Promise.all(names.map((n) => caches.delete(n))))
              .finally(hardReload);
          } else {
            hardReload();
          }
        }
      }
    };

    const verifyStylesAndRecover = () => {
      try {
        const isLoaded = getComputedStyle(document.documentElement)
          .getPropertyValue("--street-sync-styles-loaded")
          .trim();

        const links = Array.from(
          document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')
        );
        const hasBrokenStylesheet =
          links.length > 0 &&
          links.every((link) => {
            try {
              return !link.sheet || link.sheet.cssRules.length === 0;
            } catch {
              // Cross-origin stylesheet access throws SecurityError when loaded; treat as loaded
              return false;
            }
          });

        if (!isLoaded || isLoaded !== "1" || hasBrokenStylesheet) {
          console.warn("[PWA] Missing or evicted stylesheets detected, recovering...");
          recoverFromChunkError("broken site styles");
        }
      } catch {}
    };

    const handleWindowError = (event: ErrorEvent) => {
      recoverFromChunkError(event.message || (event.error?.message ?? ""));
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const msg = typeof reason === "string" ? reason : reason?.message || "";
      recoverFromChunkError(msg);
    };

    // Capture resource load errors (e.g. stylesheet 404s) which do not bubble to window
    const handleCaptureResourceError = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target && target.tagName === "LINK" && (target as HTMLLinkElement).rel === "stylesheet") {
        console.warn("[PWA] Critical stylesheet failed to load:", (target as HTMLLinkElement).href);
        recoverFromChunkError("stylesheet load failed");
      }
    };

    // Check styles after initial mount AND whenever the user returns from idle / BFCache on iOS Chrome
    const styleHealthCheck = setTimeout(verifyStylesAndRecover, 2000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        setTimeout(verifyStylesAndRecover, 150);
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setTimeout(verifyStylesAndRecover, 100);
      }
    };

    const handleFocus = () => {
      setTimeout(verifyStylesAndRecover, 150);
    };

    const handleServiceWorkerMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === "STALE_DEPLOYMENT_DETECTED") {
        recoverFromChunkError("stale deployment");
      }
    };

    window.addEventListener("error", handleWindowError);
    window.addEventListener("error", handleCaptureResourceError, true);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("focus", handleFocus);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", handleServiceWorkerMessage);
    }

    return () => {
      clearTimeout(styleHealthCheck);
      window.removeEventListener("error", handleWindowError);
      window.removeEventListener("error", handleCaptureResourceError, true);
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("focus", handleFocus);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("message", handleServiceWorkerMessage);
      }
    };
  }, []);

  return null;
}
