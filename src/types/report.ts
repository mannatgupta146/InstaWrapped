export interface RankedItem {
  label: string;
  count: number;
}

export interface WrappedPersona {
  title: string;
  emoji: string;
  description: string;
}

export interface WrappedReportData {
  mode: "export";
  username: string;
  fullName?: string;
  followersCount: number;
  followingCount: number;
  mutualsCount: number;
  notFollowingBack: string[];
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
  filesParsed: number;
  mediaSkipped: number;
  earliestYear?: number;
  latestYear?: number;
}

export interface ZipParseProgress {
  percent: number;
  stage: string;
}
