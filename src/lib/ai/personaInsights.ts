import { formatCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";

export interface BehaviorObservations {
  hashtags: string[];
  observations: Array<{ label: string; detail: string }>;
}

export function buildBehaviorObservations(
  data: WrappedReportData
): BehaviorObservations {
  const hashtags: string[] = [];
  const observations: Array<{ label: string; detail: string }> = [];

  // 1. Peak Hour / Night Owl vs Daytime
  const hours = data.activityByHour ?? [];
  if (hours.some((h) => h > 0)) {
    const peakHour = hours.reduce(
      (best, cur, idx, arr) => (cur > arr[best] ? idx : best),
      0
    );
    const fmtHour =
      peakHour === 0
        ? "12 AM"
        : peakHour < 12
          ? `${peakHour} AM`
          : peakHour === 12
            ? "12 PM"
            : `${peakHour - 12} PM`;

    if (peakHour >= 21 || peakHour <= 3) {
      hashtags.push("#NightOwlScroll");
      observations.push({
        label: "Late-Night Rhythm",
        detail: `Your activity peaks around ${fmtHour}, when most people are already asleep.`,
      });
    } else if (peakHour >= 6 && peakHour <= 11) {
      hashtags.push("#MorningBrowser");
      observations.push({
        label: "Early Bird Check-In",
        detail: `You are most active around ${fmtHour}, starting your day with a feed catch-up.`,
      });
    } else {
      hashtags.push("#MiddayScroller");
      observations.push({
        label: "Daytime Regular",
        detail: `Your highest activity lands around ${fmtHour} right in the middle of the day.`,
      });
    }
  }

  // 2. Weekday vs Weekend pattern
  if (
    data.weekdayActivityPct !== undefined &&
    data.weekendActivityPct !== undefined
  ) {
    if (data.weekdayActivityPct >= 65) {
      hashtags.push("#WeekdayEscape");
      observations.push({
        label: "Weekday Habit",
        detail: `${data.weekdayActivityPct}% of your Instagram actions happen on weekdays rather than weekends.`,
      });
    } else if (data.weekendActivityPct >= 40) {
      hashtags.push("#WeekendVibes");
      observations.push({
        label: "Weekend Surge",
        detail: `${data.weekendActivityPct}% of your activity happens on Saturdays and Sundays.`,
      });
    }
  }

  // 3. Story vs Grid creation style
  const posts = data.contentPostsCount ?? 0;
  const reels = data.contentReelsCount ?? 0;
  const stories = data.contentStoriesCount ?? 0;
  if (stories > (posts + reels) * 5 && stories >= 20) {
    hashtags.push("#StoriesOverGrid");
    observations.push({
      label: "Ephemeral Sharer",
      detail: `You posted ${formatCount(stories)} stories compared to ${formatCount(
        posts + reels
      )} permanent posts and reels.`,
    });
  } else if (posts + reels >= 15) {
    hashtags.push("#FeedCreator");
    observations.push({
      label: "Archive Builder",
      detail: `You published ${formatCount(posts + reels)} grid posts and reels for your profile.`,
    });
  }

  // 4. DM dynamic (Listener vs Initiator + Reactions)
  const sent = data.messagesSent ?? 0;
  const received = data.messagesReceived ?? 0;
  if (received > sent * 1.25 && data.messagesCount > 200) {
    hashtags.push("#InDemandInbox");
    observations.push({
      label: "Inbox Magnet",
      detail: `You receive more DMs (${formatCount(received)}) than you send (${formatCount(sent)}), and have reacted ${formatCount(data.totalMessageReactions ?? 0)} times.`,
      });
  } else if (data.messagesCount > 500) {
    hashtags.push("#DMFirst");
    observations.push({
      label: "Chat-Driven",
      detail: `With ${formatCount(data.messagesCount)} total messages, DMs are a core part of how you stay close.`,
    });
  }

  // 5. Story Polls & Sliders vs Comments
  if (data.storyInteractionsCount > data.commentsCount * 3) {
    hashtags.push("#LowKeyReactor");
    observations.push({
      label: "Tap Over Type",
      detail: `You prefer quick story polls and likes (${formatCount(
        data.storyInteractionsCount
      )}) over public comments (${formatCount(data.commentsCount)}).`,
    });
  }

  // 6. Curation & Circle tags
  if (data.savedCount >= 300) {
    hashtags.push("#BookmarkHoarder");
  }
  if (data.mutualsCount > 0 && data.mutualsCount >= data.followersCount * 0.5) {
    hashtags.push("#TightCircle");
  }
  if (hashtags.length < 4) {
    hashtags.push("#InstaWrapped", "#DigitalFootprint");
  }

  return {
    hashtags: Array.from(new Set(hashtags)).slice(0, 6),
    observations: observations.slice(0, 4),
  };
}

export function getPersonaReason(data: WrappedReportData): string {
  const { title } = data.persona;
  if (title.includes("DM Legend")) {
    return `You sent and received ${formatCount(data.messagesCount)} messages across ${formatCount(
      data.conversationsCount ?? data.topConversations.length
    )} chats.`;
  }
  if (title.includes("Aesthetic Curator")) {
    return `You saved ${formatCount(data.savedCount)} posts alongside ${formatCount(
      data.likesCount
    )} likes.`;
  }
  if (title.includes("Main Character")) {
    return `You wrote ${formatCount(data.commentsCount)} comments and interacted with ${formatCount(
      data.storyInteractionsCount
    )} stories.`;
  }
  if (title.includes("Story Reactor")) {
    return `You made ${formatCount(data.storyInteractionsCount)} story reactions, polls, and sliders.`;
  }
  if (title.includes("Creator Magnet")) {
    return `You have ${formatCount(data.followersCount)} followers while following ${formatCount(
      data.followingCount
    )} accounts.`;
  }
  return `You gave ${formatCount(data.likesCount)} likes and kept ${formatCount(
    data.mutualsCount
  )} mutual friends.`;
}
