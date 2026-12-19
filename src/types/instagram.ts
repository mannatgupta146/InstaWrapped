export interface PostSummary {
  date: string;
  ts: number;
  type: "Video" | "Photo" | "Carousel" | "Post";
  likes: number;
  comments: number;
  caption: string;
  thumbnailUrl?: string;
  postUrl?: string;
}

export interface PublicProfileData {
  username: string;
  fullName: string;
  bio: string;
  isPrivate: boolean | null;
  isVerified: boolean;
  followers: number | null;
  following: number | null;
  posts: number | null;
  externalUrl: string;
  category: string;
  profilePicUrl?: string;
  source: string;
  basicOnly: boolean;
  postsAnalyzed: PostSummary[];
}
