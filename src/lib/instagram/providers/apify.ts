import type {
  ExternalLinkItem,
  MediaSlide,
  PostSummary,
  RelatedProfileSummary,
} from "@/types";
import { formatUnixDate, safeNumber } from "../../formatters";
import { fetchWithTimeout } from "../client";
import type { InstagramProvider, ProviderResult } from "./types";

interface ApifyMedia {
  id?: string;
  type?: string;
  shortCode?: string;
  productType?: string;
  url?: string;
  displayUrl?: string;
  videoUrl?: string;
  images?: string[];
  videoDuration?: number;
  dimensionsWidth?: number;
  dimensionsHeight?: number;
  alt?: string;
}

interface ApifyUser {
  id?: string;
  username?: string;
  full_name?: string;
  fullName?: string;
  profile_pic_url?: string;
  profilePicUrl?: string;
  is_verified?: boolean;
  isVerified?: boolean;
  is_private?: boolean;
  isPrivate?: boolean;
}

interface ApifyLatestPost extends ApifyMedia {
  timestamp?: string;
  likesCount?: number;
  commentsCount?: number;
  videoViewCount?: number;
  videoPlayCount?: number;
  caption?: string;
  hashtags?: string[];
  mentions?: string[];
  childPosts?: ApifyMedia[];
  locationName?: string;
  locationId?: string;
  ownerId?: string;
  ownerUsername?: string;
  ownerFullName?: string;
  taggedUsers?: ApifyUser[];
  coauthorProducers?: ApifyUser[];
  isPinned?: boolean;
  isSponsored?: boolean;
  isPaidPartnership?: boolean;
  isCommentsDisabled?: boolean;
}

interface ApifyProfileItem {
  id?: string;
  username?: string;
  url?: string;
  fullName?: string;
  biography?: string;
  profilePicUrl?: string;
  profilePicUrlHD?: string;
  externalUrl?: string;
  externalUrls?: { title?: string; url?: string }[];
  followersCount?: number;
  followsCount?: number;
  postsCount?: number;
  highlightReelCount?: number;
  igtvVideoCount?: number;
  private?: boolean;
  isPrivate?: boolean;
  verified?: boolean;
  isVerified?: boolean;
  isBusinessAccount?: boolean;
  businessCategoryName?: string | null;
  joinedRecently?: boolean;
  hasChannel?: boolean;
  about?: {
    country?: string | null;
    date_joined?: string | null;
    date_joined_as_timestamp?: number;
    date_verified?: string | null;
    former_usernames?: number;
  };
  relatedProfiles?: ApifyUser[];
  latestPosts?: ApifyLatestPost[];
  error?: string;
  errorDescription?: string;
}

function isHttpUrl(value: unknown): value is string {
  return typeof value === "string" && /^https?:\/\//i.test(value);
}

function mapSlides(post: ApifyLatestPost): MediaSlide[] | undefined {
  if (Array.isArray(post.childPosts) && post.childPosts.length > 0) {
    const slides: MediaSlide[] = [];
    for (const child of post.childPosts) {
      const childType = String(child.type ?? "").toLowerCase();
      const isVideo = childType.includes("video") || isHttpUrl(child.videoUrl);
      const displayUrl = isHttpUrl(child.displayUrl) ? child.displayUrl : undefined;
      const videoUrl = isHttpUrl(child.videoUrl) ? child.videoUrl : undefined;
      if (!displayUrl && !videoUrl) continue;
      slides.push({
        type: isVideo ? "Video" : "Photo",
        displayUrl,
        videoUrl,
        videoDuration:
          typeof child.videoDuration === "number" && child.videoDuration > 0
            ? child.videoDuration
            : undefined,
        alt: typeof child.alt === "string" && child.alt ? child.alt : undefined,
      });
    }
    return slides.length > 0 ? slides : undefined;
  }

  if (Array.isArray(post.images) && post.images.length > 0) {
    const slides: MediaSlide[] = post.images
      .filter(isHttpUrl)
      .map((url) => ({ type: "Photo", displayUrl: url }));
    return slides.length > 0 ? slides : undefined;
  }

  return undefined;
}

function extractUsernames(users: ApifyUser[] | undefined): string[] | undefined {
  if (!Array.isArray(users) || users.length === 0) return undefined;
  const list = users
    .map((u) => (typeof u.username === "string" ? u.username.trim() : ""))
    .filter(Boolean);
  return list.length > 0 ? list : undefined;
}

function mapApifyPosts(posts: ApifyLatestPost[] | undefined): PostSummary[] {
  if (!Array.isArray(posts)) return [];
  const mapped: PostSummary[] = [];
  for (const p of posts) {
    const ms = p.timestamp ? Date.parse(p.timestamp) : NaN;
    if (!Number.isFinite(ms)) continue;
    const ts = Math.floor(ms / 1000);
    const rawType = String(p.type ?? "").toLowerCase();
    const productType = String(p.productType ?? "").toLowerCase();

    const type: PostSummary["type"] =
      productType === "clips" || rawType.includes("reel")
        ? "Reel"
        : rawType.includes("sidecar") ||
            (Array.isArray(p.childPosts) && p.childPosts.length > 1)
          ? "Carousel"
          : rawType.includes("video") || isHttpUrl(p.videoUrl)
            ? "Video"
            : rawType.includes("image") || isHttpUrl(p.displayUrl)
              ? "Photo"
              : "Post";

    const rawLikes = typeof p.likesCount === "number" ? p.likesCount : null;
    const likesHidden = rawLikes === null || rawLikes < 0;
    const likes = likesHidden ? 0 : safeNumber(rawLikes);
    const rawPlayCount =
      typeof p.videoPlayCount === "number"
        ? p.videoPlayCount
        : typeof p.videoViewCount === "number"
          ? p.videoViewCount
          : undefined;

    mapped.push({
      id: typeof p.id === "string" ? p.id : undefined,
      shortCode: typeof p.shortCode === "string" ? p.shortCode : undefined,
      date: formatUnixDate(ts),
      ts,
      type,
      likes,
      comments: safeNumber(p.commentsCount),
      likesHidden,
      caption: String(p.caption ?? ""),
      thumbnailUrl: isHttpUrl(p.displayUrl) ? p.displayUrl : undefined,
      videoUrl: isHttpUrl(p.videoUrl) ? p.videoUrl : undefined,
      videoDuration:
        typeof p.videoDuration === "number" && p.videoDuration > 0
          ? p.videoDuration
          : undefined,
      videoPlayCount:
        typeof rawPlayCount === "number" && rawPlayCount >= 0
          ? rawPlayCount
          : undefined,
      postUrl: isHttpUrl(p.url) ? p.url : undefined,
      slides: mapSlides(p),
      hashtags: Array.isArray(p.hashtags)
        ? p.hashtags.filter((h) => typeof h === "string" && h.trim().length > 0)
        : undefined,
      mentions: Array.isArray(p.mentions)
        ? p.mentions.filter((m) => typeof m === "string" && m.trim().length > 0)
        : undefined,
      taggedUsers: extractUsernames(p.taggedUsers),
      collaborators: extractUsernames(p.coauthorProducers),
      locationName:
        typeof p.locationName === "string" && p.locationName.trim()
          ? p.locationName.trim()
          : undefined,
      isPinned: Boolean(p.isPinned),
      isPaidPartnership: Boolean(p.isPaidPartnership || p.isSponsored),
      isCommentsDisabled: Boolean(p.isCommentsDisabled),
    });
  }
  return mapped.sort((a, b) => b.ts - a.ts);
}

function mapExternalUrls(
  urls: ApifyProfileItem["externalUrls"]
): ExternalLinkItem[] | undefined {
  if (!Array.isArray(urls) || urls.length === 0) return undefined;
  const mapped: ExternalLinkItem[] = [];
  for (const entry of urls) {
    if (!isHttpUrl(entry?.url)) continue;
    mapped.push({
      title: typeof entry.title === "string" && entry.title.trim() ? entry.title.trim() : undefined,
      url: entry.url,
    });
  }
  return mapped.length > 0 ? mapped : undefined;
}

function mapRelatedProfiles(
  profiles: ApifyUser[] | undefined
): RelatedProfileSummary[] | undefined {
  if (!Array.isArray(profiles) || profiles.length === 0) return undefined;
  const mapped: RelatedProfileSummary[] = [];
  for (const u of profiles.slice(0, 8)) {
    if (typeof u.username !== "string" || !u.username.trim()) continue;
    const pic = u.profilePicUrl ?? u.profile_pic_url;
    mapped.push({
      username: u.username.trim(),
      fullName:
        typeof (u.fullName ?? u.full_name) === "string"
          ? String(u.fullName ?? u.full_name).trim()
          : undefined,
      profilePicUrl: isHttpUrl(pic) ? pic : undefined,
      isVerified:
        typeof (u.isVerified ?? u.is_verified) === "boolean"
          ? Boolean(u.isVerified ?? u.is_verified)
          : undefined,
      isPrivate:
        typeof (u.isPrivate ?? u.is_private) === "boolean"
          ? Boolean(u.isPrivate ?? u.is_private)
          : undefined,
    });
  }
  return mapped.length > 0 ? mapped : undefined;
}

/**
 * Server-side Apify `apify/instagram-profile-scraper` provider.
 * Activated when APIFY_TOKEN is configured in `.env.local`.
 */
export const apifyProvider: InstagramProvider = {
  name: "apify_instagram_profile",
  async fetchProfile(username: string): Promise<ProviderResult> {
    const token = process.env.APIFY_TOKEN;
    if (!token) {
      return {
        ok: false,
        status: 503,
        code: "UNSUPPORTED",
        detail: "Apify token not configured",
      };
    }

    const url =
      "https://api.apify.com/v2/acts/apify~instagram-profile-scraper/run-sync-get-dataset-items?timeout=30";

    const res = await fetchWithTimeout(url, 34000, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ usernames: [username] }),
      cache: "no-store",
    });

    if (res.status === 429) {
      return { ok: false, status: 429, code: "RATE_LIMITED" };
    }
    if (!res.ok) {
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_ERROR",
        detail: `Apify HTTP ${res.status}`,
      };
    }

    const items = (await res.json()) as ApifyProfileItem[];
    const item = Array.isArray(items) ? items[0] : undefined;

    if (!item) {
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_ERROR",
        detail: "Apify returned empty dataset",
      };
    }

    if (item.error === "not_found") {
      return {
        ok: false,
        status: 404,
        code: "NOT_FOUND",
        detail: item.errorDescription ?? "Profile not found on Apify",
      };
    }

    if (!item.username) {
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_ERROR",
        detail: item.errorDescription ?? "Apify returned empty profile",
      };
    }

    const postsAnalyzed = mapApifyPosts(item.latestPosts);
    const externalUrl = isHttpUrl(item.externalUrl) ? item.externalUrl : "";
    const picCandidate = item.profilePicUrlHD || item.profilePicUrl;
    const isPrivate =
      typeof item.private === "boolean"
        ? item.private
        : typeof item.isPrivate === "boolean"
          ? item.isPrivate
          : null;

    return {
      ok: true,
      status: 200,
      data: {
        id: typeof item.id === "string" ? item.id : undefined,
        username: item.username,
        profileUrl: isHttpUrl(item.url) ? item.url : undefined,
        fullName: String(item.fullName ?? ""),
        bio: String(item.biography ?? ""),
        isPrivate,
        isVerified: Boolean(item.verified ?? item.isVerified),
        isBusinessAccount:
          typeof item.isBusinessAccount === "boolean"
            ? item.isBusinessAccount
            : undefined,
        highlightReelCount:
          typeof item.highlightReelCount === "number"
            ? item.highlightReelCount
            : undefined,
        followers:
          typeof item.followersCount === "number" ? item.followersCount : null,
        following:
          typeof item.followsCount === "number" ? item.followsCount : null,
        posts: typeof item.postsCount === "number" ? item.postsCount : null,
        externalUrl,
        externalUrls: mapExternalUrls(item.externalUrls),
        category: String(item.businessCategoryName ?? ""),
        profilePicUrl: isHttpUrl(picCandidate) ? picCandidate : undefined,
        relatedProfiles: mapRelatedProfiles(item.relatedProfiles),
        about: item.about
          ? {
              country: item.about.country ?? null,
              dateJoined: item.about.date_joined ?? null,
              formerUsernames: item.about.former_usernames ?? null,
            }
          : undefined,
        source: "Apify Instagram Scraper",
        basicOnly: postsAnalyzed.length === 0,
        postsAnalyzed,
      },
    };
  },
};
