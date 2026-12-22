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
  const safeLikes = Math.max(1, likesCount);
  const totalEngagement = Math.max(
    1,
    likesCount +
      savedCount +
      commentsCount +
      storyInteractionsCount +
      messagesCount +
      searchesCount
  );

  // Relative behavioral shares (prevents raw high-volume accounts from always hitting the same cap)
  const dmShare = messagesCount / totalEngagement;
  const likeShare = likesCount / totalEngagement;
  const saveShare = savedCount / totalEngagement;
  const storyShare = storyInteractionsCount / totalEngagement;
  const commentShare = commentsCount / totalEngagement;
  const searchShare = searchesCount / totalEngagement;

  // Time-of-day and cadence signals
  const hours = data.activityByHour ?? [];
  const msgHours = data.messagesByHour ?? [];
  const totalHourHits = hours.reduce((s, n) => s + n, 0);
  const totalMsgHourHits = msgHours.reduce((s, n) => s + n, 0);
  const sumHours = (arr: number[], idxs: number[]) =>
    idxs.reduce((s, h) => s + (arr[h] ?? 0), 0);

  const nightPct = totalHourHits > 0 ? sumHours(hours, [22, 23, 0, 1, 2, 3, 4]) / totalHourHits : 0;
  const deepNightPct = totalHourHits > 0 ? sumHours(hours, [1, 2, 3]) / totalHourHits : 0;
  const morningPct = totalHourHits > 0 ? sumHours(hours, [6, 7, 8, 9, 10, 11]) / totalHourHits : 0;
  const afternoonPct = totalHourHits > 0 ? sumHours(hours, [12, 13, 14, 15, 16]) / totalHourHits : 0;
  const eveningPct = totalHourHits > 0 ? sumHours(hours, [18, 19, 20, 21]) / totalHourHits : 0;
  const msgMorningPct = totalMsgHourHits > 0 ? sumHours(msgHours, [6, 7, 8, 9, 10, 11]) / totalMsgHourHits : 0;

  const topCreatorShare =
    data.topLikedCreators[0] && likesCount > 0
      ? data.topLikedCreators[0].count / likesCount
      : 0;
  const topConvoShare =
    data.topConversations[0] && messagesCount > 0
      ? data.topConversations[0].count / messagesCount
      : 0;
  const reactionsCount = data.totalMessageReactions ?? 0;
  const accountSearchesCount = data.accountSearchesCount ?? 0;
  const keywordSearchesCount = data.keywordSearchesCount ?? 0;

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
        messagesCount >= 1000
          ? 40 + dmShare * 95 + (messagesCount > likesCount ? 18 : 0)
          : 0,
    },
    {
      title: "The Group Chat Mayor",
      description:
        "Across dozens of active threads, you are always in the middle of the plans and chaos.",
      score:
        conversationsCount >= 40 && messagesCount >= 1500
          ? 42 + Math.min(28, conversationsCount * 0.35) + dmShare * 45
          : 0,
    },
    {
      title: "The Chat Regular",
      description:
        "One favorite thread owns your inbox, keeping the conversation alive every single day.",
      score:
        messagesCount >= 500 && topConvoShare >= 0.28
          ? 48 + topConvoShare * 90
          : 0,
    },
    {
      title: "The Voice of the Chat",
      description:
        "You keep the conversation moving, sending more messages than anyone else in the thread.",
      score:
        messagesSent >= 400 && messagesSent > messagesReceived * 1.25
          ? 48 + dmShare * 50 + Math.min(20, (messagesSent / Math.max(1, messagesReceived)) * 10)
          : 0,
    },
    {
      title: "The Late-Night Texter",
      description:
        "You never leave people on read and always send the extra follow-up thought.",
      score:
        messagesSent > 300 && messagesSent >= messagesReceived * 0.92
          ? 46 + dmShare * 55 + Math.min(22, (messagesSent / Math.max(1, messagesReceived)) * 12)
          : 0,
    },
    {
      title: "The Morning Messenger",
      description:
        "Your inbox wakes up before everyone else, kicking off group chats with morning reels.",
      score:
        totalMsgHourHits >= 150 && msgMorningPct >= 0.28
          ? 50 + (msgMorningPct - 0.28) * 140
          : 0,
    },
    {
      title: "The VIP Inbox",
      description:
        "Everyone comes to you with updates, memes and tea while you reply at your own pace.",
      score:
        messagesReceived > 500 && messagesReceived > messagesSent * 1.45
          ? 48 + dmShare * 50 + Math.min(24, (messagesReceived - messagesSent) / 250)
          : 0,
    },
    {
      title: "The Emoji Reactor",
      description:
        "Why type a paragraph when the perfect message reaction says everything instantly?",
      score:
        reactionsCount >= 80
          ? 46 + Math.min(34, reactionsCount / 20)
          : 0,
    },
    {
      title: "The Midnight Scroller",
      description:
        "When everyone else is asleep, your feed comes alive with late-night reels and deep dives.",
      score:
        totalHourHits >= 200 && nightPct >= 0.34
          ? 50 + (nightPct - 0.34) * 140 + Math.min(14, totalHourHits / 3000)
          : 0,
    },
    {
      title: "The 2 AM Overthinker",
      description:
        "Your peak scrolling happens between 1 AM and 4 AM when the rest of the world is offline.",
      score:
        totalHourHits >= 200 && deepNightPct >= 0.16
          ? 52 + (deepNightPct - 0.16) * 180
          : 0,
    },
    {
      title: "The Early Bird",
      description:
        "Coffee in one hand, feed in the other: you catch up on the world before noon.",
      score:
        totalHourHits >= 200 && morningPct >= 0.32
          ? 50 + (morningPct - 0.32) * 140
          : 0,
    },
    {
      title: "The Afternoon Breaker",
      description:
        "Midday scroll breaks keep you going, turning lunch hours into peak discovery time.",
      score:
        totalHourHits >= 200 && afternoonPct >= 0.36
          ? 48 + (afternoonPct - 0.36) * 140
          : 0,
    },
    {
      title: "The Evening Unwinder",
      description:
        "As soon as the day wraps up, your evenings belong to reels, stories and catching up.",
      score:
        totalHourHits >= 200 && eveningPct >= 0.36
          ? 48 + (eveningPct - 0.36) * 140
          : 0,
    },
    {
      title: "The Weekend Binger",
      description:
        "You stay locked in all week and save your biggest scrolling sessions for Saturday and Sunday.",
      score:
        (data.weekendActivityPct ?? 0) >= 38
          ? 48 + ((data.weekendActivityPct ?? 38) - 38) * 2.1
          : 0,
    },
    {
      title: "The Weekday Commuter",
      description:
        "Monday through Friday is your prime Instagram window while weekends stay offline.",
      score:
        (data.weekdayActivityPct ?? 0) >= 76
          ? 48 + ((data.weekdayActivityPct ?? 76) - 76) * 2.1
          : 0,
    },
    {
      title: "The Poll & Slider Pro",
      description:
        "You never skip a story poll or emoji slider, making sure your vote is always counted.",
      score:
        (storyBreakdown?.polls ?? 0) + (storyBreakdown?.sliders ?? 0) >= 25
          ? 44 +
            Math.min(
              26,
              ((storyBreakdown?.polls ?? 0) + (storyBreakdown?.sliders ?? 0)) * 0.25
            ) +
            storyShare * 45
          : 0,
    },
    {
      title: "The Question Box Star",
      description:
        "Whenever someone drops a Q&A sticker on their story, you always have a reply ready.",
      score:
        (storyBreakdown?.questions ?? 0) >= 12
          ? 46 + Math.min(30, (storyBreakdown?.questions ?? 0) * 1.1)
          : 0,
    },
    {
      title: "The Quick Reactor",
      description:
        "Fire, laugh and heart-eye reactions fly from your thumb on every friend's story.",
      score:
        (storyBreakdown?.reactions ?? 0) >= 40
          ? 44 + Math.min(30, (storyBreakdown?.reactions ?? 0) * 0.35)
          : 0,
    },
    {
      title: "The Story Liker",
      description:
        "You tap the heart on every story update to show quiet love without cluttering DMs.",
      score:
        (storyBreakdown?.likes ?? 0) >= 150
          ? 44 + Math.min(28, (storyBreakdown?.likes ?? 0) / 35) + storyShare * 35
          : 0,
    },
    {
      title: "The Aesthetic Curator",
      description:
        "Your Saved folder is a museum of recipes, fits and ideas you swear you will revisit.",
      score:
        savedCount >= 150
          ? 42 + saveShare * 130 + Math.min(20, savedCount / 60)
          : 0,
    },
    {
      title: "The Archive Hoarder",
      description:
        "Hundreds of saved posts and collections: your bookmark tab is a whole second internet.",
      score:
        savedCount >= 700
          ? 46 + saveShare * 110 + Math.min(22, savedCount / 120)
          : 0,
    },
    {
      title: "The Secret Collector",
      description:
        "You quietly bookmark hundreds of gems without leaving a trace in the comments.",
      score:
        savedCount >= 120 && commentsCount < 60 && totalPostsMade < 10
          ? 54 + saveShare * 110 + Math.min(16, savedCount / 40)
          : 0,
    },
    {
      title: "The Weekend Archivist",
      description:
        "You spend your weekends saving inspiration, travel spots and aesthetic references.",
      score:
        savedCount >= 100 && (data.weekendActivityPct ?? 0) >= 34
          ? 48 + saveShare * 90 + ((data.weekendActivityPct ?? 34) - 34)
          : 0,
    },
    {
      title: "The Story Addict",
      description:
        "Polls, sliders, likes and quick reactions: you never skip a single story in your tray.",
      score:
        storyInteractionsCount >= 500 && storyShare >= 0.08
          ? 44 + storyShare * 140 + Math.min(16, storyInteractionsCount / 600)
          : 0,
    },
    {
      title: "The Story Reactor",
      description:
        "You keep every friend's story engagement alive with nonstop polls and quick taps.",
      score:
        storyInteractionsCount >= 200 && storyInteractionsCount > commentsCount * 2
          ? 40 + storyShare * 110 + Math.min(14, storyInteractionsCount / 300)
          : 0,
    },
    {
      title: "The Main Character",
      description:
        "You never just scroll past, you drop the funniest comment in the thread.",
      score:
        commentsCount >= 100 && storyInteractionsCount >= 200
          ? 44 + commentShare * 160 + Math.min(18, commentsCount / 15)
          : 0,
    },
    {
      title: "The Comment Comedian",
      description:
        "Your reply game is undefeated, turning random comment sections into your personal stage.",
      score:
        commentsCount >= 60
          ? 40 + commentShare * 180 + Math.min(22, commentsCount / 10)
          : 0,
    },
    {
      title: "The Hype Friend",
      description:
        "Always first in the comments hyping up your mutuals whenever someone posts.",
      score:
        commentsCount >= 50 && mutualsCount >= 100
          ? 44 + commentShare * 120 + Math.min(18, mutualsCount / 30)
          : 0,
    },
    {
      title: "The Comment Liker",
      description:
        "You read the replies before the caption and upvote the funniest takes in every thread.",
      score:
        commentLikesCount >= 60 && commentLikesCount >= postLikesCount * 0.35
          ? 52 + (commentLikesCount / safeLikes) * 70
          : 0,
    },
    {
      title: "The Loyal Superfan",
      description:
        "You have a clear #1 favorite creator and never miss a single drop they post.",
      score:
        likesCount >= 500 && topCreatorShare >= 0.1
          ? 50 + topCreatorShare * 130
          : 0,
    },
    {
      title: "The Double-Tap Machine",
      description:
        "Your thumb works overtime, showering creators and friends with tens of thousands of likes.",
      score:
        likesCount >= 5000
          ? 44 + likeShare * 48 + Math.min(18, likesCount / 8000)
          : likesCount >= 1500
            ? 38 + likeShare * 30
            : 0,
    },
    {
      title: "The Feed Connoisseur",
      description:
        "You balance liking, saving and chatting like a seasoned Instagram veteran.",
      score:
        likesCount >= 1000 && savedCount >= 100 && messagesCount >= 500
          ? 46 + Math.min(20, (saveShare + commentShare) * 90)
          : 0,
    },
    {
      title: "The Profile Detective",
      description:
        "You always check who posted what, your search history is mostly @handles.",
      score:
        accountSearchesCount >= 15 && accountSearchesCount > keywordSearchesCount * 1.4
          ? 48 + Math.min(26, accountSearchesCount * 0.45)
          : 0,
    },
    {
      title: "The Deep-Dive Searcher",
      description:
        "From tutorials to niche aesthetics, you use Instagram like a visual search engine.",
      score:
        keywordSearchesCount >= 15 && keywordSearchesCount > accountSearchesCount * 1.6
          ? 48 + Math.min(26, keywordSearchesCount * 0.45)
          : 0,
    },
    {
      title: "The Quiet Investigator",
      description:
        "You know how to find anyone and anything in search while keeping your own footprint minimal.",
      score:
        searchesCount >= 25 && commentsCount < 50
          ? 46 + searchShare * 160 + Math.min(20, searchesCount * 0.4)
          : 0,
    },
    {
      title: "The Trend Hunter",
      description:
        "From niche topics to fresh discoveries, the algorithm knows your taste better than anyone.",
      score:
        adsTopicsCount >= 250 && savedCount >= 100
          ? 48 + Math.min(22, adsTopicsCount / 80) + saveShare * 40
          : 0,
    },
    {
      title: "The Creator Magnet",
      description:
        "People flock to your profile while you keep your own following list super selective.",
      score:
        followersCount > followingCount * 1.5 && followersCount >= 300
          ? 52 + Math.min(24, (followersCount / safeFollowing) * 8)
          : 0,
    },
    {
      title: "The Culture Scout",
      description:
        "You follow hundreds of niche pages to stay ahead of every wave before it goes mainstream.",
      score:
        followingCount >= 350 && followingCount > followersCount * 1.6
          ? 50 + Math.min(22, (followingCount / Math.max(1, followersCount)) * 7)
          : 0,
    },
    {
      title: "The Selective Circle",
      description:
        "You follow hundreds of pages for inspiration while keeping your real-life mutuals tight.",
      score:
        followingCount >= 300 && mutualsCount <= 60 && followersCount < 150
          ? 52 + Math.min(20, followingCount / 60)
          : 0,
    },
    {
      title: "The Day-One Loyal",
      description:
        "Almost everyone you follow follows you right back, keeping your feed strictly close friends.",
      score:
        mutualsCount >= 40 && mutualsCount / safeFollowing >= 0.65
          ? 52 + (mutualsCount / safeFollowing) * 24
          : 0,
    },
    {
      title: "The Reel Director",
      description:
        "You are not just watching the feed, you are actively dropping reels and posts of your own.",
      score:
        contentReelsCount >= 10 || totalPostsMade >= 20
          ? 50 + Math.min(24, totalPostsMade * 0.6)
          : 0,
    },
    {
      title: "The Storyteller",
      description:
        "Your grid stays clean while your Stories document every coffee run, trip and sunset.",
      score:
        contentStoriesCount >= 25 && contentStoriesCount > totalPostsMade * 2
          ? 48 + Math.min(22, contentStoriesCount * 0.3)
          : 0,
    },
    {
      title: "The Ghost Browser",
      description:
        "Zero noise, minimal likes, barely a comment: you see everything and leave no evidence.",
      score:
        likesCount < 250 && commentsCount < 20 && messagesCount < 250
          ? 64
          : 0,
    },
    {
      title: "The Social Butterfly",
      description:
        "DMs, stories, likes and comments: you bring high energy to every corner of the app.",
      score:
        messagesCount >= 1500 &&
        likesCount >= 1500 &&
        storyInteractionsCount >= 500 &&
        commentsCount >= 50
          ? 48 + Math.min(26, (dmShare + storyShare + commentShare) * 45)
          : 0,
    },
    {
      title: "The Poll Sprinter",
      description:
        "One tap on every poll, zero hesitation, you make quick decisions on every story.",
      score:
        (storyBreakdown?.polls ?? 0) >= 20
          ? 44 + Math.min(28, (storyBreakdown?.polls ?? 0) * 0.4)
          : 0,
    },
    {
      title: "The Slider Maximalist",
      description:
        "You drag every emoji slider all the way to 100% just to show maximum support.",
      score:
        (storyBreakdown?.sliders ?? 0) >= 15
          ? 44 + Math.min(28, (storyBreakdown?.sliders ?? 0) * 0.45)
          : 0,
    },
    {
      title: "The Thread Regular",
      description:
        "You have a few go-to creators whose posts you show up for week after week.",
      score:
        data.topLikedCreators.length >= 5 && likesCount >= 1000
          ? 42 + Math.min(24, data.topLikedCreators.length * 1.4)
          : 0,
    },
    {
      title: "The Reel Sharer",
      description:
        "Half your messages are just links and reels sent with zero context.",
      score:
        messagesSent >= 500 && savedCount >= 100
          ? 44 + Math.min(24, (dmShare + saveShare) * 45)
          : 0,
    },
    {
      title: "The Niche Collector",
      description:
        "Your saves and searches revolve around hyper-specific hobbies nobody else knows about.",
      score:
        savedCount >= 80 && searchesCount >= 30
          ? 45 + Math.min(24, (saveShare + searchShare) * 90)
          : 0,
    },
    {
      title: "The Silent Admirer",
      description:
        "You double-tap what hits, keep your circle tight and browse at your own pace.",
      score: 30,
    },
  ];

  // Pick deterministically among top matching personas within 10 points of the peak score
  // so similar-volume users spread naturally while staying accurate
  const sorted = [...candidates].sort((a, b) => b.score - a.score);
  const topScore = sorted[0]?.score ?? 0;
  const topTier = sorted.filter((c) => c.score >= Math.max(30, topScore - 10));

  let best = sorted[0];
  if (topTier.length > 1) {
    const seedStr = `${data.username}:${data.latestYear ?? 0}:${likesCount}:${messagesCount}:${savedCount}:${storyInteractionsCount}`;
    let hash = 0;
    for (let i = 0; i < seedStr.length; i += 1) {
      hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    best = topTier[hash % topTier.length];
  }

  // Behavioral modifier layer (always <= 3 words total)
  const modifierPool: Array<{ word: string; note: string }> = [];
  if (nightPct >= 0.32) {
    modifierPool.push({
      word: "Midnight",
      note: "Most active after dark.",
    });
  }
  if (morningPct >= 0.3) {
    modifierPool.push({
      word: "Morning",
      note: "Catching up before noon.",
    });
  }
  if (afternoonPct >= 0.32) {
    modifierPool.push({
      word: "Midday",
      note: "Powered by afternoon scroll breaks.",
    });
  }
  if (eveningPct >= 0.32) {
    modifierPool.push({
      word: "Evening",
      note: "Peaking every evening.",
    });
  }
  if ((data.weekendActivityPct ?? 0) >= 35) {
    modifierPool.push({
      word: "Weekend",
      note: "Saving the biggest sessions for Saturday and Sunday.",
    });
  }
  if ((data.weekdayActivityPct ?? 0) >= 72) {
    modifierPool.push({
      word: "Weekday",
      note: "Keeping the Monday to Friday streak alive.",
    });
  }
  if (mutualsCount >= 50 && mutualsCount / safeFollowing >= 0.55) {
    modifierPool.push({
      word: "Inner",
      note: "Locked in with real-life mutuals.",
    });
  }
  if (likesCount >= 25_000 || messagesCount >= 15_000) {
    modifierPool.push({
      word: "Hyper",
      note: "Operating at elite feed velocity.",
    });
  }
  if (savedCount >= 300) {
    modifierPool.push({
      word: "Archival",
      note: "Curating a deep personal vault.",
    });
  }
  if (topCreatorShare >= 0.08) {
    modifierPool.push({
      word: "Loyal",
      note: "Always showing up for your favorites.",
    });
  }

  let finalTitle = best.title;
  let finalDescription = best.description;

  if (modifierPool.length > 0 && finalTitle.startsWith("The ")) {
    const modSeed = `${data.username}:${data.latestYear ?? 0}:${commentsCount}:${searchesCount}`;
    let modHash = 0;
    for (let i = 0; i < modSeed.length; i += 1) {
      modHash = (modHash * 33 + modSeed.charCodeAt(i)) >>> 0;
    }
    const chosenMod = modifierPool[modHash % modifierPool.length];
    const baseWithoutThe = finalTitle.slice(4);
    const wordCount = baseWithoutThe.trim().split(/\s+/).length;
    const alreadyHasWord = baseWithoutThe
      .toLowerCase()
      .includes(chosenMod.word.toLowerCase());
    if (!alreadyHasWord && wordCount <= 2) {
      // Drop "The" so modified title stays <= 3 words (e.g. "Midnight DM Legend")
      finalTitle = `${chosenMod.word} ${baseWithoutThe}`;
    }
  }

  return {
    title: finalTitle,
    emoji: "",
    description: finalDescription,
  };
}
