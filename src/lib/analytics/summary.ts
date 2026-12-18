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
    messagesSent = 0,
    messagesReceived = 0,
    conversationsCount = 0,
    likesCount,
    postLikesCount = 0,
    commentLikesCount = 0,
    savedCount,
    commentsCount,
    storyInteractionsCount,
    searchesCount,
    followersCount,
    followingCount,
    mutualsCount,
    contentPostsCount = 0,
    contentReelsCount = 0,
    contentStoriesCount = 0,
    adsTopicsCount = 0,
    storyBreakdown,
  } = data;

  const totalPostsMade = contentPostsCount + contentReelsCount;
  const safeFollowing = Math.max(1, followingCount);
  const safeMessages = Math.max(1, messagesCount);
  const safeLikes = Math.max(1, likesCount);

  const candidates: Array<{
    score: number;
    title: string;
    description: string;
  }> = [
    {
      title: "The DM Legend",
      description:
        "Your DMs are your main stage, keeping non-stop conversations alive day and night.",
      score:
        (messagesCount >= 5000 ? 60 : messagesCount / 100) +
        (messagesCount > likesCount ? 20 : 0),
    },
    {
      title: "The Group Chat Mayor",
      description:
        "Across dozens of active threads, you are always in the middle of the plans and chaos.",
      score:
        (conversationsCount >= 60 ? 55 : conversationsCount * 0.8) +
        (messagesCount >= 2000 ? 25 : 0),
    },
    {
      title: "The Late-Night Texter",
      description:
        "You never leave people on read and always send the extra follow-up thought.",
      score:
        messagesSent > 300 && messagesSent >= messagesReceived * 0.85
          ? 70 + Math.min(25, messagesSent / 200)
          : 0,
    },
    {
      title: "The VIP Inbox",
      description:
        "Everyone comes to you with updates, memes, and tea while you reply at your own pace.",
      score:
        messagesReceived > 500 && messagesReceived > messagesSent * 1.45
          ? 72 + Math.min(25, (messagesReceived - messagesSent) / 150)
          : 0,
    },
    {
      title: "The Poll & Slider Pro",
      description:
        "You never skip a story poll or emoji slider, making sure your vote is always counted.",
      score:
        (storyBreakdown?.polls ?? 0) + (storyBreakdown?.sliders ?? 0) >= 30
          ? 58 +
            Math.min(
              38,
              ((storyBreakdown?.polls ?? 0) + (storyBreakdown?.sliders ?? 0)) * 0.35
            )
          : 0,
    },
    {
      title: "The Aesthetic Curator",
      description:
        "Your Saved folder is a museum of recipes, fits, and ideas you swear you will revisit.",
      score:
        savedCount >= 200
          ? 48 + Math.min(45, savedCount / 18) + (savedCount >= likesCount * 0.05 ? 10 : 0)
          : 0,
    },
    {
      title: "The Secret Collector",
      description:
        "You quietly bookmark hundreds of gems without leaving a trace in the comments.",
      score:
        savedCount >= 120 && commentsCount < 60 && totalPostsMade < 10
          ? 74 + Math.min(20, savedCount / 30)
          : 0,
    },
    {
      title: "The Story Addict",
      description:
        "Polls, sliders, likes, and quick reactions: you never skip a single story in your tray.",
      score:
        storyInteractionsCount >= 1500
          ? 65 + Math.min(35, storyInteractionsCount / 300)
          : 0,
    },
    {
      title: "The Story Reactor",
      description:
        "You keep every friend's story engagement alive with nonstop polls and quick taps.",
      score:
        storyInteractionsCount >= 250 && storyInteractionsCount > commentsCount * 2
          ? 58 + Math.min(25, storyInteractionsCount / 120)
          : 0,
    },
    {
      title: "The Main Character",
      description:
        "You never just scroll past, you drop the funniest comment in the thread.",
      score:
        commentsCount >= 100 && storyInteractionsCount >= 200
          ? 62 + Math.min(30, commentsCount / 8)
          : 0,
    },
    {
      title: "The Comment Comedian",
      description:
        "Your reply game is undefeated, turning random comment sections into your personal stage.",
      score:
        commentsCount >= 80
          ? 52 + Math.min(35, commentsCount / 5)
          : 0,
    },
    {
      title: "The Comment Liker",
      description:
        "You read the replies before the caption and upvote the funniest takes in every thread.",
      score:
        commentLikesCount >= 60 && commentLikesCount >= postLikesCount * 0.4
          ? 76 + Math.min(20, commentLikesCount / 20)
          : 0,
    },
    {
      title: "The Double-Tap Machine",
      description:
        "Your thumb works overtime, showering creators and friends with tens of thousands of likes.",
      score:
        likesCount >= 8000
          ? 64 + Math.min(35, likesCount / 1800)
          : likesCount >= 1500
            ? 42
            : 0,
    },
    {
      title: "The Feed Connoisseur",
      description:
        "You balance liking, saving, and chatting like a seasoned Instagram veteran.",
      score:
        likesCount >= 1000 && savedCount >= 100 && messagesCount >= 500
          ? 60 + Math.min(20, (likesCount + savedCount) / 1000)
          : 0,
    },
    {
      title: "The Quiet Investigator",
      description:
        "You know how to find anyone and anything in search while keeping your own footprint minimal.",
      score:
        searchesCount >= 20 && commentsCount < 50
          ? 62 + Math.min(30, searchesCount * 0.6)
          : 0,
    },
    {
      title: "The Trend Hunter",
      description:
        "From niche topics to fresh discoveries, the algorithm knows your taste better than anyone.",
      score:
        adsTopicsCount >= 250 && savedCount >= 100
          ? 68 + Math.min(25, adsTopicsCount / 80)
          : 0,
    },
    {
      title: "The Creator Magnet",
      description:
        "People flock to your profile while you keep your own following list super selective.",
      score:
        followersCount > followingCount * 1.5 && followersCount >= 300
          ? 74 + Math.min(25, followersCount / 150)
          : 0,
    },
    {
      title: "The Selective Circle",
      description:
        "You follow hundreds of pages for inspiration while keeping your real-life mutuals tight.",
      score:
        followingCount >= 300 && mutualsCount <= 60 && followersCount < 150
          ? 70 + Math.min(22, followingCount / 50)
          : 0,
    },
    {
      title: "The Day-One Loyal",
      description:
        "Almost everyone you follow follows you right back, keeping your feed strictly close friends.",
      score:
        mutualsCount >= 40 && mutualsCount / safeFollowing >= 0.6
          ? 72 + Math.min(20, mutualsCount / 20)
          : 0,
    },
    {
      title: "The Reel Director",
      description:
        "You are not just watching the feed, you are actively dropping reels and posts of your own.",
      score:
        contentReelsCount >= 10 || totalPostsMade >= 20
          ? 70 + Math.min(25, totalPostsMade * 0.8)
          : 0,
    },
    {
      title: "The Storyteller",
      description:
        "Your grid stays clean while your Stories document every coffee run, trip, and sunset.",
      score:
        contentStoriesCount >= 25 && contentStoriesCount > totalPostsMade * 2
          ? 68 + Math.min(25, contentStoriesCount * 0.4)
          : 0,
    },
    {
      title: "The Ghost Browser",
      description:
        "Zero noise, minimal likes, barely a comment: you see everything and leave no evidence.",
      score:
        likesCount < 250 && commentsCount < 20 && messagesCount < 250
          ? 80
          : 0,
    },
    {
      title: "The Social Butterfly",
      description:
        "DMs, stories, likes, and comments: you bring high energy to every corner of the app.",
      score:
        messagesCount >= 1500 &&
        likesCount >= 1500 &&
        storyInteractionsCount >= 500 &&
        commentsCount >= 50
          ? 78 + Math.min(20, (messagesCount / safeLikes) * 10 + safeMessages / 2500)
          : 0,
    },
    {
      title: "The Silent Admirer",
      description:
        "You double-tap what hits, keep your circle tight, and browse at your own pace.",
      score: 35,
    },
  ];

  // Deterministic selection: highest score wins; ties break deterministically by title order
  let best = candidates[candidates.length - 1];
  for (const candidate of candidates) {
    if (candidate.score > best.score) {
      best = candidate;
    }
  }

  return {
    title: best.title,
    emoji: "",
    description: best.description,
  };
}
