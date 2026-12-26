import type { Metadata } from "next";

export const SITE_URL = "https://streetsync-ss.com";
export const SITE_NAME = "Street Sync";
export const DEFAULT_OG_IMAGE = "/og-banner.png";

export const OFFICIAL_SOCIAL_LINKS = {
  x: "https://x.com/streetsyncss",
  discord: "https://discord.gg/gTz6DDmFq",
  telegram: "https://t.me/streetsync",
} as const;

export const SITE_FAQ_ITEMS = [
  {
    question: "What is Street Sync?",
    answer:
      "Street Sync is a Solana-native Web3 super app that unifies token swaps, tokenized stock trading, options, delivery futures, perpetual swaps, native SOL staking, crypto- and stock-backed borrowing, real-time market intelligence, prediction markets, and digital collectibles inside one non-custodial interface.",
  },
  {
    question: "Is Street Sync non-custodial? Does it ever store my private keys?",
    answer:
      "Yes, Street Sync is strictly non-custodial. We never ask for, view, transmit, or store private keys or seed phrases. Every on-chain action is signed directly inside your own Solana wallet such as Phantom or Solflare.",
  },
  {
    question: "Why do I need to connect a Solana wallet to enter the application?",
    answer:
      "Street Sync uses wallet-gated access so your portfolio, on-chain balances, login streak progression, leaderboard standing, NFT vault, and Pro subscriptions are tied directly to your cryptographic Solana address without email passwords or centralized accounts.",
  },
  {
    question: "Which Solana wallets and devices are supported?",
    answer:
      "Street Sync supports Phantom, Solflare, and Solana Mobile Wallet Adapter compatible wallets across desktop browsers, mobile browsers (iOS & Android), and installable Progressive Web App (PWA) mode.",
  },
  {
    question: "What can I trade and stake on Street Sync?",
    answer:
      "Users can swap Solana tokens, trade tokenized stocks, options, delivery futures, and perpetual swaps in the Trade terminal, stake SOL natively in SS Staking, and unlock Pro banking to borrow USDSS or preferred currencies against crypto or stock collateral.",
  },
  {
    question: "Does Street Sync support multiple languages and local currencies?",
    answer:
      "Yes. Street Sync supports 18+ global languages and live foreign-exchange currency conversion so prices, charts, and balances adapt to your preferred language and local fiat currency while keeping Solana as the native settlement asset.",
  },
  {
    question: "Which Solana network does Street Sync currently operate on?",
    answer:
      "Street Sync currently operates on Solana Devnet while core modules undergo live testing and iterative upgrades. Users can test features using Devnet SOL without risking mainnet funds.",
  },
] as const;

interface BuildPageMetadataOptions {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noIndex?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords = [],
  noIndex = false,
}: BuildPageMetadataOptions): Metadata {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl = normalizedPath === "/" ? SITE_URL : `${SITE_URL}${normalizedPath}`;

  return {
    title,
    description,
    ...(keywords.length > 0 ? { keywords } : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
            googleBot: {
              index: false,
              follow: false,
            },
          },
        }
      : {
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
        }),
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      type: "website",
      images: [
        {
          url: DEFAULT_OG_IMAGE,
          width: 1024,
          height: 576,
          alt: `${SITE_NAME} — ${title}`,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [DEFAULT_OG_IMAGE],
      creator: "@streetsyncss",
      site: "@streetsyncss",
    },
  };
}

export function getOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/logo.png`,
      width: 512,
      height: 512,
    },
    description:
      "Solana Native Super App for everyday crypto trading, tokenized stocks, staking, crypto-backed borrowing, market intelligence, prediction markets, and digital collectibles.",
    sameAs: [
      OFFICIAL_SOCIAL_LINKS.x,
      OFFICIAL_SOCIAL_LINKS.discord,
      OFFICIAL_SOCIAL_LINKS.telegram,
    ],
  };
}

export function getWebSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    publisher: {
      "@id": `${SITE_URL}/#organization`,
    },
    inLanguage: "en",
  };
}

export function getSoftwareApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": `${SITE_URL}/#webapp`,
    name: `${SITE_NAME} — Solana Native Super App`,
    url: SITE_URL,
    applicationCategory: "FinanceApplication",
    operatingSystem: "Web, iOS, Android",
    browserRequirements: "Requires JavaScript and a Solana-compatible wallet",
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    publisher: {
      "@id": `${SITE_URL}/#organization`,
    },
    featureList: [
      "Solana token swaps and decentralized trading",
      "Tokenized stocks, options, delivery futures, and perpetual swaps",
      "Native SOL staking and crypto/stock-backed Pro borrowing",
      "Real-time crypto and equities market data and news",
      "On-chain prediction markets (E-Plays) and blockchain address scanner (SS Scan)",
      "Digital collectibles vault and NFT marketplace",
      "Multi-language interface with live local currency conversion",
    ],
  };
}

export function getBreadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path === "/" ? SITE_URL : `${SITE_URL}${item.path}`,
    })),
  };
}

export function getFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: SITE_FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function getNewsCollectionJsonLd(
  articles: Array<{ title: string; url?: string; publishedAt?: string; source?: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Street Sync Market News",
    url: `${SITE_URL}/market-news`,
    description:
      "Live hourly crypto, Solana, macro, and tokenized equities market headlines curated by Street Sync.",
    publisher: {
      "@id": `${SITE_URL}/#organization`,
    },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: articles.slice(0, 10).map((art, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "NewsArticle",
          headline: art.title,
          ...(art.url ? { url: art.url } : {}),
          ...(art.publishedAt ? { datePublished: art.publishedAt } : {}),
          publisher: {
            "@type": "Organization",
            name: art.source || SITE_NAME,
          },
        },
      })),
    },
  };
}
