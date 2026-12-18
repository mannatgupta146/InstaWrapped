import { formatUnixDate } from "../formatters";
import type { RankedItem, WrappedPersona, WrappedReportData } from "@/types";

export function toRankedList(
  map: Map<string, number>,
  limit = 10,
  latestTsMap?: Map<string, number>,
  totalCount?: number
): RankedItem[] {
  const total =
    totalCount && totalCount > 0
      ? totalCount
      : Array.from(map.values()).reduce((sum, n) => sum + n, 0);

  return Array.from(map.entries())
    .filter(([label, count]) => label.trim().length > 0 && count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, count]) => {
      const parts: string[] = [];
      const ts = latestTsMap?.get(label);
      if (ts && ts > 0) {
        const sec = ts > 1e12 ? Math.floor(ts / 1000) : ts;
        parts.push(`Last ${formatUnixDate(sec)}`);
      }
      if (total > 0) {
        const pct = Math.round((count / total) * 100);
        if (pct >= 1) parts.push(`${pct}%`);
      }
      return {
        label,
        count,
        meta: parts.length > 0 ? parts.join(" • ") : undefined,
      };
    });
}

export function computePersona(
  data: Omit<WrappedReportData, "persona">
): WrappedPersona {
  const {
    messagesCount,
    likesCount,
    savedCount,
    commentsCount,
    storyInteractionsCount,
    followersCount,
    followingCount,
  } = data;

  if (messagesCount >= Math.max(likesCount, savedCount) && messagesCount > 200) {
    return {
      title: "The DM Legend",
      emoji: "💬",
      description:
        "Your group chats and DMs never sleep. Reels sent at 2 AM are your love language.",
    };
  }
  if (savedCount > 100 && savedCount >= likesCount * 0.25) {
    return {
      title: "The Aesthetic Curator",
      emoji: "🔖",
      description:
        "Your Saved folder is a museum of recipes, fits, and ideas you swear you will revisit.",
    };
  }
  if (commentsCount > 150) {
    return {
      title: "The Main Character",
      emoji: "✨",
      description:
        "You never just scroll past, you drop the funniest comment in the thread.",
    };
  }
  if (storyInteractionsCount > 100) {
    return {
      title: "The Story Reactor",
      emoji: "🔥",
      description:
        "Polls, sliders, quick reactions: you keep every friend's story engagement alive.",
    };
  }
  if (followersCount > followingCount * 2 && followersCount > 500) {
    return {
      title: "The Creator Magnet",
      emoji: "🌟",
      description:
        "People flock to your feed while you keep your own following list super selective.",
    };
  }
  return {
    title: "The Silent Admirer",
    emoji: "👀",
    description:
      "You double-tap what hits, keep your circle tight, and browse at your own pace.",
  };
}
