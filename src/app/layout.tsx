import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { DevnetBanner } from "@/components/global/wallet/DevnetBanner";
import { ThemeProvider } from "@/components/global/theme-logo/ThemeProvider";
import { Sidebar } from "@/components/global/layout/Sidebar";
import { GlobalHeader } from "@/components/global/layout/GlobalHeader";
import { Footer } from "@/components/global/layout/Footer";
import { MobileNavDock } from "@/components/global/layout/MobileNavDock";
import { WalletGate } from "@/components/global/wallet/WalletGate";
import { WalletContextProvider } from "@/components/global/wallet/WalletContextProvider";
import { Toaster } from "react-hot-toast";
import { SubscriptionProvider } from "@/context/SubscriptionContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { SubscriptionModal } from "@/components/global/subscription/SubscriptionModal";
import { PWARegister } from "@/components/global/pwa/PWARegister";
import { InstallPromptModal } from "@/components/global/pwa/InstallPromptModal";
import { WalletActivityTracker } from "@/components/global/wallet/WalletActivityTracker";
import { InsufficientBalanceModal } from "@/components/global/wallet/InsufficientBalanceModal";
import { JsonLd } from "@/components/global/seo/JsonLd";
import { RouteBreadcrumbJsonLd } from "@/components/global/seo/RouteBreadcrumbJsonLd";
import {
  getOrganizationJsonLd,
  getSoftwareApplicationJsonLd,
  getWebSiteJsonLd,
} from "@/lib/seo/metadata";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#DA291C",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://streetsync-ss.com"),
  title: {
    default: "Street Sync | Solana Native Super App",
    template: "%s | Street Sync",
  },
  description: "Solana Native Super App For Everyday Crypto: Real-Time Market Intelligence, High-Throughput Trading, Tokenized Stocks, Staking, Borrowing, and Digital Collectibles.",
  alternates: {
    canonical: "https://streetsync-ss.com",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  keywords: [
    "Solana",
    "Super App",
    "Crypto",
    "Trading",
    "Tokenized Stocks",
    "Crypto Borrowing",
    "SOL Staking",
    "NFTs",
    "StreetSync",
    "Market Data",
    "DeFi",
    "Web3",
  ],
  authors: [{ name: "Street Sync Team" }],
  creator: "Street Sync",
  publisher: "Street Sync",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Street Sync",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/logo.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "Street Sync | Solana Native Super App",
    description: "Solana Native Super App For Everyday Crypto: Real-Time Market Intelligence, High-Throughput Trading, and Digital Collectibles.",
    url: "https://streetsync-ss.com",
    siteName: "Street Sync",
    images: [
      {
        url: "/og-banner.png",
        width: 1024,
        height: 576,
        alt: "Street Sync - Solana Native Super App",
        type: "image/png",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Street Sync | Solana Native Super App",
    description: "Solana Native Super App For Everyday Crypto: Real-Time Market Intelligence, High-Throughput Trading, and Digital Collectibles.",
    images: ["/og-banner.png"],
    creator: "@streetsyncss",
    site: "@streetsyncss",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Street Sync" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <JsonLd
          data={[
            getOrganizationJsonLd(),
            getWebSiteJsonLd(),
            getSoftwareApplicationJsonLd(),
          ]}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var TS_KEY = 'street_sync_recovery_ts';
                var COUNT_KEY = 'street_sync_recovery_count';

                // Clean temporary cache-bust query param once fresh HTML is loaded
                try {
                  var initUrl = new URL(window.location.href);
                  if (initUrl.searchParams.has('_ss_r')) {
                    initUrl.searchParams.delete('_ss_r');
                    window.history.replaceState({}, document.title, initUrl.pathname + (initUrl.search || '') + (initUrl.hash || ''));
                  }
                } catch(e) {}

                function isStylesLoaded() {
                  try {
                    var loaded = getComputedStyle(document.documentElement)
                      .getPropertyValue('--street-sync-styles-loaded')
                      .trim();
                    if (loaded === '1') return true;
                    var links = document.querySelectorAll('link[rel="stylesheet"]');
                    if (links.length === 0) return true;
                    for (var i = 0; i < links.length; i++) {
                      try {
                        if (links[i].sheet && links[i].sheet.cssRules && links[i].sheet.cssRules.length > 0) {
                          return true;
                        }
                      } catch(secErr) {
                        // Cross-origin stylesheet loaded successfully
                        return true;
                      }
                    }
                    return false;
                  } catch(e) {
                    return true;
                  }
                }

                function triggerCacheBustedRecovery(reason) {
                  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
                  try {
                    var now = Date.now();
                    var last = parseInt(sessionStorage.getItem(TS_KEY) || '0', 10);
                    var count = parseInt(sessionStorage.getItem(COUNT_KEY) || '0', 10);
                    if (now - last > 60000) count = 0;
                    if (count >= 2 || (now - last < 10000)) return;
                    sessionStorage.setItem(TS_KEY, String(now));
                    sessionStorage.setItem(COUNT_KEY, String(count + 1));
                  } catch(e) {}

                  console.warn('[StreetSync] Recovering from stale deployment (' + reason + ')...');

                  var navigateFresh = function() {
                    try {
                      var nextUrl = new URL(window.location.href);
                      nextUrl.searchParams.set('_ss_r', String(Date.now()));
                      window.location.replace(nextUrl.toString());
                    } catch(e) {
                      window.location.reload();
                    }
                  };

                  var tasks = [];
                  if (window.caches && caches.keys) {
                    tasks.push(
                      caches.keys().then(function(keys) {
                        return Promise.all(keys.map(function(k) { return caches.delete(k); }));
                      }).catch(function() {})
                    );
                  }
                  if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
                    tasks.push(
                      navigator.serviceWorker.getRegistrations().then(function(regs) {
                        return Promise.all(regs.map(function(r) { return r.update().catch(function() {}); }));
                      }).catch(function() {})
                    );
                  }
                  if (tasks.length > 0) {
                    Promise.all(tasks).finally(navigateFresh);
                  } else {
                    navigateFresh();
                  }
                }

                function verifyStylesOrRecover(reason) {
                  if (!isStylesLoaded()) {
                    triggerCacheBustedRecovery(reason);
                  } else {
                    try { sessionStorage.setItem(COUNT_KEY, '0'); } catch(e) {}
                  }
                }

                window.addEventListener('error', function(e) {
                  var t = e.target;
                  if (!t || !t.tagName) return;
                  if (t.tagName === 'LINK' && t.rel === 'stylesheet') {
                    triggerCacheBustedRecovery('stylesheet-404');
                  } else if (t.tagName === 'SCRIPT' && t.src && t.src.indexOf('/_next/static/') !== -1) {
                    triggerCacheBustedRecovery('chunk-404');
                  }
                }, true);

                window.addEventListener('load', function() {
                  verifyStylesOrRecover('load-missing-css');
                });

                window.addEventListener('pageshow', function(e) {
                  // Check BOTH BFCache restores (persisted=true) AND cold iOS WKWebView tab restores
                  setTimeout(function() {
                    verifyStylesOrRecover(e.persisted ? 'bfcache-missing-css' : 'pageshow-missing-css');
                  }, 150);
                });

                document.addEventListener('visibilitychange', function() {
                  if (document.visibilityState === 'visible' && document.readyState === 'complete') {
                    setTimeout(function() {
                      verifyStylesOrRecover('wake-missing-css');
                    }, 150);
                  }
                });
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} antialiased`}
      >
        <ThemeProvider defaultTheme="light">
          <LanguageProvider>
            <WalletContextProvider>
              <SubscriptionProvider>
                <PWARegister />
                <WalletActivityTracker />
                <DevnetBanner />
                <div className="flex flex-col h-[100dvh] overflow-hidden bg-background">
                  <GlobalHeader />
                  <div className="flex flex-1 overflow-hidden relative">
                    <Sidebar />
                    <main className="flex-1 overflow-y-auto relative w-full pb-20 md:pb-0">
                      <RouteBreadcrumbJsonLd />
                      <WalletGate>
                        {children}
                      </WalletGate>
                    </main>
                  </div>
                  <Footer />
                  <MobileNavDock />
                </div>
                <InstallPromptModal />
                <Toaster position="bottom-right" />
                <SubscriptionModal />
                <InsufficientBalanceModal />
              </SubscriptionProvider>
            </WalletContextProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}


