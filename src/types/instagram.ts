export interface PostSummary {
  date: string;
  ts: number;
  type: "Video" | "Photo" | "Carousel" | "Post";
  likes: number;
  comments: number;
  caption: string;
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
  source: string;
  basicOnly: boolean;
  postsAnalyzed: PostSummary[];
}
