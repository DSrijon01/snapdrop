# Street Sync Solana Devnet Recurring Issues & Troubleshooting Guide

This document maintains a quick-lookup index of recurring issues encountered on Solana Devnet across One-Click Launch, Treasury Custody, Candy Machines, and the NFT Marketplace, along with permanent solutions.

For complete in-depth implementation patterns, architecture diagrams, and checklists, refer to the full [Solana Devnet Runbook](docs/SOLANA_DEVNET_RUNBOOK.md).  
For build failures, compilation errors, and CI recalibration playbooks, see [Build Failures & Recalibration Guide](BUILD_FAILURES.md).  
For planned stage pushes (Avatar, Arcade) and pending performance optimizations, see [Future Improvements & Roadmap](docs/FUTURE_IMPROVEMENTS_AND_ROADMAP.md).

---

## Recurring Issues Quick Index

| # | Error / Symptom | Trigger Flow | Root Cause | Fix / Permanent Pattern |
|---|---|---|---|---|
| **1** | `400 Confirmed tx not found` (Irys/Arweave) | One-Click Launch asset upload | Image >= 100 KiB triggers Devnet funding tx; Irys bundler nodes lag behind Solana | Pass files through `compressImageForDevnet()` (`src/utils/imageCompressor.ts`) to ensure < 100 KiB (free upload, zero funding tx). |
| **2** | `Simulation failed: Blockhash not found` (Stale Blockhash) | Any transaction submission | Public RPC node desync / stale blockhash | Use dedicated Helius Devnet RPC (`src/utils/solanaRpc.ts`), Anchor `createConfirmedProvider`, and wrap in `withSolanaRetry()`. |
| **3** | `Simulation failed: Blockhash not found` (Preflight drop) | Anchor `.rpc()` or Metaplex `sendAndConfirm()` | Preflight simulation simulates transactions locally before newly minted accounts are indexed | Add `{ skipPreflight: true }` to Anchor `.rpc()` calls and `{ send: { skipPreflight: true } }` to Metaplex builders. |
| **4** | `Transaction was not confirmed in 30.00 seconds` (`TransactionExpiredTimeoutError`) | Listing tokens / stacks / secondary marketplace | Anchor's internal `sendAndConfirm` calls `connection.confirmTransaction(sig)` with a string signature, invoking `@solana/web3.js`'s 30s legacy watchdog timer | Override `provider.sendAndConfirm` in `createConfirmedProvider` (`src/utils/solanaRetry.ts`) to use modern `{ signature, blockhash, lastValidBlockHeight }` exceedance confirmation + `maxRetries: 5`, and attach priority fees (`100,000` microLamports). |
| **5** | `WalletSignTransactionError: Unexpected error` / `Simulation Failed: Unexpected error` | Prediction Market (`buyShares`), NFT Minting, Token Listing | Phantom wallet is set to **Testnet Mode** (shows yellow top banner `You are currently in Testnet Mode`) while the dApp and Anchor contracts run on **Devnet**. When Phantom attempts internal simulation on Testnet, accounts/programs aren't found (`AccountNotFound`), causing Phantom to abort with `Unexpected error`. | In Phantom: Settings ⚙️ ➔ Developer Settings ➔ Change Network ➔ Select **Solana Devnet**. Handled in `createConfirmedProvider` & `parseSolanaErrorMessage` (`src/utils/solanaRetry.ts`) with clear instructions displayed in the UI. |
| **6** | `TransactionExpiredBlockheightExceededError: block height exceeded` | Direct Minting & Candy Machine Minting | 0 priority fee with high Compute Units (800k); transaction sits in validator queue past 150 slots (~60–90s) | Prepend `setComputeUnitPrice(umi, { microLamports: 100_000 })`, lower CU limit to 400k, pass `maxRetries: 5`, and wrap in `withSolanaRetry()`. |
| **7** | `WalletSendTransactionError: Unexpected error` | e-Plays trading (`buyShares`) / Module Subscription / SOL transfers | Using wallet adapter `sendTransaction(tx, connection)` delegates simulation and routing to Phantom's internal RPC which fails/mismatches with app RPC | Replace `sendTransaction` with Anchor `(program.methods as any).buyShares(...)...rpc({ skipPreflight: true })` powered by `createConfirmedProvider` (or `signTransaction` + `connection.sendRawTransaction(rawTx, { skipPreflight: true, maxRetries: 5 })`). |
| **8** | Broken Images / `[image]` alt text / Pink Placeholders / HTTP 404 on NFT & Token cards | Exclusive Drops, Your Stream, NFTs For Sale, Token Launchpad | 1. Ephemeral devnet Irys nodes (`devnet.irys.xyz`) wipe test files after 30 days (404). 2. Metaplex `\0` null-byte padding. 3. Gateway rate-limiting. 4. Returning `image: ""` renders native broken icon. | 1. Switched creation uploaders (`TokenGenerator`, `Token2022Studio`, `NFTStudio`) to **Pinata IPFS** via `pinataUploader()` (`src/utils/umiPinataUploader.ts`) with dedicated gateway. 2. Pinned files never expire. 3. Stripped null bytes and added procedural Cyberpunk SVG data-URI fallback + gateway failover via `src/utils/nftImageResolver.ts`. |
| **9** | Exclusive Drops / Vaulted Treasury Stacks disappear on client-side navigation (e.g., `/market-data` ➔ `/`) or mobile browser reloads until manual refresh (only local Candy Machine card shown) | Navigating back to Hub (`BUY AND LIST NFTS`) on Desktop or iOS/Android mobile browsers | 1. `StackedNFTGallery.tsx` had no persistent `localStorage` or module-level cache (`cards` wiped on unmount / iOS WebKit tab eviction / Phantom redirect). 2. `useSsNftGallery()` depended on unstable `useWallet()` and returned `null` before wallet hydration. 3. Fetching 21+ vaulted NFTs fired 42+ sequential RPC calls + 70+ hanging dead-Irys HTTP gateways (15–20s stall on mobile cellular). 4. `withSolanaRetry` missed iOS WebKit's `TypeError: Load failed`, and `AbortSignal.timeout(1500)` prematurely poisoned `street_sync_dead_uris` on cellular. | 1. Exposed stable `readOnlyProgram` in `useSsNftGallery.ts` and stabilized `umi` deps in `StackedNFTGallery.tsx` & `NFTGallery.tsx`. 2. Added compact `localStorage` (`streetsync_vault_cards_cache_v1`) + module-level cache (`30s` TTL) + `pageshow`/`online` wake recovery in `StackedNFTGallery.tsx`. 3. Replaced 42+ per-NFT RPC calls with **1 batched `getMultipleAccountsInfo`** + binary Metaplex metadata decode (~1.2s cold load) and non-blocking Phase-2 background image hydration. 4. Added iOS WebKit `"load failed"` / network-drop retries to `withSolanaRetry()` (`src/utils/solanaRetry.ts`) and replaced `AbortSignal.timeout(1500)` with iOS-safe 3.5s `AbortController` + 404-only dead-URI caching (`src/utils/nftImageResolver.ts`). |
| **10** | Blank white page (gray globe favicon + raw URL as tab title, e.g. `streetsync-ss.com/market-news`) when switching sidebar tabs on GitHub Pages until manual browser reload | Clicking `<Link>` routes (e.g. Market Data ➔ Market News) in Chrome on `streetsync-ss.com` | **Upstream Next.js `16.0.7` static-export prefetch bug** (`output: 'export'`): `fetchRouteOnCacheMiss` sent `fetch(url, { headers: { Range: 'bytes=0-63' } })`. GitHub Pages (Fastly) responded to `Range: bytes=0-63` + `Accept-Encoding: gzip` with `HTTP/2 206 Partial Content`, `Content-Encoding: gzip`, `Content-Range: bytes 0-63/16336`, `Cache-Control: max-age=600`, `ETag: W/"..."` — a truncated 64-byte gzip stream that decompresses to **0 bytes**. This rejected Next.js SPA prefetch (forcing MPA navigation) AND poisoned Chrome's HTTP cache for the route URL with the 0-byte `206` entry until a manual reload bypassed cache (`max-age=0`). | Upgraded `next` and `eslint-config-next` from `16.0.7` to `16.1.7` (includes Vercel PR #85903 replacing `Range: bytes=0-63` with clean `method: 'HEAD'` prefetch checks, which return `HEAD 200` on all GitHub Pages routes with zero body and zero HTTP cache poisoning). Never downgrade `next` below `16.1.0` on GitHub Pages static exports. |
| **11** | Mobile tab / module switching fails (e.g., Market Data ➔ Market News in `MobileNavDock` drawer on mobile web & Solana Mobile WebView) while desktop sidebar works | Tapping primary dock tabs or Menu drawer items in `MobileNavDock.tsx` on mobile production (`output: 'export'`) | 1. `MobileNavDock.tsx` was the **only** file passing explicit `prefetch={true}` on `<Link>`, which forces Next.js 16 `FetchStrategy.Full` ➔ `fetchSegmentPrefetchesUsingDynamicRequest()` fetching raw HTML `/market-news` instead of `/market-news/__next.*.__PAGE__.txt` in static export mode, crashing the Flight decoder and rejecting pending navigation entries. 2. `<AnimatePresence>` wrapped an unkeyed `<>...</>` fragment and `onClick={() => setIsMenuOpen(false)}` synchronously unmounted `<Link>` before `linkClicked()` started its transition. 3. `MobileNavDock` only checked `connected` without `getStoredPhantomSession()`. | 1. Removed `prefetch={true}` from all `<Link>` tags in `MobileNavDock.tsx` so mobile uses Next.js 16's default `FetchStrategy.PPR` static segment prefetch (matching Desktop `Sidebar.tsx`). 2. Replaced unkeyed fragment inside `<AnimatePresence>` with direct keyed `<motion.div>` children and routed taps via explicit `handleMobileNavigate` (`e.preventDefault(); setIsMenuOpen(false); router.push(href);`) with `touch-manipulation`. 3. Synced `mobileWalletAddress` via `getStoredPhantomSession()` matching `WalletGate`. Never pass `prefetch={true}` on `<Link>` in `output: 'export'` builds. |
| **12** | Wallet reconnect deadlocks after 30-min session timeout; Android / Solana Mobile MWA button does nothing on tap 1; Solflare mobile deeplink fails on return; Android WebShell Back button exits app | Reconnecting after session expiry on Desktop/Mobile, tapping `Solana Mobile (MWA / Seed Vault)`, or connecting Solflare on mobile | 1. `WalletContextProvider.tsx` froze `autoConnect={false}` via `useMemo(..., [])` when `purgeExpiredWalletSessionOnBoot()` fired or on mobile without a Phantom deeplink session — breaking `<WalletModal>` (which only calls `select()` and relies on `autoConnect` to invoke `adapter.connect()`), breaking MWA silent restore on reload, and silently failing `InstallWalletModal.handleConnectMwa` (`select()` + stale `connect()` threw `WalletNotSelectedError`). 2. Dual MWA registration mixed `@solana-mobile/wallet-standard-mobile@0.6.0` with deprecated `@solana-mobile/wallet-adapter-mobile@2.2.5` (which nests outdated `0.4.4` without WebShell/Chrome LNA support). 3. `phantomDeeplink.ts` only read `phantom_encryption_public_key`, ignoring `solflare_encryption_public_key`, and bound `walletName` to desktop `"Solflare"`. 4. `MainActivity.kt` read non-observable `webView.canGoBack()` in `BackHandler` and dropped cold-start deep links before `webViewRef` was ready. | 1. Removed deprecated `@solana-mobile/wallet-adapter-mobile`; registered `@solana-mobile/wallet-standard-mobile@0.6.0` once synchronously on client boot with relative `icon: "pwa-192x192.png"`. 2. Kept `<WalletProvider autoConnect={true}>` after synchronous `purgeExpiredWalletSessionOnBoot()` (which also purges `SolanaMobileWalletAdapterDefaultAuthorizationCache`), and fixed `InstallWalletModal.handleConnectMwa` + `ClientWalletMultiButton` to never call stale `connect()` right after `select()`. 3. Added `solflare_encryption_public_key` parsing, unified mobile deeplink `walletName` binding, and standardized `phantom.app/ul/v1/signMessage`. 4. Updated `MainActivity.kt` with reactive `canGoBack` via `doUpdateVisitedHistory`, cold-start deep-link URL override, `BuildConfig.VERSION_NAME`, and `setSupportMultipleWindows(true)`. |
| **13** | Random Phantom transaction popup charging a small network fee (`~0.00008 SOL` / `"Confirm (unsafe)"` warning on empty/mainnet wallets) right after connecting a wallet | Connecting a desktop wallet once per UTC day / fresh wallet or browser | `UserAvatar.tsx` passed `autoSyncOnLogin: connected && !isPhantomMobile && !isDemo` into `useDailyStreak.ts`, which ran a 1.5s `setTimeout` calling `recordStreakOnChain()` (Solana Memo Program `SS_STREAK:...` tx via `sendTransaction`). Because it was gated by `localStorage` once per UTC day per wallet, it triggered unpredictably on new days, new wallets, or cleared storage. | Removed the automatic `autoSyncOnLogin` `useEffect` from `useDailyStreak.ts` and disabled `autoSyncOnLogin` in `UserAvatar.tsx`. Wallet connection is now strictly 0-SOL / 0-transaction; daily streaks sync off-chain to Firestore (`/wallet_profiles`), and `recordStreakOnChain()` is manual/opt-in only. |

---

## Key Utility Reference

1. **Image Compression for Free Arweave Uploads (< 100 KiB)**:
   - File: [`src/utils/imageCompressor.ts`](src/utils/imageCompressor.ts)
   - Function: `compressImageForDevnet(file: File): Promise<File>`

2. **Dedicated Devnet RPC Configuration**:
   - File: [`src/utils/solanaRpc.ts`](src/utils/solanaRpc.ts)
   - Constants: `HELIUS_DEVNET_RPC`, `HELIUS_DEVNET_WS`

3. **Blockhash Expiry & Network Resilience Retry Wrapper**:
   - File: [`src/utils/solanaRetry.ts`](src/utils/solanaRetry.ts)
   - Function: `withSolanaRetry<T>(operation: () => Promise<T>, maxRetries = 4, delayMs = 1500): Promise<T>`

4. **Confirmed Anchor Provider Creation**:
   - File: [`src/utils/anchorProvider.ts`](src/utils/anchorProvider.ts)
   - Function: `createConfirmedProvider(connection, wallet)`

5. **Pinata Permanent IPFS Uploader Plugin**:
   - File: [`src/utils/umiPinataUploader.ts`](src/utils/umiPinataUploader.ts)
   - Usage: `umi.use(pinataUploader())` (drop-in replacement for `irysUploader` across all studios)

6. **Solana NFT Image & Gateway Failover Resolver**:
   - File: [`src/utils/nftImageResolver.ts`](src/utils/nftImageResolver.ts)
   - Function: `resolveNftImageUrl(rawUri, title)`, `getFallbackImage(title, seed)`, `handleImageFallback(e, title)`

---

## Transaction Best-Practice Rules

1. **Always add priority fees**:
   - Anchor / Web3: `ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 100_000 })`
   - Metaplex Umi: `setComputeUnitPrice(umi, { microLamports: 100_000 })`
2. **Always tune compute units**:
   - Metaplex Umi: `setComputeUnitLimit(umi, { units: 400_000 })` (Direct mint takes ~180k-250k CUs)
3. **Always set `maxRetries: 5` and `skipPreflight: true` for Metaplex builders**:
   ```typescript
   await withSolanaRetry(async () => {
       await builder.sendAndConfirm(umi, {
           send: { skipPreflight: true, maxRetries: 5 },
           confirm: { commitment: 'confirmed' }
       });
   });
   ```
4. **Never call `connection.confirmTransaction` after Anchor `.rpc()`**.
