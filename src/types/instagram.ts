export interface MediaSlide {
  type: "Photo" | "Video";
  displayUrl?: string;
  videoUrl?: string;
  videoDuration?: number;
  alt?: string;
}

export interface ExternalLinkItem {
  title?: string;
  url: string;
}

export interface RelatedProfileSummary {
  username: string;
  fullName?: string;
  profilePicUrl?: string;
  isVerified?: boolean;
  isPrivate?: boolean;
}

export interface PostSummary {
  id?: string;
  shortCode?: string;
  date: string;
  ts: number;
  type: "Reel" | "Video" | "Photo" | "Carousel" | "Post";
  likes: number;
  comments: number;
  likesHidden?: boolean;
  caption: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  videoDuration?: number;
  videoPlayCount?: number;
  postUrl?: string;
  slides?: MediaSlide[];
  hashtags?: string[];
  mentions?: string[];
  taggedUsers?: string[];
  collaborators?: string[];
  locationName?: string;
  isPinned?: boolean;
  isPaidPartnership?: boolean;
  isCommentsDisabled?: boolean;
}

export interface PublicProfileData {
  id?: string;
  username: string;
  profileUrl?: string;
  fullName: string;
  bio: string;
  isPrivate: boolean | null;
  isVerified: boolean;
  isBusinessAccount?: boolean;
  highlightReelCount?: number;
  followers: number | null;
  following: number | null;
  posts: number | null;
  externalUrl: string;
  externalUrls?: ExternalLinkItem[];
  category: string;
  profilePicUrl?: string;
  relatedProfiles?: RelatedProfileSummary[];
  about?: {
    country?: string | null;
    dateJoined?: string | null;
    formerUsernames?: number | null;
  };
  source: string;
  basicOnly: boolean;
  postsAnalyzed: PostSummary[];
}
