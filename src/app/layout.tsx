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
import { SubscriptionModal } from "@/components/global/subscription/SubscriptionModal";
import { PWARegister } from "@/components/global/pwa/PWARegister";
import { InstallPromptModal } from "@/components/global/pwa/InstallPromptModal";
import { WalletActivityTracker } from "@/components/global/wallet/WalletActivityTracker";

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
  description: "Solana Native Super App For Everyday Crypto: Real-Time Market Intelligence, High-Throughput Trading, and Digital Collectibles.",
  keywords: [
    "Solana",
    "Super App",
    "Crypto",
    "Trading",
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
    icon: "/pwa-192x192.png",
    shortcut: "/pwa-192x192.png",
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
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                window.addEventListener('error', function(e) {
                  if (e.target && e.target.tagName === 'LINK' && e.target.rel === 'stylesheet') {
                    console.warn('[StreetSync] Stylesheet load error detected:', e.target.href);
                    try {
                      var key = 'street_sync_css_retry';
                      var now = Date.now();
                      var last = parseInt(sessionStorage.getItem(key) || '0', 10);
                      if (now - last > 15000) {
                        sessionStorage.setItem(key, String(now));
                        if (window.caches && caches.keys) {
                          caches.keys().then(function(keys) {
                            return Promise.all(keys.map(function(k) { return caches.delete(k); }));
                          }).finally(function() {
                            window.location.reload();
                          });
                        } else {
                          window.location.reload();
                        }
                      }
                    } catch(err) {}
                  }
                }, true);
                window.addEventListener('pageshow', function(e) {
                  if (e.persisted) {
                    try {
                      var loaded = getComputedStyle(document.documentElement).getPropertyValue('--street-sync-styles-loaded').trim();
                      if (!loaded || loaded !== '1') {
                        window.location.reload();
                      }
                    } catch(err) {}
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
            </SubscriptionProvider>
          </WalletContextProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}


