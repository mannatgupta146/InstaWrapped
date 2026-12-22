export interface RankedItem {
  label: string;
  count: number;
  meta?: string;
}

export interface WrappedPersona {
  title: string;
  emoji: string;
  description: string;
}

export interface ConnectionDetail {
  username: string;
  followedAt?: string;
  ts?: number;
}

export interface WrappedReportData {
  mode: "export";
  username: string;
  fullName?: string;
  avatarUrl?: string;
  followersCount: number;
  followingCount: number;
  mutualsCount: number;
  notFollowingBack: string[];
  notFollowingBackCount?: number;
  notFollowingBackDetails?: ConnectionDetail[];
  fans: string[];
  fansCount?: number;
  likesCount: number;
  savedCount: number;
  commentsCount: number;
  messagesCount: number;
  searchesCount: number;
  storyInteractionsCount: number;
  topLikedCreators: RankedItem[];
  topSavedCreators: RankedItem[];
  topCommentedCreators: RankedItem[];
  topConversations: RankedItem[];
  topSearches: RankedItem[];
  persona: WrappedPersona;
  filesScanned?: number;
  filesParsed: number;
  mediaSkipped: number;
  earliestYear?: number;
  latestYear?: number;
  newestFollower?: string;
  newestFollowing?: string;
  postLikesCount?: number;
  commentLikesCount?: number;
  conversationsCount?: number;
  messagesSent?: number;
  messagesReceived?: number;
  accountSearchesCount?: number;
  keywordSearchesCount?: number;
  loginActivityCount?: number;
  latestLoginDate?: string;
  adsTopicsCount?: number;
  adClicksCount?: number;
  contentPostsCount?: number;
  contentReelsCount?: number;
  contentStoriesCount?: number;
  storyBreakdown?: {
    likes: number;
    polls: number;
    sliders: number;
    questions: number;
    reactions: number;
    other: number;
  };
  activityByMonth?: Array<{ label: string; count: number }>;
  savedByMonth?: Array<{ label: string; count: number }>;
  activityByHour?: number[];
  messagesByHour?: number[];
  weekendActivityPct?: number;
  weekdayActivityPct?: number;
  mostActiveDay?: { date: string; count: number };
  mostActiveMonth?: { label: string; count: number };
  topMessageReactions?: Array<{ emoji: string; count: number }>;
  totalMessageReactions?: number;
  mostMessagedDetail?: {
    name: string;
    total: number;
    sent: number;
    received: number;
  };
  newestFollowers?: ConnectionDetail[];
  oldestFollowers?: ConnectionDetail[];
  newestFollowingList?: ConnectionDetail[];
  keywordSearches?: string[];
  recentComments?: Array<{ target: string; text?: string; date?: string }>;
}

export interface ZipParseProgress {
  percent: number;
  stage: string;
  processedFiles?: number;
  totalFiles?: number;
}
