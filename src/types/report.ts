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
  followersCount: number;
  followingCount: number;
  mutualsCount: number;
  notFollowingBack: string[];
  notFollowingBackDetails?: ConnectionDetail[];
  fans: string[];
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
}

export interface ZipParseProgress {
  percent: number;
  stage: string;
}
