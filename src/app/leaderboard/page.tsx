import { StreakLeaderboard } from "@/components/features/leaderboard/StreakLeaderboard";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Streak Leaderboard — Daily Check-In Rankings",
  description:
    "Track daily Solana login streaks, wallet tier levels, and global community rankings on the Street Sync Leaderboard.",
  path: "/leaderboard",
  keywords: [
    "Street Sync Leaderboard",
    "Solana Daily Streak",
    "Web3 Community Rankings",
  ],
});

export default function LeaderboardPage() {
  return <StreakLeaderboard />;
}
